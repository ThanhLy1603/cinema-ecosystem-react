import type { AxiosResponse } from 'axios';
import axiosInstance from '@/api/axiosClient';
import type {
   AdminAiStatus,
   AdminKnowledgeArticle,
   KnowledgeArticleRequest,
   KnowledgeMatch,
   KnowledgeReindexResult,
} from '@/types/ai/aiKnowledge';
import type { ApiResponse } from '@/types/common/api';

const KNOWLEDGE_PATH: string = '/admin/ai/knowledge';

export interface SavedKnowledgeArticle {
   adminKnowledgeArticle: AdminKnowledgeArticle;
   message: string;
}

export async function listKnowledgeArticles(): Promise<AdminKnowledgeArticle[]> {
   const axiosResponse: AxiosResponse<ApiResponse<AdminKnowledgeArticle[]>> =
      await axiosInstance.get<ApiResponse<AdminKnowledgeArticle[]>>(KNOWLEDGE_PATH);
   return axiosResponse.data.data;
}

export async function getAdminAiStatus(): Promise<AdminAiStatus> {
   const axiosResponse: AxiosResponse<ApiResponse<AdminAiStatus>> = await axiosInstance.get<ApiResponse<AdminAiStatus>>(
      `${KNOWLEDGE_PATH}/status`,
   );
   return axiosResponse.data.data;
}

export async function createKnowledgeArticle(
   knowledgeArticleRequest: KnowledgeArticleRequest,
): Promise<SavedKnowledgeArticle> {
   const axiosResponse: AxiosResponse<ApiResponse<AdminKnowledgeArticle>> = await axiosInstance.post<
      ApiResponse<AdminKnowledgeArticle>
   >(KNOWLEDGE_PATH, knowledgeArticleRequest);
   return { adminKnowledgeArticle: axiosResponse.data.data, message: axiosResponse.data.message };
}

export async function updateKnowledgeArticle(
   articleId: number,
   knowledgeArticleRequest: KnowledgeArticleRequest,
): Promise<SavedKnowledgeArticle> {
   const axiosResponse: AxiosResponse<ApiResponse<AdminKnowledgeArticle>> = await axiosInstance.put<
      ApiResponse<AdminKnowledgeArticle>
   >(`${KNOWLEDGE_PATH}/${articleId}`, knowledgeArticleRequest);
   return { adminKnowledgeArticle: axiosResponse.data.data, message: axiosResponse.data.message };
}

export async function deleteKnowledgeArticle(articleId: number): Promise<void> {
   await axiosInstance.delete<ApiResponse<void>>(`${KNOWLEDGE_PATH}/${articleId}`);
}

export async function reindexKnowledgeArticles(): Promise<KnowledgeReindexResult> {
   const axiosResponse: AxiosResponse<ApiResponse<KnowledgeReindexResult>> = await axiosInstance.post<
      ApiResponse<KnowledgeReindexResult>
   >(`${KNOWLEDGE_PATH}/reindex`);
   return axiosResponse.data.data;
}

export async function searchKnowledgePreview(query: string): Promise<KnowledgeMatch[]> {
   const axiosResponse: AxiosResponse<ApiResponse<KnowledgeMatch[]>> = await axiosInstance.get<
      ApiResponse<KnowledgeMatch[]>
   >(`${KNOWLEDGE_PATH}/search`, { params: { query } });
   return axiosResponse.data.data;
}
