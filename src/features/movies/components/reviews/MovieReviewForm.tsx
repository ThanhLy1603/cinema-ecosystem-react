import { useMutation } from '@tanstack/react-query';
import { useId, useState, type FormEvent, type ReactElement } from 'react';
import { saveMovieReview } from '@/api/community/movieReviewApi';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import TextAreaField from '@/components/ui/TextAreaField';
import { getErrorCode, getErrorMessage, getFieldErrors } from '@/lib/common/apiError';
import type { MovieReviewRequest, MovieReviewResponse } from '@/types/community/movieReview';

interface MovieReviewFormProps {
   movieId: number;
   ownReview: MovieReviewResponse | null;
   onSaved: (movieReviewResponse: MovieReviewResponse, isNew: boolean) => Promise<void>;
   onConflict: () => void;
   onCancel: () => void;
}

const MAX_CONTENT_LENGTH: number = 2000;
const RATINGS: number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export default function MovieReviewForm({
   movieId,
   ownReview,
   onSaved,
   onConflict,
   onCancel,
}: MovieReviewFormProps): ReactElement {
   const formId: string = useId();
   const [rating, setRating] = useState<number>(ownReview?.rating ?? 0);
   const [content, setContent] = useState<string>(ownReview?.content ?? '');
   const [wasSubmitted, setWasSubmitted] = useState<boolean>(false);
   const reviewMutation = useMutation({
      mutationFn: (movieReviewRequest: MovieReviewRequest) =>
         saveMovieReview(movieId, ownReview?.id, movieReviewRequest),
      onSuccess: (movieReviewResponse) => onSaved(movieReviewResponse, ownReview === null),
      onError(error): void {
         if (getErrorCode(error) === 'MOVIE_REVIEW_ALREADY_EXISTS') {
            onConflict();
         }
      },
   });

   const fieldErrors: Record<string, string> = getFieldErrors(reviewMutation.error);
   const ratingError: string | undefined =
      wasSubmitted && rating === 0 ? 'Vui lòng chọn điểm đánh giá.' : fieldErrors.rating;
   let contentError: string | undefined = fieldErrors.content;
   if (wasSubmitted && !content.trim()) {
      contentError = 'Vui lòng nhập nhận xét.';
   } else if (content.length > MAX_CONTENT_LENGTH) {
      contentError = 'Nhận xét tối đa 2.000 ký tự.';
   }

   function submitReview(formEvent: FormEvent<HTMLFormElement>): void {
      formEvent.preventDefault();
      setWasSubmitted(true);
      if (reviewMutation.isPending || rating === 0 || !content.trim() || content.length > MAX_CONTENT_LENGTH) {
         return;
      }
      reviewMutation.mutate({ rating, content: content.trim() });
   }

   return (
      <form onSubmit={submitReview} className="space-y-4">
         <fieldset
            disabled={reviewMutation.isPending}
            aria-describedby={ratingError ? `${formId}-rating-error` : undefined}
         >
            <legend className="mb-2 text-sm font-semibold text-ink-700">Điểm của bạn (1–10)</legend>
            <div className="grid max-w-lg grid-cols-5 gap-2 sm:grid-cols-10">
               {RATINGS.map((score) => (
                  <label key={score}>
                     <input
                        type="radio"
                        name={`${formId}-rating`}
                        value={score}
                        checked={rating === score}
                        onChange={() => {
                           setRating(score);
                           reviewMutation.reset();
                        }}
                        className="peer sr-only"
                     />
                     <span className="grid min-h-10 cursor-pointer place-items-center rounded-lg border border-ink-200 bg-white text-sm font-bold text-ink-700 transition-colors hover:border-brand-500 peer-checked:border-brand-700 peer-checked:bg-brand-700 peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500 peer-focus-visible:ring-offset-2 peer-disabled:cursor-default">
                        {score}
                     </span>
                  </label>
               ))}
            </div>
            {ratingError && (
               <p id={`${formId}-rating-error`} role="alert" className="mt-2 text-sm text-danger-700">
                  {ratingError}
               </p>
            )}
         </fieldset>
         <TextAreaField
            id={`${formId}-content`}
            label="Nhận xét của bạn"
            value={content}
            onChange={(nextContent): void => {
               setContent(nextContent);
               reviewMutation.reset();
            }}
            rows={3}
            maxLength={MAX_CONTENT_LENGTH}
            hint={`${content.length.toLocaleString('vi-VN')}/${MAX_CONTENT_LENGTH.toLocaleString('vi-VN')} ký tự`}
            disabled={reviewMutation.isPending}
            error={contentError}
         />
         {reviewMutation.isError && Object.keys(fieldErrors).length === 0 && (
            <Alert variant="error">{getErrorMessage(reviewMutation.error)}</Alert>
         )}
         <div className="flex flex-wrap gap-2">
            <Button type="submit" isLoading={reviewMutation.isPending}>
               {ownReview === null ? 'Gửi đánh giá' : 'Lưu thay đổi'}
            </Button>
            {ownReview && (
               <Button variant="secondary" disabled={reviewMutation.isPending} onClick={onCancel}>
                  Hủy
               </Button>
            )}
         </div>
      </form>
   );
}
