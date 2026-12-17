import type { Movie } from '@/types/movie/movie';

export interface ReviewMovieOption {
   movieId: number;
   title: string;
   slug: string;
   posterUrl: string | null;
}

export function toReviewMovieOption(movie: Movie): ReviewMovieOption {
   return { movieId: movie.id, title: movie.title, slug: movie.slug, posterUrl: movie.posterUrl };
}
