import type { ReactElement } from 'react';
import { cn } from '@/lib/common/utils';
import { BLOG_STATUS_LABELS } from '@/lib/community/blogPostFormat';
import type { BlogPostStatus } from '@/types/community/blogPost';

const STATUS_CLASSES: Record<BlogPostStatus, string> = {
   DRAFT: 'bg-amber-50 text-amber-800',
   PUBLISHED: 'bg-emerald-50 text-emerald-800',
   ARCHIVED: 'bg-ink-100 text-ink-700',
};

export default function BlogStatusBadge({ status }: { status: BlogPostStatus }): ReactElement {
   return (
      <span className={cn('inline-flex rounded-full px-2.5 py-1 text-xs font-bold', STATUS_CLASSES[status])}>
         {BLOG_STATUS_LABELS[status]}
      </span>
   );
}
