"use client";
import { useState } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus, Pencil, Trash2, Search, BookOpen, FileText, Eye, Send, Undo2,
} from "lucide-react";
import { adminBlogApi } from "@/lib/api-client";
import { PageSpinner } from "@/components/shared/LoadingSpinner";
import { EmptyState } from "@/components/shared/EmptyState";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { useToastStore } from "@/store/toastStore";
import { formatDate, cn } from "@/lib/utils";
import type { BlogPost } from "@/types/blog";

interface AdminBlogListResponse {
  posts: (BlogPost & { author: { id: string; name: string } | null })[];
  stats: { total: number; published: number; drafts: number };
}

export default function AdminBlogPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"" | "DRAFT" | "PUBLISHED">("");
  const qc = useQueryClient();
  const pushToast = useToastStore((s) => s.push);

  const { data, isLoading } = useQuery<AdminBlogListResponse>({
    queryKey: ["admin-blog", search, status],
    queryFn: () => adminBlogApi.list({ search: search || undefined, status: status || undefined }).then((r) => r.data),
  });

  const toggleStatus = useMutation({
    mutationFn: (post: BlogPost) => adminBlogApi.setStatus(post.id, post.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED"),
    onSuccess: (_data, post) => {
      qc.invalidateQueries({ queryKey: ["admin-blog"] });
      pushToast({
        variant: "success",
        title: post.status === "PUBLISHED" ? "Post unpublished" : "Post published",
        description: post.status === "PUBLISHED" ? "It's no longer visible on the site." : "It's now live on the blog.",
      });
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) => adminBlogApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-blog"] });
      pushToast({ variant: "success", title: "Blog post deleted" });
    },
  });

  if (isLoading) return <PageSpinner />;

  const posts = data?.posts ?? [];
  const stats = data?.stats ?? { total: 0, published: 0, drafts: 0 };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-gray-900">Blog Management</h1>
          <p className="mt-1 text-sm text-gray-500">Write, edit, and publish posts to the public Findparlour blog.</p>
        </div>
        <Button variant="magenta" asChild className="self-start">
          <Link href="/admin/blog/new">
            <Plus className="h-4 w-4" /> New Post
          </Link>
        </Button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-3xl border border-gray-100 bg-white p-5 shadow-[0_1px_3px_rgba(16,24,40,0.06)]">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-purple-50">
            <BookOpen className="h-5 w-5 text-brand-purple-600" />
          </span>
          <p className="mt-3.5 text-[26px] font-extrabold leading-none tracking-tight text-gray-900">{stats.total}</p>
          <p className="mt-1.5 text-sm font-semibold text-gray-600">Total posts</p>
        </div>
        <div className="rounded-3xl border border-gray-100 bg-white p-5 shadow-[0_1px_3px_rgba(16,24,40,0.06)]">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50">
            <Send className="h-5 w-5 text-emerald-600" />
          </span>
          <p className="mt-3.5 text-[26px] font-extrabold leading-none tracking-tight text-gray-900">{stats.published}</p>
          <p className="mt-1.5 text-sm font-semibold text-gray-600">Published</p>
        </div>
        <div className="rounded-3xl border border-gray-100 bg-white p-5 shadow-[0_1px_3px_rgba(16,24,40,0.06)]">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50">
            <FileText className="h-5 w-5 text-amber-600" />
          </span>
          <p className="mt-3.5 text-[26px] font-extrabold leading-none tracking-tight text-gray-900">{stats.drafts}</p>
          <p className="mt-1.5 text-sm font-semibold text-gray-600">Drafts</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title…"
            className="h-10 w-full rounded-xl border border-gray-200 bg-white pl-10 pr-4 text-sm shadow-sm placeholder:text-gray-400 focus:border-brand-purple-400 focus:outline-none focus:ring-2 focus:ring-brand-purple-100"
          />
        </div>
        <div className="flex gap-2">
          {(["", "PUBLISHED", "DRAFT"] as const).map((s) => (
            <button
              key={s || "all"}
              onClick={() => setStatus(s)}
              className={cn(
                "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
                status === s ? "bg-brand-purple-700 text-white" : "bg-brand-purple-50 text-gray-600 hover:bg-brand-purple-100"
              )}
            >
              {s === "" ? "All" : s === "PUBLISHED" ? "Published" : "Drafts"}
            </button>
          ))}
        </div>
      </div>

      {posts.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-gray-200 bg-white">
          <EmptyState
            icon={BookOpen}
            title="No blog posts yet"
            description="Create your first post to start publishing to the Findparlour blog."
            action={
              <Button variant="magenta" asChild>
                <Link href="/admin/blog/new"><Plus className="h-4 w-4" /> New Post</Link>
              </Button>
            }
          />
        </div>
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-gray-100 bg-white shadow-[0_1px_3px_rgba(16,24,40,0.06)]">
          <table className="w-full min-w-[720px]">
            <thead>
              <tr className="border-b bg-gray-50">
                {["TITLE", "STATUS", "AUTHOR", "VIEWS", "DATE", "ACTIONS"].map((h) => (
                  <th key={h} className="px-5 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-gray-500">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {posts.map((post) => (
                <tr key={post.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-5 py-4">
                    <p className="max-w-xs truncate font-semibold text-gray-900">{post.title}</p>
                    <p className="text-xs text-gray-400">/blog/{post.slug}</p>
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge status={post.status as any} />
                  </td>
                  <td className="px-5 py-4 text-sm text-gray-600">{post.author?.name ?? "—"}</td>
                  <td className="px-5 py-4 text-sm text-gray-600">
                    <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> {post.views}</span>
                  </td>
                  <td className="px-5 py-4 text-sm text-gray-600">
                    {formatDate(post.publishedAt ?? post.createdAt)}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/admin/blog/${post.id}/edit`}
                        className="rounded-lg p-1.5 text-gray-400 hover:bg-brand-purple-50 hover:text-brand-purple-600 transition-colors"
                        aria-label="Edit"
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>
                      <button
                        onClick={() => toggleStatus.mutate(post)}
                        disabled={toggleStatus.isPending}
                        className="rounded-lg p-1.5 text-gray-400 hover:bg-emerald-50 hover:text-emerald-600 transition-colors disabled:opacity-50"
                        aria-label={post.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                        title={post.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                      >
                        {post.status === "PUBLISHED" ? <Undo2 className="h-4 w-4" /> : <Send className="h-4 w-4" />}
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm(`Permanently delete "${post.title}"? This can't be undone.`)) {
                            remove.mutate(post.id);
                          }
                        }}
                        disabled={remove.isPending}
                        className="rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors disabled:opacity-50"
                        aria-label="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
