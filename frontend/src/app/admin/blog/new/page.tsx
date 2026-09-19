"use client";
import { BlogPostForm } from "@/components/admin/blog/BlogPostForm";

export default function NewBlogPostPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-gray-900">New Blog Post</h1>
        <p className="mt-1 text-sm text-gray-500">Write a new post for the public Findparlour blog.</p>
      </div>
      <BlogPostForm />
    </div>
  );
}
