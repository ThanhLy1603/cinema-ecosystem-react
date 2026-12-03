import type { JSONContent } from '@tiptap/react';

export const BLOG_POST_STATUSES = ['DRAFT', 'PUBLISHED', 'ARCHIVED'] as const;
export type BlogPostStatus = (typeof BLOG_POST_STATUSES)[number];
export type BlogPostTransition = Exclude<BlogPostStatus, 'DRAFT'>;

export interface BlogPostSummary {
  id: number;
  title: string;
  slug: string;
  summary?: string | null;
  thumbnailUrl?: string | null;
  status: BlogPostStatus;
  createdAt?: string | null;
  publishedAt?: string | null;
}

export interface BlogPostDetail {
  post: BlogPostSummary;
  content: JSONContent;
  authorName?: string | null;
}

export interface AdminBlogPost {
  article: BlogPostDetail;
  version: number;
}

export interface BlogPostRequest {
  title: string;
  summary: string;
  thumbnailUrl: string;
  content: JSONContent;
}

export interface BlogPostUpdateRequest {
  version: number;
  post: BlogPostRequest;
}

export interface BlogPostStatusRequest {
  version: number;
  status: BlogPostTransition;
}
