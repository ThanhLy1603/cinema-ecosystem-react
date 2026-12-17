import { useQuery, useQueryClient, type QueryClient, type UseQueryResult } from '@tanstack/react-query';
import { CircleCheck, LogIn, MessageCircle, PencilLine, Star } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { useLocation, type Location } from 'react-router-dom';
import { getOwnMovieReview } from '@/api/community/movieReviewApi';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import LinkButton from '@/components/ui/LinkButton';
import { getErrorMessage } from '@/lib/common/apiError';
import { refreshMovieReviewQueries } from '@/lib/community/movieReviewCache';
import { getReviewDiscussionAnchorId } from '@/lib/community/movieReviewPath';
import { ownMovieReviewKey } from '@/lib/community/movieReviewQueryKeys';
import { useAuthStore } from '@/stores/useAuthStore';
import type { MovieReviewResponse } from '@/types/community/movieReview';
import MovieReviewDiscussion from './MovieReviewDiscussion';
import MovieReviewForm from './MovieReviewForm';
import { MovieReviewMeta } from './MovieReviewMeta';

interface MovieReviewComposerProps {
   movieId: number;
   loginHash?: string;
   onSaved?: (isNew: boolean) => void;
}

interface ComposerNotice {
   viewerId: number | null;
   message: string;
}

const GUEST_PREVIEW_STARS: number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export default function MovieReviewComposer({ movieId, loginHash, onSaved }: MovieReviewComposerProps): ReactElement {
   const viewerId: number | null = useAuthStore((authState) => authState.user?.id ?? null);
   const isAuthLoading: boolean = useAuthStore((authState) => authState.isLoading);
   const location: Location = useLocation();
   const queryClient: QueryClient = useQueryClient();
   const [editingViewerId, setEditingViewerId] = useState<number | null>(null);
   const [isDiscussionOpen, setIsDiscussionOpen] = useState<boolean>(false);
   const [notice, setNotice] = useState<ComposerNotice | null>(null);
   const isEditing: boolean = viewerId !== null && editingViewerId === viewerId;
   const ownReviewKey = ownMovieReviewKey(movieId, viewerId);
   const ownReviewQuery: UseQueryResult<MovieReviewResponse | null> = useQuery({
      queryKey: ownReviewKey,
      queryFn: ({ signal }) => getOwnMovieReview(movieId, signal),
      enabled: viewerId !== null && !isAuthLoading,
   });
   const ownReview: MovieReviewResponse | null | undefined = ownReviewQuery.data;

   async function handleSaved(movieReviewResponse: MovieReviewResponse, isNew: boolean): Promise<void> {
      await queryClient.cancelQueries({ queryKey: ownReviewKey });
      queryClient.setQueryData(ownReviewKey, movieReviewResponse);
      setEditingViewerId(null);
      setNotice({ viewerId, message: isNew ? 'Cảm ơn bạn, đánh giá đã được đăng.' : 'Đã cập nhật đánh giá.' });
      await refreshMovieReviewQueries(queryClient, movieId);
      onSaved?.(isNew);
   }

   function loadExistingReview(): void {
      setNotice({ viewerId, message: 'Bạn đã đánh giá phim này. Bạn có thể sửa đánh giá đã gửi.' });
      void queryClient.invalidateQueries({ queryKey: ownReviewKey });
      void refreshMovieReviewQueries(queryClient, movieId);
   }

   if (isAuthLoading) {
      return (
         <p role="status" className="text-sm text-ink-600">
            Đang kiểm tra phiên đăng nhập…
         </p>
      );
   }

   if (viewerId === null) {
      return (
         <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2">
               <p className="font-bold text-ink-900">Bạn đã xem phim này?</p>
               <div className="flex items-center gap-0.5" aria-hidden="true">
                  {GUEST_PREVIEW_STARS.map((starNumber) => (
                     <Star key={starNumber} className="size-5 text-ink-200" fill="currentColor" />
                  ))}
               </div>
               <p className="text-sm text-ink-600">Đăng nhập để chấm điểm, viết nhận xét và trả lời người khác.</p>
            </div>
            <LinkButton
               to="/login"
               state={{
                  from: { pathname: location.pathname, search: location.search, hash: loginHash ?? location.hash },
               }}
               icon={<LogIn className="size-4" aria-hidden="true" />}
               className="shrink-0"
            >
               Đăng nhập để đánh giá
            </LinkButton>
         </div>
      );
   }

   return (
      <div className="space-y-4">
         {ownReviewQuery.isPending && (
            <p role="status" className="text-sm text-ink-600">
               Đang tải đánh giá của bạn…
            </p>
         )}
         {ownReviewQuery.isError && (
            <div className="space-y-2">
               <Alert variant="error">{getErrorMessage(ownReviewQuery.error)}</Alert>
               <Button variant="secondary" size="sm" onClick={() => void ownReviewQuery.refetch()}>
                  Tải lại
               </Button>
            </div>
         )}
         {ownReview !== undefined && ownReview !== null && !isEditing && (
            <div className="space-y-3">
               <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-800">
                     <CircleCheck className="size-4" aria-hidden="true" />
                     Bạn đã đánh giá phim này
                  </p>
                  <div className="flex flex-wrap gap-2">
                     <Button
                        variant="secondary"
                        size="sm"
                        aria-expanded={isDiscussionOpen}
                        icon={<MessageCircle className="size-4" aria-hidden="true" />}
                        onClick={() => setIsDiscussionOpen(!isDiscussionOpen)}
                     >
                        {isDiscussionOpen ? 'Ẩn phản hồi' : 'Phản hồi'}
                        <span className="rounded-full bg-ink-100 px-1.5 text-xs font-bold text-ink-700">
                           {ownReview.commentCount}
                        </span>
                     </Button>
                     <Button
                        variant="secondary"
                        size="sm"
                        icon={<PencilLine className="size-4" aria-hidden="true" />}
                        onClick={() => setEditingViewerId(viewerId)}
                     >
                        Sửa đánh giá
                     </Button>
                  </div>
               </div>
               <MovieReviewMeta movieReviewResponse={ownReview} />
               {ownReview.content && (
                  <p className="wrap-anywhere whitespace-pre-line text-sm leading-relaxed text-ink-800">
                     {ownReview.content}
                  </p>
               )}
               {isDiscussionOpen && (
                  <MovieReviewDiscussion
                     key={`${viewerId}:${ownReview.id}`}
                     movieReviewResponse={ownReview}
                     anchorId={getReviewDiscussionAnchorId(ownReview.id, true)}
                  />
               )}
            </div>
         )}
         {ownReview !== undefined && (ownReview === null || isEditing) && (
            <MovieReviewForm
               key={`${viewerId}:${ownReview?.id ?? 'new'}`}
               movieId={movieId}
               ownReview={ownReview}
               onSaved={handleSaved}
               onConflict={loadExistingReview}
               onCancel={ownReview ? () => setEditingViewerId(null) : undefined}
            />
         )}
         {notice && notice.viewerId === viewerId && (
            <p role="status" className="text-sm font-semibold text-emerald-700">
               {notice.message}
            </p>
         )}
      </div>
   );
}
