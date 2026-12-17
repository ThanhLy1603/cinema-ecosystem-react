import type { AxiosResponse } from 'axios';
import axiosInstance from '@/api/axiosClient';
import type { ApiResponse, PageResponse } from '@/types/common/api';
import type { DiscussionCommentRequest, DiscussionCommentThread } from '@/types/community/discussionComment';
import type {
   MovieReviewRequest,
   MovieReviewResponse,
   MovieReviewSummaryResponse,
   RecentMovieReviewResponse,
   ReviewReactionRequest,
   ReviewReactionResponse,
   ReviewReactionType,
   ReviewedMovieResponse,
   ReviewSort,
} from '@/types/community/movieReview';

function movieReviewsPath(movieId: number): string {
   return `/movies/${movieId}/reviews`;
}

function movieReviewCommentsPath(movieId: number, reviewId: number): string {
   return `${movieReviewsPath(movieId)}/${reviewId}/comments`;
}

export async function getMovieReviewThreads(
   movieId: number,
   reviewId: number,
   page: number,
   size: number,
   signal: AbortSignal,
): Promise<PageResponse<DiscussionCommentThread>> {
   const axiosResponse: AxiosResponse<ApiResponse<PageResponse<DiscussionCommentThread>>> = await axiosInstance.get(
      movieReviewCommentsPath(movieId, reviewId),
      { params: { page, size }, signal },
   );
   return axiosResponse.data.data;
}

export async function addMovieReviewComment(
   movieId: number,
   reviewId: number,
   discussionCommentRequest: DiscussionCommentRequest,
): Promise<void> {
   await axiosInstance.post<ApiResponse<number>>(movieReviewCommentsPath(movieId, reviewId), discussionCommentRequest);
}

export async function getRecentMovieReviews(
   movieId: number | null,
   reviewSort: ReviewSort,
   page: number,
   size: number,
   signal: AbortSignal,
): Promise<PageResponse<RecentMovieReviewResponse>> {
   const axiosResponse: AxiosResponse<ApiResponse<PageResponse<RecentMovieReviewResponse>>> = await axiosInstance.get(
      '/movies/public/reviews',
      { params: { movieId: movieId ?? undefined, sort: reviewSort, page, size }, signal },
   );
   return axiosResponse.data.data;
}

export async function getTopReviewedMovies(limit: number, signal: AbortSignal): Promise<ReviewedMovieResponse[]> {
   const axiosResponse: AxiosResponse<ApiResponse<ReviewedMovieResponse[]>> = await axiosInstance.get(
      '/movies/public/reviews/top-movies',
      { params: { limit }, signal },
   );
   return axiosResponse.data.data;
}

export async function getMovieReviews(
   movieId: number,
   reviewSort: ReviewSort,
   rating: number | null,
   page: number,
   size: number,
   signal: AbortSignal,
): Promise<PageResponse<MovieReviewResponse>> {
   const axiosResponse: AxiosResponse<ApiResponse<PageResponse<MovieReviewResponse>>> = await axiosInstance.get(
      movieReviewsPath(movieId),
      { params: { sort: reviewSort, rating: rating ?? undefined, page, size }, signal },
   );
   return axiosResponse.data.data;
}

export async function getMovieReviewSummary(movieId: number, signal: AbortSignal): Promise<MovieReviewSummaryResponse> {
   const axiosResponse: AxiosResponse<ApiResponse<MovieReviewSummaryResponse>> = await axiosInstance.get(
      `${movieReviewsPath(movieId)}/summary`,
      { signal },
   );
   return axiosResponse.data.data;
}

export async function getOwnMovieReview(movieId: number, signal: AbortSignal): Promise<MovieReviewResponse | null> {
   const axiosResponse: AxiosResponse<ApiResponse<MovieReviewResponse | null>> = await axiosInstance.get(
      `${movieReviewsPath(movieId)}/me`,
      { signal },
   );
   return axiosResponse.data.data ?? null;
}

export async function saveMovieReview(
   movieId: number,
   reviewId: number | undefined,
   movieReviewRequest: MovieReviewRequest,
): Promise<MovieReviewResponse> {
   const reviewsPath: string = movieReviewsPath(movieId);
   const axiosResponse: AxiosResponse<ApiResponse<MovieReviewResponse>> =
      reviewId === undefined
         ? await axiosInstance.post(reviewsPath, movieReviewRequest)
         : await axiosInstance.put(`${reviewsPath}/${reviewId}`, movieReviewRequest);
   return axiosResponse.data.data;
}

export async function saveReviewReaction(
   movieId: number,
   reviewId: number,
   reactionType: ReviewReactionType | null,
): Promise<ReviewReactionResponse> {
   const reactionPath: string = `${movieReviewsPath(movieId)}/${reviewId}/reaction`;
   const reviewReactionRequest: ReviewReactionRequest | null = reactionType === null ? null : { reactionType };
   const axiosResponse: AxiosResponse<ApiResponse<ReviewReactionResponse>> =
      reviewReactionRequest === null
         ? await axiosInstance.delete(reactionPath)
         : await axiosInstance.put(reactionPath, reviewReactionRequest);
   return axiosResponse.data.data;
}
