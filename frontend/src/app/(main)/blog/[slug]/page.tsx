import type { Metadata } from "next";
import { BlogDetailClient } from "./BlogDetailClient";

const SITE_URL = "https://www.findparlour.com";
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "https://parlourghar-api-2w92h.ondigitalocean.app";

type BlogSummary = {
  title: string;
  excerpt: string;
  content: string;
  coverImageUrl: string | null;
  tags: string[];
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  author: { name: string } | null;
};

// Server-side fetch, used only to build metadata/JSON-LD — the client
// component does its own full fetch (with loading/error states) via
// react-query, so this stays a lightweight, best-effort call.
async function fetchPost(slug: string): Promise<BlogSummary | null> {
  try {
    const res = await fetch(`${API_URL}/blog/${slug}`, { next: { revalidate: 300 }, signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    return (await res.json()) as BlogSummary;
  } catch {
    return null;
  }
}

function buildArticleJsonLd(post: BlogSummary, slug: string) {
  const url = `${SITE_URL}/blog/${slug}`;
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt,
    ...(post.coverImageUrl ? { image: [post.coverImageUrl] } : {}),
    datePublished: post.publishedAt ?? post.createdAt,
    dateModified: post.updatedAt,
    author: { "@type": "Person", name: post.author?.name ?? "Findparlour Team" },
    publisher: { "@type": "Organization", name: "Findparlour", logo: { "@type": "ImageObject", url: `${SITE_URL}/logo/logo-full.png` } },
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await fetchPost(slug);

  if (!post) {
    return { title: "Blog Post Not Found", alternates: { canonical: `/blog/${slug}` } };
  }

  const description = post.excerpt.slice(0, 155);
  const image = post.coverImageUrl || "/logo/logo-full.png";
  const url = `${SITE_URL}/blog/${slug}`;

  return {
    title: post.title,
    description,
    alternates: { canonical: `/blog/${slug}` },
    openGraph: {
      type: "article",
      title: post.title,
      description,
      url,
      images: [{ url: image, width: 1200, height: 630, alt: post.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description,
      images: [image],
    },
  };
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await fetchPost(slug);

  return (
    <>
      {post && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(buildArticleJsonLd(post, slug)).replace(/</g, "\\u003c") }}
        />
      )}
      <BlogDetailClient slug={slug} />
    </>
  );
}
