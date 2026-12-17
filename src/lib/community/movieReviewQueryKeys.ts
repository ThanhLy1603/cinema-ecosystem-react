import type { ReviewSort } from '@/types/community/movieReview';

export const RECENT_MOVIE_REVIEWS_KEY: readonly ['recent-movie-reviews'] = ['recent-movie-reviews'];
export const TOP_REVIEWED_MOVIES_KEY: readonly ['top-reviewed-movies'] = ['top-reviewed-movies'];

export function recentMovieReviewsKey(
   viewerId: number | null,
   movieId: number | null,
   reviewSort: ReviewSort,
   page: number,
): readonly ['recent-movie-reviews', number | null, number | null, ReviewSort, number] {
   return [...RECENT_MOVIE_REVIEWS_KEY, viewerId, movieId, reviewSort, page];
}

export function topReviewedMoviesKey(limit: number): readonly ['top-reviewed-movies', number] {
   return [...TOP_REVIEWED_MOVIES_KEY, limit];
}

export function movieReviewPagesKey(movieId: number): readonly ['movie-reviews', number, 'list'] {
   return ['movie-reviews', movieId, 'list'];
}

export function movieReviewSummaryKey(movieId: number): readonly ['movie-reviews', number, 'summary'] {
   return ['movie-reviews', movieId, 'summary'];
}

export function movieReviewThreadsKey(
   movieId: number,
   reviewId: number,
): readonly ['movie-review-comments', number, number] {
   return ['movie-review-comments', movieId, reviewId];
}

export function movieReviewPageKey(
   movieId: number,
   viewerId: number | null,
   reviewSort: ReviewSort,
   rating: number | null,
   page: number,
): readonly ['movie-reviews', number, 'list', number | null, ReviewSort, number | null, number] {
   return [...movieReviewPagesKey(movieId), viewerId, reviewSort, rating, page];
}

export function ownMovieReviewKey(
   movieId: number,
   viewerId: number | null,
): readonly ['movie-reviews', number, 'mine', number | null] {
   return ['movie-reviews', movieId, 'mine', viewerId];
}
