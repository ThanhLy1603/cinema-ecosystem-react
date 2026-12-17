import type { AxiosResponse } from 'axios';
import axiosInstance from '@/api/axiosClient';
import type { AiChatReply, AiChatRequest, AiChatSession, AiChatMessage, AiStatus } from '@/types/ai/aiChat';
import type { ApiResponse } from '@/types/common/api';

export async function getAiStatus(): Promise<AiStatus> {
   const axiosResponse: AxiosResponse<ApiResponse<AiStatus>> =
      await axiosInstance.get<ApiResponse<AiStatus>>('/ai/status');
   return axiosResponse.data.data;
}

export async function sendAiChatMessage(aiChatRequest: AiChatRequest): Promise<AiChatReply> {
   const axiosResponse: AxiosResponse<ApiResponse<AiChatReply>> = await axiosInstance.post<ApiResponse<AiChatReply>>(
      '/ai/chat',
      aiChatRequest,
   );
   return axiosResponse.data.data;
}

export async function listAiChatSessions(): Promise<AiChatSession[]> {
   const axiosResponse: AxiosResponse<ApiResponse<AiChatSession[]>> =
      await axiosInstance.get<ApiResponse<AiChatSession[]>>('/ai/sessions');
   return axiosResponse.data.data;
}

export async function getAiChatSessionMessages(sessionId: number): Promise<AiChatMessage[]> {
   const axiosResponse: AxiosResponse<ApiResponse<AiChatMessage[]>> = await axiosInstance.get<
      ApiResponse<AiChatMessage[]>
   >(`/ai/sessions/${sessionId}/messages`);
   return axiosResponse.data.data;
}

export async function deleteAiChatSession(sessionId: number): Promise<void> {
   await axiosInstance.delete<ApiResponse<null>>(`/ai/sessions/${sessionId}`);
}
