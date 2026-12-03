import { getMovieDetailPath } from '@/lib/movie/moviePath';

export const MOVIE_REVIEWS_SECTION_ID: string = 'reviews';

export function getMovieReviewsPath(movieSlug: string): string {
   return `${getMovieDetailPath(movieSlug)}#${MOVIE_REVIEWS_SECTION_ID}`;
}
