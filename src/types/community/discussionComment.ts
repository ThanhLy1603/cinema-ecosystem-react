export interface DiscussionCommentRequest {
  requestId: string;
  parentId?: number;
  content: string;
}

export interface DiscussionComment {
  id: number;
  parentId?: number | null;
  depth: number;
  authorName?: string | null;
  content?: string | null;
  hidden: boolean;
  createdAt?: string | null;
}

export interface DiscussionCommentThread {
  rootId: number;
  comments: DiscussionComment[];
}
