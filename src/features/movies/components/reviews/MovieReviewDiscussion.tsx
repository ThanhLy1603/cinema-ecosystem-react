import { MessageCircle } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { useLocation } from 'react-router-dom';
import { addMovieReviewComment, getMovieReviewThreads } from '@/api/community/movieReviewApi';
import DiscussionPanel from '@/components/common/DiscussionPanel';
import Button from '@/components/ui/Button';
import { movieReviewThreadsKey } from '@/lib/community/movieReviewQueryKeys';
import type { MovieReviewResponse } from '@/types/community/movieReview';

interface MovieReviewDiscussionProps {
   movieReviewResponse: MovieReviewResponse;
   viewerId: number | null;
   isOwnSummary?: boolean;
}

export default function MovieReviewDiscussion({
   movieReviewResponse,
   viewerId,
   isOwnSummary = false,
}: MovieReviewDiscussionProps): ReactElement {
   const { id, movieId, authorName } = movieReviewResponse;
   const location = useLocation();
   const anchorId: string = isOwnSummary ? `own-review-${id}-discussion` : `review-${id}-discussion`;
   const [isExpanded, setIsExpanded] = useState<boolean>(() => location.hash === `#${anchorId}`);

   return (
      <div className="space-y-3">
         <Button
            variant="secondary"
            size="sm"
            aria-expanded={isExpanded}
            aria-controls={isExpanded ? anchorId : undefined}
            icon={<MessageCircle className="size-4" aria-hidden="true" />}
            onClick={() => setIsExpanded(!isExpanded)}
         >
            {isExpanded ? 'Thu gọn phản hồi' : viewerId === null ? 'Xem phản hồi' : 'Trả lời'}
         </Button>
         {isExpanded && (
            <DiscussionPanel
               anchorId={anchorId}
               replyToName={authorName || 'Thành viên'}
               threadKey={movieReviewThreadsKey(movieId, id)}
               loadThreads={(page, size, signal) => getMovieReviewThreads(movieId, id, page, size, signal)}
               addComment={(discussionCommentRequest) => addMovieReviewComment(movieId, id, discussionCommentRequest)}
            />
         )}
      </div>
   );
}
