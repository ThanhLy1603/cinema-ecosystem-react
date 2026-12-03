import type { ReactElement } from 'react';
import { addBlogComment, getBlogCommentThreads } from '@/api/community/blogCommentApi';
import DiscussionPanel from '@/components/common/DiscussionPanel';
import { blogCommentPagesKey } from '@/lib/community/blogCommentQueryKeys';

export default function BlogCommentSection({ slug }: { slug: string }): ReactElement {
   return (
      <DiscussionPanel
         anchorId="comments"
         threadKey={blogCommentPagesKey(slug)}
         loadThreads={(page, size, signal) => getBlogCommentThreads(slug, page, size, signal)}
         addComment={(discussionCommentRequest) => addBlogComment(slug, discussionCommentRequest)}
      />
   );
}
