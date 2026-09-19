"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Tag, Eye, CalendarDays } from "lucide-react";
import { blogApi } from "@/lib/api-client";
import { formatDate, cn } from "@/lib/utils";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageSpinner } from "@/components/shared/LoadingSpinner";
import type { BlogListResponse } from "@/types/blog";

export function BlogListClient() {
  const [tag, setTag] = useState<string | null>(null);

  const { data: tags } = useQuery({
    queryKey: ["blog-tags"],
    queryFn: () => blogApi.tags().then((r) => r.data),
  });

  const { data, isLoading } = useQuery<BlogListResponse>({
    queryKey: ["blog-posts", tag],
    queryFn: () => blogApi.list({ tag: tag ?? undefined, limit: 24 }).then((r) => r.data),
  });

  const posts = data?.posts ?? [];

  return (
    <div className="min-h-screen bg-[#FBF4F1]">
      {/* Hero */}
      <div className="border-b border-[#F6D6DB]/40 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 text-center sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B8536B]/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#B8536B]">
            <BookOpen className="h-3.5 w-3.5" /> Findparlour Blog
          </span>
          <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
            Beauty tips, trends &amp; salon guides
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-gray-500 sm:text-base">
            Hair, skin, bridal makeup, and everything else you need to know before your next salon visit.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Tag filter */}
        {!!tags?.length && (
          <div className="mb-8 flex flex-wrap items-center gap-2">
            <button
              onClick={() => setTag(null)}
              className={cn(
                "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
                tag === null ? "bg-[#B8536B] text-white" : "bg-white text-gray-600 hover:bg-[#B8536B]/5 border border-gray-200"
              )}
            >
              All Posts
            </button>
            {tags.map((t) => (
              <button
                key={t}
                onClick={() => setTag(t)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
                  tag === t ? "bg-[#B8536B] text-white" : "bg-white text-gray-600 hover:bg-[#B8536B]/5 border border-gray-200"
                )}
              >
                <Tag className="h-3 w-3" /> {t}
              </button>
            ))}
          </div>
        )}

        {isLoading ? (
          <PageSpinner />
        ) : posts.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No blog posts yet"
            description="Check back soon. We're working on fresh beauty tips and salon guides."
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <Link
                key={post.id}
                href={`/blog/${post.slug}`}
                className="group overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-[0_1px_3px_rgba(16,24,40,0.06)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-12px_rgba(184,83,107,0.18)]"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F6D6DB]/30">
                  {post.coverImageUrl ? (
                    <Image
                      src={post.coverImageUrl}
                      alt={post.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <BookOpen className="h-10 w-10 text-[#B8536B]/30" />
                    </div>
                  )}
                </div>
                <div className="p-5">
                  {post.tags[0] && (
                    <span className="text-[11px] font-bold uppercase tracking-wide text-[#B8536B]">{post.tags[0]}</span>
                  )}
                  <h2 className="mt-1.5 line-clamp-2 font-display text-lg font-bold leading-snug text-gray-900 group-hover:text-[#B8536B]">
                    {post.title}
                  </h2>
                  <p className="mt-2 line-clamp-2 text-sm text-gray-500">{post.excerpt}</p>
                  <div className="mt-4 flex items-center gap-4 border-t border-gray-100 pt-3 text-xs text-gray-400">
                    <span className="flex items-center gap-1">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {post.publishedAt ? formatDate(post.publishedAt) : formatDate(post.createdAt)}
                    </span>
                    <span className="flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" />
                      {post.views}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
