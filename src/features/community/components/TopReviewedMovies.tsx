import { ArrowUpRight, Clapperboard, Flame } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link } from 'react-router-dom';
import ScoreStars from '@/components/common/ScoreStars';
import { cn } from '@/lib/common/utils';
import { getMovieReviewsPath } from '@/lib/community/movieReviewPath';
import { formatAverageRating } from '@/lib/community/reviewLabels';
import type { ReviewedMovieResponse } from '@/types/community/movieReview';

interface TopReviewedMoviesProps {
   reviewedMovies: ReviewedMovieResponse[];
   isLoading: boolean;
   selectedMovieId: number | null;
   onSelectMovie: (movieId: number | null) => void;
}

const SKELETON_KEYS: string[] = ['skeleton-1', 'skeleton-2', 'skeleton-3'];

export default function TopReviewedMovies({
   reviewedMovies,
   isLoading,
   selectedMovieId,
   onSelectMovie,
}: TopReviewedMoviesProps): ReactElement {
   return (
      <section
         aria-labelledby="top-reviewed-heading"
         className="space-y-4 rounded-2xl border border-ink-200 bg-white p-5 shadow-card"
      >
         <h2 id="top-reviewed-heading" className="flex items-center gap-2 text-base font-extrabold text-ink-900">
            <Flame className="size-5 text-accent-500" aria-hidden="true" />
            Phim được bàn luận nhiều
         </h2>
         {isLoading && (
            <div className="space-y-3" aria-hidden="true">
               {SKELETON_KEYS.map((skeletonKey) => (
                  <div key={skeletonKey} className="h-16 animate-pulse rounded-xl bg-ink-100" />
               ))}
            </div>
         )}
         {!isLoading && reviewedMovies.length === 0 && (
            <p className="text-sm text-ink-600">Chưa có phim nào được đánh giá.</p>
         )}
         {reviewedMovies.length > 0 && (
            <ol className="space-y-2">
               {reviewedMovies.map((reviewedMovie, movieIndex) => {
                  const isSelected: boolean = reviewedMovie.movieId === selectedMovieId;
                  return (
                     <li key={reviewedMovie.movieId} className="flex items-center gap-2">
                        <button
                           type="button"
                           aria-pressed={isSelected}
                           onClick={() => onSelectMovie(isSelected ? null : reviewedMovie.movieId)}
                           title={isSelected ? 'Bỏ lọc phim này' : 'Chỉ xem đánh giá của phim này'}
                           className={cn(
                              'grid min-w-0 flex-1 grid-cols-[1.25rem_2.5rem_minmax(0,1fr)] items-center gap-3 rounded-xl p-2 text-start transition-colors focus-visible:outline-2 focus-visible:outline-brand-600',
                              isSelected ? 'bg-brand-50 ring-1 ring-brand-300' : 'hover:bg-ink-50',
                           )}
                        >
                           <span
                              className={cn(
                                 'text-center text-sm font-extrabold',
                                 movieIndex === 0 ? 'text-accent-600' : 'text-ink-400',
                              )}
                           >
                              {movieIndex + 1}
                           </span>
                           <span className="block aspect-[2/3] overflow-hidden rounded-md bg-ink-100">
                              {reviewedMovie.posterUrl ? (
                                 <img
                                    src={reviewedMovie.posterUrl}
                                    alt=""
                                    loading="lazy"
                                    className="size-full object-cover"
                                 />
                              ) : (
                                 <Clapperboard className="m-auto mt-3 size-4 text-ink-400" aria-hidden="true" />
                              )}
                           </span>
                           <span className="min-w-0 space-y-1">
                              <span className="line-clamp-1 text-sm font-bold text-ink-900">{reviewedMovie.title}</span>
                              <span className="flex flex-wrap items-center gap-x-1.5 text-xs text-ink-600">
                                 <ScoreStars rating={reviewedMovie.averageRating} size="sm" />
                                 <strong className="text-ink-800">
                                    {formatAverageRating(reviewedMovie.averageRating)}
                                 </strong>
                                 <span className="rounded-full bg-ink-100 px-1.5 font-semibold">
                                    {reviewedMovie.reviewCount} đánh giá
                                 </span>
                              </span>
                           </span>
                        </button>
                        <Link
                           to={getMovieReviewsPath(reviewedMovie.slug)}
                           aria-label={`Mở trang phim ${reviewedMovie.title}`}
                           className="grid size-8 shrink-0 place-items-center rounded-full text-ink-500 transition-colors hover:bg-brand-50 hover:text-brand-700"
                        >
                           <ArrowUpRight className="size-4" aria-hidden="true" />
                        </Link>
                     </li>
                  );
               })}
            </ol>
         )}
      </section>
   );
}
