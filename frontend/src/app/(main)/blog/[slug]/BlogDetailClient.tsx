"use client";
import Link from "next/link";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CalendarDays, Eye, Tag, BookOpen } from "lucide-react";
import { blogApi } from "@/lib/api-client";
import { formatDate, getInitials } from "@/lib/utils";
import { PageSpinner } from "@/components/shared/LoadingSpinner";
import { EmptyState } from "@/components/shared/EmptyState";
import type { BlogPost } from "@/types/blog";

/** Matches a whole paragraph that is just `![alt](url)` — how the admin's
 * "Insert Image" button embeds an inline image (see BlogPostForm). Nothing
 * else in the content is ever treated as markup, so this is the only escape
 * hatch from plain-text paragraphs. */
const INLINE_IMAGE_RE = /^!\[([^\]]*)\]\((\S+)\)$/;

/** A paragraph starting with `## ` or `### ` renders as a real heading —
 * gives long-form posts proper document structure (h2/h3) for SEO and
 * scannability, without turning on full markdown/HTML rendering. */
const HEADING_RE = /^(##|###)\s+(.+)$/;

export function BlogDetailClient({ slug }: { slug: string }) {
  const { data: post, isLoading, isError } = useQuery<BlogPost>({
    queryKey: ["blog-post", slug],
    queryFn: () => blogApi.bySlug(slug).then((r) => r.data),
    retry: false,
  });

  if (isLoading) return <PageSpinner />;

  if (isError || !post) {
    return (
      <div className="min-h-screen bg-[#FBF4F1] py-16">
        <EmptyState
          icon={BookOpen}
          title="Blog post not found"
          description="This post may have been removed or unpublished."
          action={
            <Link href="/blog" className="rounded-xl bg-[#B8536B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#A05A65]">
              Back to Blog
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBF4F1] pb-16">
      {/* Cover */}
      <div className="relative aspect-[21/9] w-full overflow-hidden bg-[#F6D6DB]/30 sm:aspect-[3/1]">
        {post.coverImageUrl ? (
          <Image src={post.coverImageUrl} alt={post.title} fill sizes="100vw" className="object-cover" priority />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <BookOpen className="h-16 w-16 text-[#B8536B]/30" />
          </div>
        )}
      </div>

      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <Link
          href="/blog"
          className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#B8536B] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Blog
        </Link>

        <div className="mt-4 flex flex-wrap gap-2">
          {post.tags.map((t) => (
            <span key={t} className="inline-flex items-center gap-1 rounded-full bg-[#B8536B]/10 px-3 py-1 text-xs font-semibold text-[#B8536B]">
              <Tag className="h-3 w-3" /> {t}
            </span>
          ))}
        </div>

        <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight tracking-tight text-gray-900 sm:text-4xl">
          {post.title}
        </h1>

        <div className="mt-4 flex flex-wrap items-center gap-4 border-b border-gray-200 pb-6 text-sm text-gray-500">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#B8536B] to-[#E8A5AE] text-xs font-bold text-white">
              {getInitials(post.author?.name ?? "Findparlour")}
            </span>
            <span className="font-medium text-gray-700">{post.author?.name ?? "Findparlour Team"}</span>
          </div>
          <span className="flex items-center gap-1">
            <CalendarDays className="h-4 w-4" />
            {formatDate(post.publishedAt ?? post.createdAt)}
          </span>
          <span className="flex items-center gap-1">
            <Eye className="h-4 w-4" />
            {post.views} views
          </span>
        </div>

        {/* Content — plain text with paragraph breaks (no HTML rendering, so nothing here can inject markup)
            except the one recognized `![alt](url)` shape, rendered as a real image. */}
        <div className="prose prose-neutral mt-8 max-w-none text-[15px] leading-relaxed text-gray-700">
          {post.content.split(/\n{2,}/).map((para, i) => {
            const trimmed = para.trim();

            const imageMatch = INLINE_IMAGE_RE.exec(trimmed);
            if (imageMatch) {
              const [, alt, url] = imageMatch;
              return (
                <span key={i} className="relative mb-5 block aspect-video w-full overflow-hidden rounded-2xl bg-[#F6D6DB]/30">
                  <Image src={url} alt={alt || post.title} fill sizes="(max-width: 768px) 100vw, 768px" className="object-cover" />
                </span>
              );
            }

            const headingMatch = HEADING_RE.exec(trimmed);
            if (headingMatch) {
              const [, marker, text] = headingMatch;
              return marker === "##" ? (
                <h2 key={i} className="mb-4 mt-8 font-display text-2xl font-bold text-gray-900 first:mt-0">
                  {text}
                </h2>
              ) : (
                <h3 key={i} className="mb-3 mt-6 font-display text-xl font-bold text-gray-900">
                  {text}
                </h3>
              );
            }

            return (
              <p key={i} className="mb-5 whitespace-pre-line">
                {para}
              </p>
            );
          })}
        </div>
      </div>
    </div>
  );
}
