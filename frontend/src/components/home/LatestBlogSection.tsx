"use client";
import Link from "next/link";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BookOpen, CalendarDays } from "lucide-react";
import { blogApi } from "@/lib/api-client";
import { formatDate } from "@/lib/utils";
import { StaggerReveal } from "@/components/effects/TextReveal";
import type { BlogListResponse } from "@/types/blog";

/** Latest published posts, homepage teaser for the public blog — hidden
 * entirely (not an empty-state) until there's at least one post to show,
 * so a fresh install never displays a dead section here. */
export function LatestBlogSection() {
  const { data } = useQuery<BlogListResponse>({
    queryKey: ["blog-posts", "home-preview"],
    queryFn: () => blogApi.list({ limit: 3 }).then((r) => r.data),
  });

  const posts = data?.posts ?? [];
  if (posts.length === 0) return null;

  return (
    <section className="relative overflow-hidden bg-[#FAF8F7] py-24">
      <div className="pointer-events-none absolute left-0 top-0 h-72 w-72 -translate-y-1/3 -translate-x-1/3 rounded-full bg-[#B8536B]/5 blur-[110px]" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <StaggerReveal className="mb-12 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B8536B]/20 bg-[#B8536B]/5 px-3.5 py-1 text-xs font-semibold tracking-wide text-[#B8536B]">
              <BookOpen className="h-3.5 w-3.5" /> From The Blog
            </span>
            <h2 className="mt-4 font-display text-4xl font-medium tracking-tight text-[#2B1E20] sm:text-5xl">
              Beauty Tips &amp; Salon Guides
            </h2>
            <p className="mt-2 text-base text-[#2B1E20]/55">
              Hair, skin, bridal makeup, and everything else before your next salon visit.
            </p>
          </div>

          <Link
            href="/blog"
            className="group inline-flex shrink-0 items-center gap-2 rounded-full border border-[#2B1E20]/15 px-5 py-2.5 text-sm font-medium text-[#2B1E20] transition-colors duration-200 hover:border-[#B8536B]/40 hover:text-[#B8536B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8536B]"
          >
            View All Posts
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        </StaggerReveal>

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
                <h3 className="mt-1.5 line-clamp-2 font-display text-lg font-bold leading-snug text-gray-900 group-hover:text-[#B8536B]">
                  {post.title}
                </h3>
                <p className="mt-2 line-clamp-2 text-sm text-gray-500">{post.excerpt}</p>
                <div className="mt-4 flex items-center gap-1.5 border-t border-gray-100 pt-3 text-xs text-gray-400">
                  <CalendarDays className="h-3.5 w-3.5" />
                  {formatDate(post.publishedAt ?? post.createdAt)}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
