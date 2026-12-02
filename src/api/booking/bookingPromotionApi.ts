import type { AxiosResponse } from 'axios';
import axiosInstance from '@/api/axiosClient';
import type { BookingPointsRequest, BookingPromotion, BookingPromotionRequest } from '@/types/booking/bookingPromotion';
import type { ApiResponse } from '@/types/common/api';

export async function getPendingPromotion(bookingId: number): Promise<BookingPromotion> {
   const axiosResponse: AxiosResponse<ApiResponse<BookingPromotion>> = await axiosInstance.get<
      ApiResponse<BookingPromotion>
   >('/bookings/pending/promotion', { params: { bookingId } });
   return axiosResponse.data.data;
}

export async function applyPendingPromotion(
   bookingId: number,
   bookingPromotionRequest: BookingPromotionRequest,
): Promise<BookingPromotion> {
   const axiosResponse: AxiosResponse<ApiResponse<BookingPromotion>> = await axiosInstance.put<
      ApiResponse<BookingPromotion>
   >('/bookings/pending/promotion', bookingPromotionRequest, { params: { bookingId } });
   return axiosResponse.data.data;
}

export async function removePendingPromotion(bookingId: number): Promise<BookingPromotion> {
   const axiosResponse: AxiosResponse<ApiResponse<BookingPromotion>> = await axiosInstance.delete<
      ApiResponse<BookingPromotion>
   >('/bookings/pending/promotion', { params: { bookingId } });
   return axiosResponse.data.data;
}

export async function applyPendingPoints(
   bookingId: number,
   bookingPointsRequest: BookingPointsRequest,
): Promise<BookingPromotion> {
   const axiosResponse: AxiosResponse<ApiResponse<BookingPromotion>> = await axiosInstance.put<
      ApiResponse<BookingPromotion>
   >('/bookings/pending/points', bookingPointsRequest, { params: { bookingId } });
   return axiosResponse.data.data;
}

export async function removePendingPoints(bookingId: number): Promise<BookingPromotion> {
   const axiosResponse: AxiosResponse<ApiResponse<BookingPromotion>> = await axiosInstance.delete<
      ApiResponse<BookingPromotion>
   >('/bookings/pending/points', { params: { bookingId } });
   return axiosResponse.data.data;
}
