import type { QueryClient, QueryKey } from '@tanstack/react-query';
import { PUBLIC_MOVIE_RATINGS_KEY } from '@/lib/movie/movieQueryKeys';
import type { PageResponse } from '@/types/common/api';
import type {
   MovieReviewResponse,
   RecentMovieReviewResponse,
   ReviewReactionResponse,
} from '@/types/community/movieReview';
import {
   movieReviewPagesKey,
   movieReviewSummaryKey,
   RECENT_MOVIE_REVIEWS_KEY,
   TOP_REVIEWED_MOVIES_KEY,
} from './movieReviewQueryKeys';

const MOVIE_REVIEWS_ROOT_KEY: readonly ['movie-reviews'] = ['movie-reviews'];

function isMovieReviewListKey(queryKey: QueryKey): boolean {
   return queryKey[0] === MOVIE_REVIEWS_ROOT_KEY[0] && queryKey[2] === 'list';
}

function replaceReview(
   movieReviewResponse: MovieReviewResponse,
   reviewId: number,
   changeReview: (movieReviewResponse: MovieReviewResponse) => MovieReviewResponse,
): MovieReviewResponse {
   return movieReviewResponse.id === reviewId ? changeReview(movieReviewResponse) : movieReviewResponse;
}

export function updateCachedReview(
   queryClient: QueryClient,
   reviewId: number,
   changeReview: (movieReviewResponse: MovieReviewResponse) => MovieReviewResponse,
): void {
   queryClient.setQueriesData<PageResponse<MovieReviewResponse>>(
      { queryKey: MOVIE_REVIEWS_ROOT_KEY, predicate: (query) => isMovieReviewListKey(query.queryKey) },
      (reviewsPage) =>
         reviewsPage && {
            ...reviewsPage,
            content: reviewsPage.content.map((movieReviewResponse) =>
               replaceReview(movieReviewResponse, reviewId, changeReview),
            ),
         },
   );
   queryClient.setQueriesData<PageResponse<RecentMovieReviewResponse>>(
      { queryKey: RECENT_MOVIE_REVIEWS_KEY },
      (reviewsPage) =>
         reviewsPage && {
            ...reviewsPage,
            content: reviewsPage.content.map((recentMovieReviewResponse) => ({
               ...recentMovieReviewResponse,
               review: replaceReview(recentMovieReviewResponse.review, reviewId, changeReview),
            })),
         },
   );
}

export function applyReviewReaction(
   queryClient: QueryClient,
   reviewId: number,
   reviewReactionResponse: ReviewReactionResponse,
): void {
   updateCachedReview(queryClient, reviewId, (movieReviewResponse) => ({
      ...movieReviewResponse,
      reactions: reviewReactionResponse,
   }));
}

export async function refreshMovieReviewQueries(queryClient: QueryClient, movieId: number): Promise<void> {
   await Promise.all([
      queryClient.invalidateQueries({ queryKey: movieReviewPagesKey(movieId) }),
      queryClient.invalidateQueries({ queryKey: movieReviewSummaryKey(movieId) }),
      queryClient.invalidateQueries({ queryKey: RECENT_MOVIE_REVIEWS_KEY }),
      queryClient.invalidateQueries({ queryKey: TOP_REVIEWED_MOVIES_KEY }),
      queryClient.invalidateQueries({ queryKey: PUBLIC_MOVIE_RATINGS_KEY }),
   ]);
}
