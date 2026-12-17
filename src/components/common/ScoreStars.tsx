import { Star } from 'lucide-react';
import type { ReactElement } from 'react';
import { MAX_REVIEW_RATING } from '@/lib/community/reviewLabels';
import { cn } from '@/lib/common/utils';

type ScoreStarsSize = 'sm' | 'md' | 'lg';

interface ScoreStarsProps {
   rating: number;
   size?: ScoreStarsSize;
   className?: string;
}

const STAR_COUNT: number = 5;

const STAR_SIZE_CLASS_NAMES: Record<ScoreStarsSize, string> = {
   sm: 'size-3.5',
   md: 'size-4',
   lg: 'size-6',
};

function clampFraction(fraction: number): number {
   return Math.min(Math.max(fraction, 0), 1);
}

export function ScoreStars({ rating, size = 'md', className }: ScoreStarsProps): ReactElement {
   const starValue: number = (rating / MAX_REVIEW_RATING) * STAR_COUNT;
   const starSizeClassName: string = STAR_SIZE_CLASS_NAMES[size];

   return (
      <span className={cn('inline-flex items-center gap-0.5', className)} aria-hidden="true">
         {Array.from({ length: STAR_COUNT }, (_, starIndex) => (
            <span key={starIndex} className={cn('relative inline-block', starSizeClassName)}>
               <Star className={cn('absolute inset-0 text-ink-200', starSizeClassName)} fill="currentColor" />
               <span
                  className="absolute inset-y-0 left-0 overflow-hidden"
                  style={{ width: `${clampFraction(starValue - starIndex) * 100}%` }}
               >
                  <Star className={cn('text-amber-400', starSizeClassName)} fill="currentColor" />
               </span>
            </span>
         ))}
      </span>
   );
}

export default ScoreStars;
