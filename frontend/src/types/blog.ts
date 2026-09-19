export type BlogStatus = "DRAFT" | "PUBLISHED";

export interface BlogAuthor {
  id: string;
  name: string;
  avatarUrl?: string | null;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImageUrl: string | null;
  tags: string[];
  status: BlogStatus;
  views: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  author: BlogAuthor | null;
}

export interface BlogListResponse {
  posts: BlogPost[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
