import type { KnowledgeCategory } from './aiKnowledge';

export type AiChatRole = 'USER' | 'ASSISTANT';

export interface AiChatHistoryMessage {
  role: AiChatRole;
  content: string;
}

export interface AiChatRequest {
  message: string;
  history: AiChatHistoryMessage[];
}

export interface KnowledgeSource {
  id: number;
  category: KnowledgeCategory;
  title: string;
}

export interface AiChatReply {
  reply: string;
  sources: KnowledgeSource[];
}

export interface AiStatus {
  available: boolean;
  assistantName: string;
}

export interface ChatMessage {
  id: string;
  role: AiChatRole;
  content: string;
  sources: KnowledgeSource[];
  isFailed: boolean;
}
