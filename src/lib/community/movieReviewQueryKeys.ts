export const RECENT_MOVIE_REVIEWS_KEY: readonly ['recent-movie-reviews'] = ['recent-movie-reviews'];

export function recentMovieReviewsKey(page: number): readonly ['recent-movie-reviews', number] {
   return [...RECENT_MOVIE_REVIEWS_KEY, page];
}

export function movieReviewPagesKey(movieId: number): readonly ['movie-reviews', number, 'list'] {
   return ['movie-reviews', movieId, 'list'];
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
   page: number,
): readonly ['movie-reviews', number, 'list', number | null, number] {
   return [...movieReviewPagesKey(movieId), viewerId, page];
}

export function ownMovieReviewKey(
   movieId: number,
   viewerId: number | null,
): readonly ['movie-reviews', number, 'mine', number | null] {
   return ['movie-reviews', movieId, 'mine', viewerId];
}
