import { BadgeCheck, Star } from 'lucide-react';
import type { ReactElement } from 'react';
import { formatDisplayDate, toVietnamDate } from '@/lib/common/vietnamTime';
import type { MovieReviewResponse } from '@/types/community/movieReview';

interface MovieReviewMetaProps {
   movieReviewResponse: MovieReviewResponse;
}

export function MovieReviewMeta({ movieReviewResponse }: MovieReviewMetaProps): ReactElement {
   const { authorName, createdAt, rating, verifiedBuyer } = movieReviewResponse;

   return (
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
         <div className="min-w-0 space-y-1">
            <p className="wrap-anywhere text-sm font-bold text-ink-900">{authorName || 'Thành viên'}</p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-600">
               {createdAt && <time dateTime={createdAt}>{formatDisplayDate(toVietnamDate(createdAt))}</time>}
               {verifiedBuyer && (
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                     <BadgeCheck className="size-4 shrink-0" aria-hidden="true" />
                     Đã mua vé tại rạp
                  </span>
               )}
            </div>
         </div>
         <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1 text-sm font-bold text-amber-900">
            <Star className="size-4 fill-amber-400 text-amber-500" aria-hidden="true" />
            {rating}
            <span className="text-xs font-semibold text-amber-800">/10</span>
         </span>
      </div>
   );
}
