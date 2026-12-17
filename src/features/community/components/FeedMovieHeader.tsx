import { ArrowUpRight, Clapperboard } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { getMovieReviewsPath } from '@/lib/community/movieReviewPath';
import type { RecentMovieReviewResponse } from '@/types/community/movieReview';

interface FeedMovieHeaderProps {
   recentMovieReviewResponse: RecentMovieReviewResponse;
   onFilterMovie: (movieId: number) => void;
}

export default function FeedMovieHeader({
   recentMovieReviewResponse,
   onFilterMovie,
}: FeedMovieHeaderProps): ReactElement {
   const { review, movieTitle, movieSlug, moviePosterUrl } = recentMovieReviewResponse;

   return (
      <div className="flex items-center gap-3 rounded-xl bg-ink-50 p-2 pe-3">
         <span className="block aspect-[2/3] w-10 shrink-0 overflow-hidden rounded-md bg-ink-100">
            {moviePosterUrl ? (
               <img src={moviePosterUrl} alt="" loading="lazy" className="size-full object-cover" />
            ) : (
               <Clapperboard className="m-auto mt-4 size-4 text-ink-400" aria-hidden="true" />
            )}
         </span>
         <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">Đánh giá phim</p>
            <Link
               to={getMovieReviewsPath(movieSlug)}
               className="line-clamp-1 font-extrabold text-ink-900 hover:text-brand-700 hover:underline"
            >
               {movieTitle}
            </Link>
         </div>
         <button
            type="button"
            onClick={() => onFilterMovie(review.movieId)}
            className="hidden shrink-0 rounded-full px-3 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-100 sm:inline-flex"
         >
            Cùng phim
         </button>
         <Link
            to={getMovieReviewsPath(movieSlug)}
            aria-label={`Mở trang phim ${movieTitle}`}
            className="grid size-8 shrink-0 place-items-center rounded-full text-ink-500 hover:bg-white hover:text-brand-700"
         >
            <ArrowUpRight className="size-4" aria-hidden="true" />
         </Link>
      </div>
   );
}
