import { getMovieDetailPath } from '@/lib/movie/moviePath';

export const MOVIE_REVIEWS_SECTION_ID: string = 'reviews';

export function getMovieReviewsPath(movieSlug: string): string {
   return `${getMovieDetailPath(movieSlug)}#${MOVIE_REVIEWS_SECTION_ID}`;
}

export function getReviewDiscussionAnchorId(reviewId: number, isOwnSummary: boolean): string {
   return isOwnSummary ? `own-review-${reviewId}-discussion` : `review-${reviewId}-discussion`;
}
