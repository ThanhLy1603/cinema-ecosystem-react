export type BlogCommentStatus = 'ACTIVE' | 'HIDDEN';

export interface BlogCommentStatusRequest {
  status: BlogCommentStatus;
}

export interface AdminBlogComment {
  id: number;
  parentId?: number | null;
  authorName?: string | null;
  content: string;
  status: BlogCommentStatus;
  createdAt?: string | null;
}
