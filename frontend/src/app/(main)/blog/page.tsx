import type { Metadata } from "next";
import { BlogListClient } from "./BlogListClient";

export const metadata: Metadata = {
  title: "Blog",
  description:
    "Beauty tips, hair and skincare guides, bridal makeup advice, and salon trends from the Findparlour team.",
  alternates: { canonical: "/blog" },
};

export default function BlogPage() {
  return <BlogListClient />;
}
