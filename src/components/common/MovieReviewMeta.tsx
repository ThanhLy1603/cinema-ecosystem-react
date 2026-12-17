import { BadgeCheck } from 'lucide-react';
import type { ReactElement } from 'react';
import { getInitials } from '@/lib/auth/initials';
import { getRatingLabel, getRatingToneClassName } from '@/lib/community/reviewLabels';
import { cn } from '@/lib/common/utils';
import { formatDisplayDate, toVietnamDate } from '@/lib/common/vietnamTime';
import type { MovieReviewResponse } from '@/types/community/movieReview';
import ScoreStars from './ScoreStars';

interface MovieReviewMetaProps {
   movieReviewResponse: MovieReviewResponse;
}

export function MovieReviewMeta({ movieReviewResponse }: MovieReviewMetaProps): ReactElement {
   const { authorName, createdAt, rating, verifiedBuyer, ownReview } = movieReviewResponse;
   const displayName: string = authorName || 'Thành viên';

   return (
      <div className="flex items-start gap-3">
         <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-400 to-brand-700 text-sm font-bold text-white"
         >
            {getInitials(displayName)}
         </span>
         <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
               <p className="wrap-anywhere text-sm font-bold text-ink-900">{displayName}</p>
               {ownReview && (
                  <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[11px] font-bold text-brand-800">
                     Bạn
                  </span>
               )}
               {verifiedBuyer && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                     <BadgeCheck className="size-3.5 shrink-0" aria-hidden="true" />
                     Đã mua vé tại rạp
                  </span>
               )}
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-500">
               <ScoreStars rating={rating} size="sm" />
               {createdAt && <time dateTime={createdAt}>{formatDisplayDate(toVietnamDate(createdAt))}</time>}
            </div>
         </div>
         <span
            className={cn(
               'inline-flex shrink-0 flex-col items-center rounded-xl px-2.5 py-1 ring-1',
               getRatingToneClassName(rating),
            )}
            aria-label={`${rating} trên 10 điểm, ${getRatingLabel(rating)}`}
         >
            <span className="text-base font-extrabold leading-tight">
               {rating}
               <span className="text-[11px] font-semibold opacity-70">/10</span>
            </span>
            <span className="text-[11px] font-semibold leading-tight">{getRatingLabel(rating)}</span>
         </span>
      </div>
   );
}
