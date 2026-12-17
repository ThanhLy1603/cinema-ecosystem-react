import { Star } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { getRatingLabel, MAX_REVIEW_RATING, MIN_REVIEW_RATING } from '@/lib/community/reviewLabels';
import { cn } from '@/lib/common/utils';

interface RatingStarsInputProps {
   name: string;
   value: number;
   onChange: (rating: number) => void;
   disabled?: boolean;
   describedById?: string;
   legend?: string;
}

const RATINGS: number[] = Array.from(
   { length: MAX_REVIEW_RATING - MIN_REVIEW_RATING + 1 },
   (_, ratingIndex) => MIN_REVIEW_RATING + ratingIndex,
);

export function RatingStarsInput({
   name,
   value,
   onChange,
   disabled = false,
   describedById,
   legend = 'Bạn chấm phim này mấy điểm?',
}: RatingStarsInputProps): ReactElement {
   const [hoverRating, setHoverRating] = useState<number>(0);
   const previewRating: number = hoverRating > 0 ? hoverRating : value;

   return (
      <fieldset disabled={disabled} aria-describedby={describedById} className="space-y-2">
         <legend className="text-sm font-semibold text-ink-800">{legend}</legend>
         <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <div className="flex items-center" onMouseLeave={() => setHoverRating(0)}>
               {RATINGS.map((rating) => (
                  <label
                     key={rating}
                     onMouseEnter={() => setHoverRating(rating)}
                     className={cn('group cursor-pointer p-0.5', disabled && 'cursor-default')}
                  >
                     <input
                        type="radio"
                        name={name}
                        value={rating}
                        checked={value === rating}
                        onChange={() => onChange(rating)}
                        aria-label={`${rating} điểm, ${getRatingLabel(rating)}`}
                        className="peer sr-only"
                     />
                     <Star
                        aria-hidden="true"
                        fill="currentColor"
                        className={cn(
                           'size-6 rounded-sm transition-all duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500 sm:size-7',
                           rating <= previewRating ? 'text-amber-400' : 'text-ink-200',
                           !disabled && 'group-hover:scale-110',
                        )}
                     />
                  </label>
               ))}
            </div>
            <p className="min-w-28 text-sm" aria-live="polite">
               {previewRating > 0 ? (
                  <>
                     <span className="text-lg font-extrabold text-ink-900">{previewRating}</span>
                     <span className="text-ink-500">/10</span>
                     <span className="ms-2 font-semibold text-amber-700">{getRatingLabel(previewRating)}</span>
                  </>
               ) : (
                  <span className="text-ink-500">Chạm vào sao để chấm điểm</span>
               )}
            </p>
         </div>
      </fieldset>
   );
}

export default RatingStarsInput;
