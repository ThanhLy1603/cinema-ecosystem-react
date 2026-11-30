import type { AxiosResponse } from 'axios';
import axiosInstance from '@/api/axiosClient';
import type { ApiResponse } from '@/types/common/api';
import type {
   AdminShowtimeSearchParams,
   BulkShowtimeResult,
   CinemaShowtimes,
   MovieInfo,
   MovieShowtimeDates,
   PublicMovieShowtimes,
   Showtime,
   ShowtimeBulkCreateRequest,
   ShowtimeDayCopyRequest,
   ShowtimeDuplicateRequest,
   ShowtimeRequest,
} from '@/types/showtime/showtime';

export async function getPublicShowtimes(
   cinemaId: number,
   date: string,
   movieId: number | null,
): Promise<PublicMovieShowtimes[]> {
   const axiosResponse: AxiosResponse<ApiResponse<PublicMovieShowtimes[]>> = await axiosInstance.get<
      ApiResponse<PublicMovieShowtimes[]>
   >('/showtimes/public', { params: { cinemaId, date, movieId: movieId ?? undefined } });
   return axiosResponse.data.data;
}

export async function listAdminShowtimes(adminShowtimeSearchParams: AdminShowtimeSearchParams): Promise<Showtime[]> {
   const axiosResponse: AxiosResponse<ApiResponse<Showtime[]>> = await axiosInstance.get<ApiResponse<Showtime[]>>(
      '/admin/showtimes',
      { params: adminShowtimeSearchParams },
   );
   return axiosResponse.data.data;
}

export async function getSchedulableMovies(): Promise<MovieInfo[]> {
   const axiosResponse: AxiosResponse<ApiResponse<MovieInfo[]>> = await axiosInstance.get<ApiResponse<MovieInfo[]>>(
      '/admin/showtimes/movie-options',
   );
   return axiosResponse.data.data;
}

export async function createShowtime(showtimeRequest: ShowtimeRequest): Promise<Showtime> {
   const axiosResponse: AxiosResponse<ApiResponse<Showtime>> = await axiosInstance.post<ApiResponse<Showtime>>(
      '/admin/showtimes',
      showtimeRequest,
   );
   return axiosResponse.data.data;
}

export async function updateShowtime(showtimeId: number, showtimeRequest: ShowtimeRequest): Promise<Showtime> {
   const axiosResponse: AxiosResponse<ApiResponse<Showtime>> = await axiosInstance.put<ApiResponse<Showtime>>(
      `/admin/showtimes/${showtimeId}`,
      showtimeRequest,
   );
   return axiosResponse.data.data;
}

export async function cancelShowtime(showtimeId: number): Promise<Showtime> {
   const axiosResponse: AxiosResponse<ApiResponse<Showtime>> = await axiosInstance.post<ApiResponse<Showtime>>(
      `/admin/showtimes/${showtimeId}/cancel`,
   );
   return axiosResponse.data.data;
}

export async function createShowtimesBulk(
   showtimeBulkCreateRequest: ShowtimeBulkCreateRequest,
): Promise<BulkShowtimeResult> {
   const axiosResponse: AxiosResponse<ApiResponse<BulkShowtimeResult>> = await axiosInstance.post<
      ApiResponse<BulkShowtimeResult>
   >('/admin/showtimes/bulk', showtimeBulkCreateRequest);
   return axiosResponse.data.data;
}

export async function duplicateShowtime(
   showtimeDuplicateRequest: ShowtimeDuplicateRequest,
): Promise<BulkShowtimeResult> {
   const axiosResponse: AxiosResponse<ApiResponse<BulkShowtimeResult>> = await axiosInstance.post<
      ApiResponse<BulkShowtimeResult>
   >('/admin/showtimes/duplicate', showtimeDuplicateRequest);
   return axiosResponse.data.data;
}

export async function copyShowtimeDay(showtimeDayCopyRequest: ShowtimeDayCopyRequest): Promise<BulkShowtimeResult> {
   const axiosResponse: AxiosResponse<ApiResponse<BulkShowtimeResult>> = await axiosInstance.post<
      ApiResponse<BulkShowtimeResult>
   >('/admin/showtimes/copy-day', showtimeDayCopyRequest);
   return axiosResponse.data.data;
}

export async function getMovieShowtimeDates(
   movieId: number,
   month: string,
   cinemaId: number | null,
): Promise<MovieShowtimeDates> {
   const axiosResponse: AxiosResponse<ApiResponse<MovieShowtimeDates>> = await axiosInstance.get<
      ApiResponse<MovieShowtimeDates>
   >(`/showtimes/public/movies/${movieId}/dates`, { params: { month, cinemaId: cinemaId ?? undefined } });
   return axiosResponse.data.data;
}

export async function getMovieShowtimesByDate(
   movieId: number,
   date: string,
   cinemaId: number | null,
): Promise<CinemaShowtimes[]> {
   const axiosResponse: AxiosResponse<ApiResponse<CinemaShowtimes[]>> = await axiosInstance.get<
      ApiResponse<CinemaShowtimes[]>
   >(`/showtimes/public/movies/${movieId}/showtimes`, { params: { date, cinemaId: cinemaId ?? undefined } });
   return axiosResponse.data.data;
}
