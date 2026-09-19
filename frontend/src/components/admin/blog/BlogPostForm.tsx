"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Save, Send, X } from "lucide-react";
import { adminBlogApi } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ImageUploadTile } from "@/components/parlour/onboarding/ImageUploadTile";
import { useToastStore } from "@/store/toastStore";
import { cn, slugify } from "@/lib/utils";
import type { BlogPost, BlogStatus } from "@/types/blog";

interface BlogPostFormProps {
  post?: BlogPost;
}

/** Shared create/edit form for admin blog posts — content is a large plain
 * textarea (paragraphs separated by a blank line) rather than a rich-text
 * editor, matching how the public page renders it (see BlogDetailClient). */
export function BlogPostForm({ post }: BlogPostFormProps) {
  const router = useRouter();
  const qc = useQueryClient();
  const pushToast = useToastStore((s) => s.push);

  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!!post);
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [coverImageUrl, setCoverImageUrl] = useState(post?.coverImageUrl ?? "");
  const [tagsInput, setTagsInput] = useState(post?.tags.join(", ") ?? "");
  const [status, setStatus] = useState<BlogStatus>(post?.status ?? "DRAFT");
  const [error, setError] = useState("");

  // Auto-derive the slug from the title until the admin edits it directly.
  useEffect(() => {
    if (!slugTouched) setSlug(slugify(title));
  }, [title, slugTouched]);

  function buildPayload(nextStatus: BlogStatus) {
    return {
      title: title.trim(),
      slug: slug.trim(),
      excerpt: excerpt.trim(),
      content: content.trim(),
      coverImageUrl: coverImageUrl || null,
      tags: tagsInput.split(",").map((t) => t.trim()).filter(Boolean),
      status: nextStatus,
    };
  }

  const save = useMutation({
    mutationFn: (nextStatus: BlogStatus) =>
      post ? adminBlogApi.update(post.id, buildPayload(nextStatus)) : adminBlogApi.create(buildPayload(nextStatus)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-blog"] });
      pushToast({
        variant: "success",
        title: post ? "Blog post updated" : "Blog post created",
      });
      router.push("/admin/blog");
    },
    onError: (err: any) => {
      pushToast({
        variant: "error",
        title: "Couldn't save post",
        description: err?.response?.data?.message ?? "Please check the form and try again.",
      });
    },
  });

  function handleSubmit(e: React.FormEvent, nextStatus: BlogStatus) {
    e.preventDefault();
    setError("");
    if (!title.trim()) return setError("Title is required.");
    if (!excerpt.trim()) return setError("Excerpt is required.");
    if (!content.trim()) return setError("Content is required.");
    save.mutate(nextStatus);
  }

  return (
    <form className="space-y-6">
      {error && <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">{error}</div>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div>
              <Label>Title</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. 5 Bridal Makeup Trends for 2026" />
            </div>
            <div className="mt-4">
              <Label>Slug</Label>
              <Input
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(slugify(e.target.value));
                }}
                placeholder="bridal-makeup-trends-2026"
              />
              <p className="mt-1 text-xs text-gray-400">Public URL: /blog/{slug || "…"}</p>
            </div>
            <div className="mt-4">
              <Label>Excerpt</Label>
              <Textarea
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                rows={2}
                placeholder="A one or two sentence summary shown on the blog listing page."
              />
            </div>
            <div className="mt-4">
              <Label>Content</Label>
              <Textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={16}
                placeholder="Write the full post here. Leave a blank line between paragraphs."
                className="min-h-[360px]"
              />
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <Label>Cover Image</Label>
            <ImageUploadTile
              label="Upload cover image"
              helperText="Recommended 1200×630"
              aspect="video"
              value={coverImageUrl}
              onChange={setCoverImageUrl}
              onRemove={() => setCoverImageUrl("")}
            />
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <Label>Tags</Label>
            <Input value={tagsInput} onChange={(e) => setTagsInput(e.target.value)} placeholder="Hair Care, Bridal, Trends" />
            <p className="mt-1 text-xs text-gray-400">Comma-separated. Used for the blog's tag filter.</p>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <Label>Status</Label>
            <div className="mt-1.5 flex gap-2">
              {(["DRAFT", "PUBLISHED"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatus(s)}
                  className={cn(
                    "flex-1 rounded-xl px-3 py-2 text-sm font-semibold transition-colors",
                    status === s ? "bg-[#B8536B] text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  )}
                >
                  {s === "DRAFT" ? "Draft" : "Published"}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 border-t border-gray-100 pt-5">
        <Button type="button" variant="secondary" onClick={() => router.push("/admin/blog")}>
          <X className="h-4 w-4" /> Cancel
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={save.isPending}
          onClick={(e) => handleSubmit(e, "DRAFT")}
        >
          <Save className="h-4 w-4" /> Save as Draft
        </Button>
        <Button
          type="button"
          variant="magenta"
          disabled={save.isPending}
          onClick={(e) => handleSubmit(e, "PUBLISHED")}
        >
          <Send className="h-4 w-4" /> {save.isPending ? "Saving…" : "Publish"}
        </Button>
      </div>
    </form>
  );
}
