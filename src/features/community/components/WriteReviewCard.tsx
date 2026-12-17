import { PenLine, Sparkles } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import Button from '@/components/ui/Button';
import SelectField, { type SelectOption } from '@/components/ui/SelectField';
import { validateRequiredSelection } from '@/lib/common/formValidation';
import type { ReviewMovieOption } from '../utils/reviewMovieOption';

interface WriteReviewCardProps {
   reviewMovieOptions: ReviewMovieOption[];
   isLoading: boolean;
   onWrite: (reviewMovieOption: ReviewMovieOption) => void;
}

export default function WriteReviewCard({
   reviewMovieOptions,
   isLoading,
   onWrite,
}: WriteReviewCardProps): ReactElement {
   const [selectedMovieId, setSelectedMovieId] = useState<string>('');
   const [selectionError, setSelectionError] = useState<string | undefined>(undefined);
   const selectOptions: SelectOption[] = reviewMovieOptions.map((reviewMovieOption) => ({
      value: String(reviewMovieOption.movieId),
      label: reviewMovieOption.title,
   }));

   function changeMovie(nextMovieId: string): void {
      setSelectedMovieId(nextMovieId);
      setSelectionError(undefined);
   }

   function startWriting(): void {
      const errorMessage: string | undefined = validateRequiredSelection(selectedMovieId, 'Vui lòng chọn phim.');
      setSelectionError(errorMessage);
      const reviewMovieOption: ReviewMovieOption | undefined = reviewMovieOptions.find(
         (candidateReviewMovieOption) => String(candidateReviewMovieOption.movieId) === selectedMovieId,
      );
      if (errorMessage === undefined && reviewMovieOption) {
         onWrite(reviewMovieOption);
      }
   }

   return (
      <section
         aria-labelledby="write-review-heading"
         className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 p-5 text-white shadow-soft"
      >
         <Sparkles className="absolute -right-3 -top-3 size-20 text-white/10" aria-hidden="true" />
         <div className="relative space-y-4">
            <div className="space-y-1">
               <h2 id="write-review-heading" className="text-lg font-extrabold">
                  Vừa xem xong một bộ phim?
               </h2>
               <p className="text-sm text-brand-50">Chấm điểm và chia sẻ cảm nhận chỉ trong một phút.</p>
            </div>
            <div className="rounded-xl bg-white p-3 text-ink-900">
               <SelectField
                  id="community-review-movie"
                  label="Chọn phim"
                  value={selectedMovieId}
                  onChange={changeMovie}
                  options={selectOptions}
                  placeholder={isLoading ? 'Đang tải danh sách phim...' : 'Tìm tên phim...'}
                  disabled={isLoading}
                  error={selectionError}
               />
            </div>
            <Button
               variant="light"
               fullWidth
               icon={<PenLine className="size-4" aria-hidden="true" />}
               onClick={startWriting}
            >
               Viết đánh giá
            </Button>
         </div>
      </section>
   );
}
