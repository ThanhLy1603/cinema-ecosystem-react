import type { AxiosResponse } from 'axios';
import axiosInstance from '@/api/axiosClient';
import type { AiChatReply, AiChatRequest, AiStatus } from '@/types/ai/aiChat';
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
