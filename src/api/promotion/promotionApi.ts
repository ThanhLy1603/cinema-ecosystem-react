import type { AxiosResponse } from 'axios';
import axiosInstance from '@/api/axiosClient';
import type { ApiResponse } from '@/types/common/api';
import type { AdminPromotion, PromotionRequest, PromotionStatus, PublicPromotion } from '@/types/promotion/promotion';

export async function getPublicPromotions(): Promise<PublicPromotion[]> {
   const axiosResponse: AxiosResponse<ApiResponse<PublicPromotion[]>> =
      await axiosInstance.get<ApiResponse<PublicPromotion[]>>('/promotions/public');
   return axiosResponse.data.data;
}

export async function listAdminPromotions(): Promise<AdminPromotion[]> {
   const axiosResponse: AxiosResponse<ApiResponse<AdminPromotion[]>> =
      await axiosInstance.get<ApiResponse<AdminPromotion[]>>('/admin/promotions');
   return axiosResponse.data.data;
}

export async function exportPromotions(keyword: string, state: string): Promise<Blob> {
   const axiosResponse: AxiosResponse<Blob> = await axiosInstance.get<Blob>('/admin/promotions/export', {
      params: { keyword: keyword || undefined, state: state || undefined },
      responseType: 'blob',
   });
   return axiosResponse.data;
}

export async function createPromotion(promotionRequest: PromotionRequest): Promise<AdminPromotion> {
   const axiosResponse: AxiosResponse<ApiResponse<AdminPromotion>> = await axiosInstance.post<
      ApiResponse<AdminPromotion>
   >('/admin/promotions', promotionRequest);
   return axiosResponse.data.data;
}

export async function updatePromotion(
   promotionId: number,
   promotionRequest: PromotionRequest,
): Promise<AdminPromotion> {
   const axiosResponse: AxiosResponse<ApiResponse<AdminPromotion>> = await axiosInstance.put<
      ApiResponse<AdminPromotion>
   >(`/admin/promotions/${promotionId}`, promotionRequest);
   return axiosResponse.data.data;
}

export async function changePromotionStatus(
   promotionId: number,
   promotionStatus: PromotionStatus,
): Promise<AdminPromotion> {
   const action: string = promotionStatus === 'ACTIVE' ? 'activate' : 'deactivate';
   const axiosResponse: AxiosResponse<ApiResponse<AdminPromotion>> = await axiosInstance.post<
      ApiResponse<AdminPromotion>
   >(`/admin/promotions/${promotionId}/${action}`);
   return axiosResponse.data.data;
}

export async function updatePromotionThumbnail(promotionId: number, thumbnailUrl: string): Promise<AdminPromotion> {
   const axiosResponse: AxiosResponse<ApiResponse<AdminPromotion>> = await axiosInstance.put<
      ApiResponse<AdminPromotion>
   >(`/admin/promotions/${promotionId}/thumbnail`, { thumbnailUrl });
   return axiosResponse.data.data;
}
