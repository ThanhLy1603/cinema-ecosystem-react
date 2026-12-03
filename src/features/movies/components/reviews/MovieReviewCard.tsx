import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { ThumbsDown, ThumbsUp } from 'lucide-react';
import type { ReactElement } from 'react';
import { saveReviewReaction } from '@/api/community/movieReviewApi';
import { MovieReviewMeta } from '@/components/common/MovieReviewMeta';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import { getErrorMessage } from '@/lib/common/apiError';
import { movieReviewPagesKey, RECENT_MOVIE_REVIEWS_KEY } from '@/lib/community/movieReviewQueryKeys';
import type { PageResponse } from '@/types/common/api';
import type { MovieReviewResponse, ReviewReactionType } from '@/types/community/movieReview';
import MovieReviewDiscussion from './MovieReviewDiscussion';

interface MovieReviewCardProps {
   movieReviewResponse: MovieReviewResponse;
   viewerId: number | null;
}

export default function MovieReviewCard({ movieReviewResponse, viewerId }: MovieReviewCardProps): ReactElement {
   const queryClient: QueryClient = useQueryClient();
   const { content, id, movieId, ownReview, reactions } = movieReviewResponse;
   const canReact: boolean = viewerId !== null && !ownReview;
   const reactionMutation = useMutation({
      mutationFn: (reactionType: ReviewReactionType | null) => saveReviewReaction(movieId, id, reactionType),
      async onSuccess(reviewReactionResponse): Promise<void> {
         const viewerPages = { queryKey: [...movieReviewPagesKey(movieId), viewerId] };
         await queryClient.cancelQueries(viewerPages);
         queryClient.setQueriesData<PageResponse<MovieReviewResponse>>(
            viewerPages,
            (currentPage) =>
               currentPage && {
                  ...currentPage,
                  content: currentPage.content.map((movieReview) =>
                     movieReview.id === id ? { ...movieReview, reactions: reviewReactionResponse } : movieReview,
                  ),
               },
         );
         await Promise.all([
            queryClient.invalidateQueries({ queryKey: movieReviewPagesKey(movieId) }),
            queryClient.invalidateQueries({ queryKey: RECENT_MOVIE_REVIEWS_KEY }),
         ]);
      },
   });

   function changeReaction(reactionType: ReviewReactionType): void {
      if (!reactionMutation.isPending) {
         reactionMutation.mutate(reactions.viewerReaction === reactionType ? null : reactionType);
      }
   }

   return (
      <article className="space-y-3 rounded-xl border border-ink-200 bg-white p-4 sm:p-5">
         <MovieReviewMeta movieReviewResponse={movieReviewResponse} />
         {content && (
            <p className="wrap-anywhere whitespace-pre-line text-sm leading-relaxed text-ink-800">{content}</p>
         )}
         {canReact ? (
            <div role="group" aria-label="Cảm xúc với đánh giá" className="flex flex-wrap gap-2">
               <Button
                  variant={reactions.viewerReaction === 'LIKE' ? 'primary' : 'secondary'}
                  size="sm"
                  aria-pressed={reactions.viewerReaction === 'LIKE'}
                  disabled={reactionMutation.isPending}
                  icon={<ThumbsUp className="size-4" aria-hidden="true" />}
                  onClick={() => changeReaction('LIKE')}
               >
                  Thích · {reactions.likeCount}
               </Button>
               <Button
                  variant={reactions.viewerReaction === 'DISLIKE' ? 'primary' : 'secondary'}
                  size="sm"
                  aria-pressed={reactions.viewerReaction === 'DISLIKE'}
                  disabled={reactionMutation.isPending}
                  icon={<ThumbsDown className="size-4" aria-hidden="true" />}
                  onClick={() => changeReaction('DISLIKE')}
               >
                  Không thích · {reactions.dislikeCount}
               </Button>
            </div>
         ) : (
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-600">
               <span className="inline-flex items-center gap-1.5">
                  <ThumbsUp className="size-3.5" aria-hidden="true" />
                  {reactions.likeCount} thích
               </span>
               <span className="inline-flex items-center gap-1.5">
                  <ThumbsDown className="size-3.5" aria-hidden="true" />
                  {reactions.dislikeCount} không thích
               </span>
            </div>
         )}
         {reactionMutation.isError && <Alert variant="error">{getErrorMessage(reactionMutation.error)}</Alert>}
         <MovieReviewDiscussion movieReviewResponse={movieReviewResponse} viewerId={viewerId} />
      </article>
   );
}
