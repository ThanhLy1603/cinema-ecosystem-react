import type { AxiosResponse } from 'axios';
import axiosInstance from '@/api/axiosClient';
import type { BookingPromotion, BookingPromotionRequest } from '@/types/booking/bookingPromotion';
import type { ApiResponse } from '@/types/common/api';

export async function getPendingPromotion(): Promise<BookingPromotion> {
   const axiosResponse: AxiosResponse<ApiResponse<BookingPromotion>> =
      await axiosInstance.get<ApiResponse<BookingPromotion>>('/bookings/pending/promotion');
   return axiosResponse.data.data;
}

export async function applyPendingPromotion(
   bookingPromotionRequest: BookingPromotionRequest,
): Promise<BookingPromotion> {
   const axiosResponse: AxiosResponse<ApiResponse<BookingPromotion>> = await axiosInstance.put<
      ApiResponse<BookingPromotion>
   >('/bookings/pending/promotion', bookingPromotionRequest);
   return axiosResponse.data.data;
}

export async function removePendingPromotion(): Promise<BookingPromotion> {
   const axiosResponse: AxiosResponse<ApiResponse<BookingPromotion>> =
      await axiosInstance.delete<ApiResponse<BookingPromotion>>('/bookings/pending/promotion');
   return axiosResponse.data.data;
}
