import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getPublishedBlogPost } from '@/api/community/blogPostApi';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import { getErrorCode, getErrorMessage } from '@/lib/common/apiError';
import { publishedBlogPostKey } from '@/lib/community/blogPostQueryKeys';
import type { BlogPostDetail } from '@/types/community/blogPost';
import BlogArticle from '../components/BlogArticle';
import BlogCommentSection from '../components/BlogCommentSection';

export default function BlogDetailPage(): ReactElement {
   const { slug = '' } = useParams<{ slug: string }>();
   const blogPostQuery: UseQueryResult<BlogPostDetail> = useQuery({
      queryKey: publishedBlogPostKey(slug),
      queryFn: ({ signal }) => getPublishedBlogPost(slug, signal),
      staleTime: 0,
      retry: (failureCount, error) => failureCount < 1 && getErrorCode(error) !== 'BLOG_POST_NOT_FOUND',
   });
   const blogPostDetail: BlogPostDetail | undefined = blogPostQuery.data;
   const isMissing: boolean = getErrorCode(blogPostQuery.error) === 'BLOG_POST_NOT_FOUND';

   return (
      <div className="mx-auto w-full max-w-4xl space-y-5 px-4 py-8 sm:px-6 sm:py-10">
         <Link
            to="/community/blog"
            className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:underline"
         >
            <ArrowLeft className="size-4" aria-hidden="true" /> Về Blog điện ảnh
         </Link>
         {blogPostQuery.isPending && (
            <p role="status" className="text-sm text-ink-600">
               Đang tải bài viết…
            </p>
         )}
         {blogPostQuery.isError && (
            <div className="space-y-3">
               <Alert variant="error">{getErrorMessage(blogPostQuery.error)}</Alert>
               {!isMissing && (
                  <Button variant="secondary" size="sm" onClick={() => void blogPostQuery.refetch()}>
                     Thử lại
                  </Button>
               )}
            </div>
         )}
         {blogPostDetail && !isMissing && (
            <>
               <BlogArticle
                  {...blogPostDetail.post}
                  content={blogPostDetail.content}
                  authorName={blogPostDetail.authorName}
               />
               <BlogCommentSection key={slug} slug={slug} />
            </>
         )}
      </div>
   );
}
