import { useMutation } from '@tanstack/react-query';
import { Plus, Send } from 'lucide-react';
import { useId, useState, type FormEvent, type ReactElement } from 'react';
import { saveMovieReview } from '@/api/community/movieReviewApi';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import TextAreaField from '@/components/ui/TextAreaField';
import { getErrorCode, getErrorMessage, getFieldErrors } from '@/lib/common/apiError';
import { getRatingLabel, REVIEW_QUICK_PHRASES } from '@/lib/community/reviewLabels';
import type { MovieReviewRequest, MovieReviewResponse } from '@/types/community/movieReview';
import RatingStarsInput from './RatingStarsInput';

interface MovieReviewFormProps {
   movieId: number;
   ownReview: MovieReviewResponse | null;
   onSaved: (movieReviewResponse: MovieReviewResponse, isNew: boolean) => Promise<void>;
   onConflict: () => void;
   onCancel?: () => void;
}

const MAX_CONTENT_LENGTH: number = 2000;

function buildPlaceholder(rating: number): string {
   if (rating === 0) {
      return 'Chia sẻ cảm nhận của bạn về phim...';
   }
   return `Vì sao bạn thấy phim ${getRatingLabel(rating).toLowerCase()}? Kể ngắn gọn điều bạn thích hoặc chưa thích...`;
}

function appendPhrase(content: string, phrase: string): string {
   const trimmedContent: string = content.trimEnd();
   if (trimmedContent === '') {
      return `${phrase}. `;
   }
   const separator: string = /[.!?]$/.test(trimmedContent) ? ' ' : '. ';
   return `${trimmedContent}${separator}${phrase}. `;
}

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
   const isExpanded: boolean = rating > 0 || ownReview !== null;

   const fieldErrors: Record<string, string> = getFieldErrors(reviewMutation.error);
   const ratingError: string | undefined =
      wasSubmitted && rating === 0 ? 'Vui lòng chọn điểm đánh giá.' : fieldErrors.rating;
   let contentError: string | undefined = fieldErrors.content;
   if (wasSubmitted && !content.trim()) {
      contentError = 'Vui lòng nhập nhận xét.';
   } else if (content.length > MAX_CONTENT_LENGTH) {
      contentError = 'Nhận xét tối đa 2.000 ký tự.';
   }

   function changeRating(nextRating: number): void {
      setRating(nextRating);
      reviewMutation.reset();
   }

   function changeContent(nextContent: string): void {
      setContent(nextContent);
      reviewMutation.reset();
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
         <RatingStarsInput
            name={`${formId}-rating`}
            value={rating}
            onChange={changeRating}
            disabled={reviewMutation.isPending}
            describedById={ratingError ? `${formId}-rating-error` : undefined}
         />
         {ratingError && (
            <p id={`${formId}-rating-error`} role="alert" className="text-sm text-danger-700">
               {ratingError}
            </p>
         )}
         {isExpanded && (
            <div className="animate-fade-in space-y-4">
               <TextAreaField
                  id={`${formId}-content`}
                  label="Nhận xét của bạn"
                  value={content}
                  onChange={changeContent}
                  rows={4}
                  maxLength={MAX_CONTENT_LENGTH}
                  placeholder={buildPlaceholder(rating)}
                  hint={`${content.length.toLocaleString('vi-VN')}/${MAX_CONTENT_LENGTH.toLocaleString('vi-VN')} ký tự`}
                  disabled={reviewMutation.isPending}
                  error={contentError}
               />
               <div className="space-y-2">
                  <p className="text-xs font-semibold text-ink-600">Gợi ý nhanh</p>
                  <ul className="flex flex-wrap gap-2">
                     {REVIEW_QUICK_PHRASES.map((phrase) => (
                        <li key={phrase}>
                           <button
                              type="button"
                              disabled={reviewMutation.isPending}
                              onClick={() => changeContent(appendPhrase(content, phrase))}
                              className="inline-flex items-center gap-1 rounded-full border border-ink-200 bg-white px-3 py-1 text-xs font-semibold text-ink-700 transition-colors hover:border-brand-400 hover:bg-brand-50 hover:text-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:opacity-60"
                           >
                              <Plus className="size-3.5" aria-hidden="true" />
                              {phrase}
                           </button>
                        </li>
                     ))}
                  </ul>
               </div>
               {reviewMutation.isError && Object.keys(fieldErrors).length === 0 && (
                  <Alert variant="error">{getErrorMessage(reviewMutation.error)}</Alert>
               )}
               <div className="flex flex-wrap gap-2">
                  <Button
                     type="submit"
                     isLoading={reviewMutation.isPending}
                     icon={<Send className="size-4" aria-hidden="true" />}
                  >
                     {ownReview === null ? 'Gửi đánh giá' : 'Lưu thay đổi'}
                  </Button>
                  {onCancel && (
                     <Button variant="secondary" disabled={reviewMutation.isPending} onClick={onCancel}>
                        Hủy
                     </Button>
                  )}
               </div>
            </div>
         )}
      </form>
   );
}
