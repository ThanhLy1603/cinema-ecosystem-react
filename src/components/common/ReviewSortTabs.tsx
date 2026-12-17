import type { ReactElement } from 'react';
import { cn } from '@/lib/common/utils';
import { REVIEW_SORT_LABELS, REVIEW_SORTS } from '@/lib/community/reviewLabels';
import type { ReviewSort } from '@/types/community/movieReview';

interface ReviewSortTabsProps {
   value: ReviewSort;
   onChange: (reviewSort: ReviewSort) => void;
}

export default function ReviewSortTabs({ value, onChange }: ReviewSortTabsProps): ReactElement {
   return (
      <div
         role="group"
         aria-label="Sắp xếp đánh giá"
         className="flex w-full gap-1 rounded-full bg-ink-100 p-1 sm:inline-flex sm:w-auto"
      >
         {REVIEW_SORTS.map((reviewSort) => (
            <button
               key={reviewSort}
               type="button"
               aria-pressed={reviewSort === value}
               onClick={() => onChange(reviewSort)}
               className={cn(
                  'flex-1 whitespace-nowrap rounded-full px-2 py-1.5 text-xs font-semibold sm:flex-none sm:px-3.5 sm:text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600',
                  reviewSort === value ? 'bg-white text-brand-800 shadow-sm' : 'text-ink-600 hover:text-ink-900',
               )}
            >
               {REVIEW_SORT_LABELS[reviewSort]}
            </button>
         ))}
      </div>
   );
}
