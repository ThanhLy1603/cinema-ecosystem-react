import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { MessageCircle, ThumbsDown, ThumbsUp } from 'lucide-react';
import { useState, type ReactElement, type ReactNode } from 'react';
import { Link, useLocation, type Location } from 'react-router-dom';
import { saveReviewReaction } from '@/api/community/movieReviewApi';
import Alert from '@/components/ui/Alert';
import { getErrorMessage } from '@/lib/common/apiError';
import { cn } from '@/lib/common/utils';
import { applyReviewReaction } from '@/lib/community/movieReviewCache';
import { getReviewDiscussionAnchorId } from '@/lib/community/movieReviewPath';
import type { MovieReviewResponse, ReviewReactionType } from '@/types/community/movieReview';
import MovieReviewDiscussion from './MovieReviewDiscussion';
import { MovieReviewMeta } from './MovieReviewMeta';

interface MovieReviewCardProps {
   movieReviewResponse: MovieReviewResponse;
   viewerId: number | null;
   header?: ReactNode;
}

interface ReactionContentProps {
   icon: ReactNode;
   label: string;
   count: number;
}

const LONG_CONTENT_LENGTH: number = 320;
const ACTION_CLASS_NAME: string =
   'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-default';
const IDLE_ACTION_CLASS_NAME: string =
   'border-ink-200 bg-white text-ink-700 hover:border-brand-300 hover:text-brand-800';

function ReactionContent({ icon, label, count }: ReactionContentProps): ReactElement {
   return (
      <>
         {icon}
         <span>{label}</span>
         <span className="rounded-full bg-ink-100 px-1.5 text-xs font-bold text-ink-700">{count}</span>
      </>
   );
}

export default function MovieReviewCard({ movieReviewResponse, viewerId, header }: MovieReviewCardProps): ReactElement {
   const queryClient: QueryClient = useQueryClient();
   const location: Location = useLocation();
   const { content, id, movieId, ownReview, reactions, commentCount } = movieReviewResponse;
   const anchorId: string = getReviewDiscussionAnchorId(id, false);
   const [isDiscussionOpen, setIsDiscussionOpen] = useState<boolean>(() => location.hash === `#${anchorId}`);
   const [isContentExpanded, setIsContentExpanded] = useState<boolean>(false);
   const isGuest: boolean = viewerId === null;
   const isLongContent: boolean = (content?.length ?? 0) > LONG_CONTENT_LENGTH;
   const reactionMutation = useMutation({
      mutationFn: (reactionType: ReviewReactionType | null) => saveReviewReaction(movieId, id, reactionType),
      onSuccess: (reviewReactionResponse) => applyReviewReaction(queryClient, id, reviewReactionResponse),
   });

   function changeReaction(reactionType: ReviewReactionType): void {
      if (!reactionMutation.isPending) {
         reactionMutation.mutate(reactions.viewerReaction === reactionType ? null : reactionType);
      }
   }

   function renderReactionAction(reactionType: ReviewReactionType): ReactElement {
      const isLike: boolean = reactionType === 'LIKE';
      const isActive: boolean = reactions.viewerReaction === reactionType;
      const reactionContent: ReactElement = (
         <ReactionContent
            icon={
               isLike ? (
                  <ThumbsUp className={cn('size-4', isActive && 'fill-current')} aria-hidden="true" />
               ) : (
                  <ThumbsDown className={cn('size-4', isActive && 'fill-current')} aria-hidden="true" />
               )
            }
            label={isLike ? 'Hữu ích' : 'Không đồng ý'}
            count={isLike ? reactions.likeCount : reactions.dislikeCount}
         />
      );

      if (isGuest) {
         return (
            <Link
               to="/login"
               state={{ from: { pathname: location.pathname, search: location.search, hash: location.hash } }}
               title="Đăng nhập để bày tỏ cảm xúc"
               className={cn(ACTION_CLASS_NAME, IDLE_ACTION_CLASS_NAME)}
            >
               {reactionContent}
            </Link>
         );
      }

      return (
         <button
            type="button"
            aria-pressed={isActive}
            disabled={ownReview || reactionMutation.isPending}
            title={ownReview ? 'Bạn không thể bày tỏ cảm xúc với đánh giá của mình' : undefined}
            onClick={() => changeReaction(reactionType)}
            className={cn(
               ACTION_CLASS_NAME,
               !isActive && IDLE_ACTION_CLASS_NAME,
               isActive && isLike && 'border-brand-300 bg-brand-50 text-brand-800',
               isActive && !isLike && 'border-danger-200 bg-danger-50 text-danger-700',
               ownReview && 'opacity-70 hover:border-ink-200 hover:text-ink-700',
            )}
         >
            {reactionContent}
         </button>
      );
   }

   return (
      <article
         className={cn(
            'space-y-3 rounded-2xl border bg-white p-4 shadow-card sm:p-5',
            ownReview ? 'border-brand-200 ring-1 ring-brand-100' : 'border-ink-200',
         )}
      >
         {header}
         <MovieReviewMeta movieReviewResponse={movieReviewResponse} />
         {content && (
            <div className="space-y-1">
               <p
                  className={cn(
                     'wrap-anywhere whitespace-pre-line text-sm leading-relaxed text-ink-800',
                     isLongContent && !isContentExpanded && 'line-clamp-4',
                  )}
               >
                  {content}
               </p>
               {isLongContent && (
                  <button
                     type="button"
                     onClick={() => setIsContentExpanded(!isContentExpanded)}
                     className="text-sm font-semibold text-brand-700 hover:underline"
                  >
                     {isContentExpanded ? 'Thu gọn' : 'Xem thêm'}
                  </button>
               )}
            </div>
         )}
         <div
            role="group"
            aria-label="Tương tác với đánh giá"
            className="flex flex-wrap items-center gap-2 border-t border-ink-100 pt-3"
         >
            {renderReactionAction('LIKE')}
            {renderReactionAction('DISLIKE')}
            <button
               type="button"
               aria-expanded={isDiscussionOpen}
               aria-controls={isDiscussionOpen ? anchorId : undefined}
               onClick={() => setIsDiscussionOpen(!isDiscussionOpen)}
               className={cn(
                  ACTION_CLASS_NAME,
                  isDiscussionOpen ? 'border-brand-300 bg-brand-50 text-brand-800' : IDLE_ACTION_CLASS_NAME,
               )}
            >
               <ReactionContent
                  icon={<MessageCircle className="size-4" aria-hidden="true" />}
                  label={isDiscussionOpen ? 'Ẩn phản hồi' : isGuest || commentCount > 0 ? 'Phản hồi' : 'Trả lời'}
                  count={commentCount}
               />
            </button>
         </div>
         {reactionMutation.isError && <Alert variant="error">{getErrorMessage(reactionMutation.error)}</Alert>}
         {isDiscussionOpen && <MovieReviewDiscussion movieReviewResponse={movieReviewResponse} anchorId={anchorId} />}
      </article>
   );
}
