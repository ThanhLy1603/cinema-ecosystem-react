export type KnowledgeCategory = 'CINEMA_INFO' | 'TICKET_POLICY' | 'FAQ' | 'MOVIE_SYNOPSIS';

export type KnowledgeIndexState = 'INDEXED' | 'PENDING' | 'OUTDATED';

export interface AdminKnowledgeArticle {
  id: number;
  category: KnowledgeCategory;
  title: string;
  content: string;
  active: boolean;
  indexState: KnowledgeIndexState;
  embeddedAt: string | null;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface KnowledgeArticleRequest {
  category: KnowledgeCategory;
  title: string;
  content: string;
  active: boolean;
  version: number | null;
}

export interface KnowledgeMatch {
  id: number;
  category: KnowledgeCategory;
  title: string;
  content: string;
  similarity: number;
}

export interface KnowledgeReindexResult {
  indexedCount: number;
  failedCount: number;
  remainingCount: number;
}

export interface AdminAiStatus {
  chatAvailable: boolean;
  embeddingAvailable: boolean;
  embeddingModel: string;
  totalArticles: number;
  pendingArticles: number;
}
