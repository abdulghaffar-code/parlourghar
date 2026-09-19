import { prisma } from "../../lib/prisma";
import { NotFoundError } from "../../common/app-error";

const LIST_SELECT = {
  id: true,
  title: true,
  slug: true,
  excerpt: true,
  coverImageUrl: true,
  tags: true,
  views: true,
  publishedAt: true,
  author: { select: { id: true, name: true, avatarUrl: true } },
} as const;

/** Public, published-only blog listing — newest first, optionally filtered by tag. */
export async function listPublished(params: { tag?: string; page?: number; limit?: number }) {
  const page = params.page ?? 1;
  const limit = params.limit ?? 12;
  const skip = (page - 1) * limit;

  const where = {
    status: "PUBLISHED" as const,
    ...(params.tag ? { tags: { has: params.tag } } : {}),
  };

  const [posts, total] = await Promise.all([
    prisma.blogPost.findMany({
      where,
      select: LIST_SELECT,
      orderBy: { publishedAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.blogPost.count({ where }),
  ]);

  return { posts, total, page, limit, totalPages: Math.ceil(total / limit) };
}

/** Public single-post fetch by slug — 404s on drafts so unpublished posts
 * can't be reached by guessing/incrementing a slug. Bumps the view count. */
export async function getPublishedBySlug(slug: string) {
  const post = await prisma.blogPost.findUnique({
    where: { slug },
    include: { author: { select: { id: true, name: true, avatarUrl: true } } },
  });
  if (!post || post.status !== "PUBLISHED") throw new NotFoundError("Blog post not found");

  await prisma.blogPost.update({ where: { id: post.id }, data: { views: { increment: 1 } } });

  return post;
}

/** Distinct tags across published posts — powers the tag filter on the public blog page. */
export async function listTags() {
  const posts = await prisma.blogPost.findMany({
    where: { status: "PUBLISHED" },
    select: { tags: true },
  });
  return Array.from(new Set(posts.flatMap((p) => p.tags))).sort();
}
