"use client";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { adminBlogApi } from "@/lib/api-client";
import { PageSpinner } from "@/components/shared/LoadingSpinner";
import { BlogPostForm } from "@/components/admin/blog/BlogPostForm";
import type { BlogPost } from "@/types/blog";

export default function EditBlogPostPage() {
  const params = useParams<{ id: string }>();
  const { data: post, isLoading } = useQuery<BlogPost>({
    queryKey: ["admin-blog", params.id],
    queryFn: () => adminBlogApi.detail(params.id).then((r) => r.data),
  });

  if (isLoading) return <PageSpinner />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-gray-900">Edit Blog Post</h1>
        <p className="mt-1 text-sm text-gray-500">Update the content, cover image, tags, or status.</p>
      </div>
      {post && <BlogPostForm post={post} />}
    </div>
  );
}
