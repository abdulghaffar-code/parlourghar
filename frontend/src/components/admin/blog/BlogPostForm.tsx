"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Save, Send, X, ImagePlus, Loader2 } from "lucide-react";
import { adminBlogApi, uploadsApi } from "@/lib/api-client";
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

  const contentRef = useRef<HTMLTextAreaElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [insertingImage, setInsertingImage] = useState(false);

  // Auto-derive the slug from the title until the admin edits it directly.
  useEffect(() => {
    if (!slugTouched) setSlug(slugify(title));
  }, [title, slugTouched]);

  // Uploads the picked file and drops `![](url)` into the content at the
  // cursor (or the end, if the textarea never had focus) — BlogDetailClient
  // renders any paragraph matching that pattern as an actual <Image> instead
  // of text, so this is how images get embedded inside the article body
  // itself, separate from the one cover image above.
  async function handleInsertImage(file: File | undefined) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      pushToast({ variant: "error", title: "File too large", description: `"${file.name}" is over 5MB. Please choose a smaller image.` });
      return;
    }
    setInsertingImage(true);
    try {
      const { data } = await uploadsApi.uploadFile(file);
      const textarea = contentRef.current;
      const snippet = `![](${data.url})`;
      if (textarea) {
        const start = textarea.selectionStart ?? content.length;
        const end = textarea.selectionEnd ?? content.length;
        const before = content.slice(0, start);
        const after = content.slice(end);
        const needsLeadingBreak = before.length > 0 && !before.endsWith("\n\n");
        const insert = `${needsLeadingBreak ? "\n\n" : ""}${snippet}\n\n`;
        const next = `${before}${insert}${after}`;
        setContent(next);
        const cursor = before.length + insert.length;
        requestAnimationFrame(() => {
          textarea.focus();
          textarea.setSelectionRange(cursor, cursor);
        });
      } else {
        setContent((c) => `${c}${c.endsWith("\n\n") || !c ? "" : "\n\n"}${snippet}\n\n`);
      }
    } catch (err: any) {
      pushToast({
        variant: "error",
        title: "Image upload failed",
        description: err?.response?.data?.message ?? "Please try again.",
      });
    } finally {
      setInsertingImage(false);
      if (imageInputRef.current) imageInputRef.current.value = "";
    }
  }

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
              <div className="flex items-center justify-between">
                <Label>Content</Label>
                <button
                  type="button"
                  disabled={insertingImage}
                  onClick={() => imageInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-[#B8536B] transition-colors hover:bg-[#B8536B]/10 disabled:opacity-50"
                >
                  {insertingImage ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImagePlus className="h-3.5 w-3.5" />}
                  {insertingImage ? "Uploading…" : "Insert Image"}
                </button>
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleInsertImage(e.target.files?.[0])}
                />
              </div>
              <Textarea
                ref={contentRef}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={16}
                placeholder="Write the full post here. Leave a blank line between paragraphs."
                className="min-h-[360px]"
              />
              <p className="mt-1 text-xs text-gray-400">
                Use &quot;Insert Image&quot; to drop a photo in at your cursor. Start a line with{" "}
                <code className="rounded bg-gray-100 px-1 py-0.5">## </code> for a section heading or{" "}
                <code className="rounded bg-gray-100 px-1 py-0.5">### </code> for a sub-heading.
              </p>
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
