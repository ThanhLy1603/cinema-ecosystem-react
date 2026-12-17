import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { addMovieReviewComment, getMovieReviewThreads } from '@/api/community/movieReviewApi';
import { updateCachedReview } from '@/lib/community/movieReviewCache';
import { movieReviewThreadsKey } from '@/lib/community/movieReviewQueryKeys';
import type { DiscussionCommentRequest } from '@/types/community/discussionComment';
import type { MovieReviewResponse } from '@/types/community/movieReview';
import DiscussionPanel from './DiscussionPanel';

interface MovieReviewDiscussionProps {
   movieReviewResponse: MovieReviewResponse;
   anchorId: string;
}

export default function MovieReviewDiscussion({
   movieReviewResponse,
   anchorId,
}: MovieReviewDiscussionProps): ReactElement {
   const queryClient: QueryClient = useQueryClient();
   const { id, movieId, authorName } = movieReviewResponse;

   async function addComment(discussionCommentRequest: DiscussionCommentRequest): Promise<void> {
      await addMovieReviewComment(movieId, id, discussionCommentRequest);
      updateCachedReview(queryClient, id, (cachedMovieReviewResponse) => ({
         ...cachedMovieReviewResponse,
         commentCount: cachedMovieReviewResponse.commentCount + 1,
      }));
   }

   return (
      <DiscussionPanel
         anchorId={anchorId}
         replyToName={authorName || 'Thành viên'}
         threadKey={movieReviewThreadsKey(movieId, id)}
         loadThreads={(page, size, signal) => getMovieReviewThreads(movieId, id, page, size, signal)}
         addComment={addComment}
      />
   );
}
