import { BadgeCheck, Star } from 'lucide-react';
import type { ReactElement } from 'react';
import ScoreStars from '@/components/common/ScoreStars';
import { cn } from '@/lib/common/utils';
import { formatAverageRating, getRatingLabel } from '@/lib/community/reviewLabels';
import type { MovieReviewSummaryResponse } from '@/types/community/movieReview';

interface MovieReviewSummaryPanelProps {
   movieReviewSummaryResponse: MovieReviewSummaryResponse | undefined;
   isLoading: boolean;
   selectedRating: number | null;
   onSelectRating: (rating: number | null) => void;
}

const SKELETON_ROWS: number[] = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1];

export default function MovieReviewSummaryPanel({
   movieReviewSummaryResponse,
   isLoading,
   selectedRating,
   onSelectRating,
}: MovieReviewSummaryPanelProps): ReactElement {
   if (isLoading || movieReviewSummaryResponse === undefined) {
      return (
         <div className="grid gap-6 rounded-2xl border border-ink-200 bg-white p-5 sm:grid-cols-[11rem_minmax(0,1fr)]">
            <div className="h-28 animate-pulse rounded-xl bg-ink-100" />
            <div className="space-y-2" aria-hidden="true">
               {SKELETON_ROWS.map((rating) => (
                  <div key={rating} className="h-2.5 animate-pulse rounded-full bg-ink-100" />
               ))}
            </div>
         </div>
      );
   }

   const { averageRating, reviewCount, verifiedCount, ratingCounts } = movieReviewSummaryResponse;
   const maxCount: number = Math.max(1, ...ratingCounts.map((ratingCountResponse) => ratingCountResponse.count));
   const hasReviews: boolean = reviewCount > 0;

   return (
      <div className="grid gap-6 rounded-2xl border border-ink-200 bg-white p-5 shadow-card sm:grid-cols-[11rem_minmax(0,1fr)]">
         <div className="flex flex-col items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-amber-50 to-white p-4 text-center ring-1 ring-amber-100">
            {hasReviews ? (
               <>
                  <p className="leading-none">
                     <span className="text-5xl font-extrabold text-ink-900">{formatAverageRating(averageRating)}</span>
                     <span className="text-base font-semibold text-ink-500">/10</span>
                  </p>
                  <ScoreStars rating={averageRating} size="lg" />
                  <p className="text-sm font-semibold text-amber-800">{getRatingLabel(averageRating)}</p>
                  <p className="text-xs text-ink-600">{reviewCount.toLocaleString('vi-VN')} lượt đánh giá</p>
                  {verifiedCount > 0 && (
                     <p className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <BadgeCheck className="size-3.5" aria-hidden="true" />
                        {verifiedCount.toLocaleString('vi-VN')} người đã mua vé
                     </p>
                  )}
               </>
            ) : (
               <>
                  <Star className="size-10 text-amber-300" fill="currentColor" aria-hidden="true" />
                  <p className="text-sm font-bold text-ink-900">Chưa có đánh giá</p>
                  <p className="text-xs text-ink-600">Hãy là người đầu tiên chấm điểm phim này.</p>
               </>
            )}
         </div>
         <div className="space-y-1.5">
            <p className="text-xs font-semibold text-ink-500">Bấm vào một mức điểm để lọc nhận xét</p>
            <ul className="space-y-1">
               {ratingCounts.map((ratingCountResponse) => {
                  const { rating, count } = ratingCountResponse;
                  const isSelected: boolean = selectedRating === rating;
                  const percent: number = (count / maxCount) * 100;
                  return (
                     <li key={rating}>
                        <button
                           type="button"
                           aria-pressed={isSelected}
                           disabled={count === 0 && !isSelected}
                           onClick={() => onSelectRating(isSelected ? null : rating)}
                           aria-label={`${rating} điểm: ${count} lượt đánh giá`}
                           className={cn(
                              'grid w-full grid-cols-[2.75rem_minmax(0,1fr)_2rem] items-center gap-2 rounded-lg px-2 py-0.5 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-brand-600',
                              isSelected ? 'bg-amber-50 ring-1 ring-amber-300' : 'enabled:hover:bg-ink-50',
                              count === 0 && !isSelected && 'cursor-default opacity-50',
                           )}
                        >
                           <span className="inline-flex items-center gap-1 font-semibold text-ink-700">
                              {rating}
                              <Star className="size-3 text-amber-400" fill="currentColor" aria-hidden="true" />
                           </span>
                           <span className="h-2 overflow-hidden rounded-full bg-ink-100">
                              <span
                                 className="block h-full rounded-full bg-gradient-to-r from-amber-300 to-amber-500 transition-[width] duration-500"
                                 style={{ width: `${percent}%` }}
                              />
                           </span>
                           <span className="text-end font-semibold text-ink-600">{count}</span>
                        </button>
                     </li>
                  );
               })}
            </ul>
         </div>
      </div>
   );
}
