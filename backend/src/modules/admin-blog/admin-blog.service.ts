import { prisma } from "../../lib/prisma";
import { auditLog } from "../../common/audit-log.service";
import { BadRequestError, NotFoundError } from "../../common/app-error";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/** Appends -2, -3, … until the slug is free (excluding `excludeId` itself on updates). */
async function uniqueSlug(base: string, excludeId?: string): Promise<string> {
  let candidate = base || "post";
  let suffix = 1;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const existing = await prisma.blogPost.findUnique({ where: { slug: candidate } });
    if (!existing || existing.id === excludeId) return candidate;
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }
}

export async function list(params: { search?: string; status?: string }) {
  const where: any = {};
  if (params.status) where.status = params.status;
  if (params.search) where.title = { contains: params.search, mode: "insensitive" };

  const [posts, total, published, drafts] = await Promise.all([
    prisma.blogPost.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { author: { select: { id: true, name: true } } },
    }),
    prisma.blogPost.count(),
    prisma.blogPost.count({ where: { status: "PUBLISHED" } }),
    prisma.blogPost.count({ where: { status: "DRAFT" } }),
  ]);

  return { posts, stats: { total, published, drafts } };
}

export async function getDetail(id: string) {
  const post = await prisma.blogPost.findUnique({
    where: { id },
    include: { author: { select: { id: true, name: true } } },
  });
  if (!post) throw new NotFoundError("Blog post not found");
  return post;
}

export async function create(
  adminId: string,
  data: { title: string; excerpt: string; content: string; coverImageUrl?: string; tags?: string[]; status?: "DRAFT" | "PUBLISHED"; slug?: string }
) {
  if (!data.title?.trim()) throw new BadRequestError("Title is required");
  if (!data.excerpt?.trim()) throw new BadRequestError("Excerpt is required");
  if (!data.content?.trim()) throw new BadRequestError("Content is required");

  const slug = await uniqueSlug(slugify(data.slug || data.title));
  const status = data.status ?? "DRAFT";

  const post = await prisma.blogPost.create({
    data: {
      title: data.title.trim(),
      slug,
      excerpt: data.excerpt.trim(),
      content: data.content,
      coverImageUrl: data.coverImageUrl || null,
      tags: data.tags ?? [],
      status,
      publishedAt: status === "PUBLISHED" ? new Date() : null,
      authorId: adminId,
    },
  });

  await auditLog({ actorId: adminId, actorRole: "ADMIN", actionCategory: "BLOG", description: `Blog post "${post.title}" created` });
  return post;
}

export async function update(
  id: string,
  adminId: string,
  data: { title?: string; excerpt?: string; content?: string; coverImageUrl?: string | null; tags?: string[]; status?: "DRAFT" | "PUBLISHED"; slug?: string }
) {
  const existing = await prisma.blogPost.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Blog post not found");

  const slug =
    data.slug !== undefined || data.title !== undefined
      ? await uniqueSlug(slugify(data.slug || data.title || existing.title), id)
      : undefined;

  const goingLive = data.status === "PUBLISHED" && existing.status !== "PUBLISHED";

  const post = await prisma.blogPost.update({
    where: { id },
    data: {
      ...(data.title !== undefined ? { title: data.title.trim() } : {}),
      ...(slug !== undefined ? { slug } : {}),
      ...(data.excerpt !== undefined ? { excerpt: data.excerpt.trim() } : {}),
      ...(data.content !== undefined ? { content: data.content } : {}),
      ...(data.coverImageUrl !== undefined ? { coverImageUrl: data.coverImageUrl } : {}),
      ...(data.tags !== undefined ? { tags: data.tags } : {}),
      ...(data.status !== undefined ? { status: data.status } : {}),
      ...(goingLive ? { publishedAt: new Date() } : {}),
    },
  });

  await auditLog({ actorId: adminId, actorRole: "ADMIN", actionCategory: "BLOG", description: `Blog post "${post.title}" updated` });
  return post;
}

export async function setStatus(id: string, adminId: string, status: "DRAFT" | "PUBLISHED") {
  const existing = await prisma.blogPost.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Blog post not found");

  const goingLive = status === "PUBLISHED" && existing.status !== "PUBLISHED";
  const post = await prisma.blogPost.update({
    where: { id },
    data: { status, ...(goingLive ? { publishedAt: new Date() } : {}) },
  });

  await auditLog({
    actorId: adminId,
    actorRole: "ADMIN",
    actionCategory: "BLOG",
    description: `Blog post "${post.title}" ${status === "PUBLISHED" ? "published" : "unpublished"}`,
  });
  return post;
}

export async function remove(id: string, adminId: string) {
  const existing = await prisma.blogPost.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Blog post not found");

  await prisma.blogPost.delete({ where: { id } });
  await auditLog({ actorId: adminId, actorRole: "ADMIN", actionCategory: "BLOG", description: `Blog post "${existing.title}" deleted` });
}
