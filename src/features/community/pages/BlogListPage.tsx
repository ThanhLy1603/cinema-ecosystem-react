import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { ArrowUpRight, BookOpen } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getPublishedBlogPosts } from '@/api/community/blogPostApi';
import Pagination from '@/components/common/Pagination';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import { getErrorMessage } from '@/lib/common/apiError';
import { formatDisplayDate, toVietnamDate } from '@/lib/common/vietnamTime';
import { getSafeBlogUrl } from '@/lib/community/blogPostFormat';
import { publishedBlogPostsKey } from '@/lib/community/blogPostQueryKeys';
import type { PageResponse } from '@/types/common/api';
import type { BlogPostSummary } from '@/types/community/blogPost';
import CommunityHeader from '../components/CommunityHeader';

const PAGE_SIZE: number = 9;

function BlogPostCard({ blogPostSummary }: { blogPostSummary: BlogPostSummary }): ReactElement {
   const { title, slug, summary, thumbnailUrl, publishedAt } = blogPostSummary;
   const coverUrl: string | null = getSafeBlogUrl(thumbnailUrl);

   return (
      <article className="h-full">
         <Link
            to={`/community/blog/${encodeURIComponent(slug)}`}
            className="group flex h-full flex-col overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-card transition-colors hover:border-brand-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
         >
            {coverUrl ? (
               <img src={coverUrl} alt="" loading="lazy" className="aspect-video w-full object-cover" />
            ) : (
               <div className="grid aspect-video w-full place-items-center bg-linear-to-br from-brand-50 to-ink-100 text-brand-600">
                  <BookOpen className="size-10" aria-hidden="true" />
               </div>
            )}
            <div className="flex flex-1 flex-col items-start gap-2.5 p-5">
               {publishedAt && (
                  <time dateTime={publishedAt} className="text-xs font-semibold text-ink-600">
                     {formatDisplayDate(toVietnamDate(publishedAt))}
                  </time>
               )}
               <h3 className="wrap-anywhere text-lg font-extrabold leading-snug text-ink-900 group-hover:text-brand-700">
                  {title}
               </h3>
               {summary && <p className="line-clamp-3 wrap-anywhere text-sm leading-relaxed text-ink-700">{summary}</p>}
               <span className="mt-auto inline-flex items-center gap-1.5 pt-2 text-sm font-semibold text-brand-700 group-hover:underline">
                  Đọc bài viết <ArrowUpRight className="size-4" aria-hidden="true" />
               </span>
            </div>
         </Link>
      </article>
   );
}

export default function BlogListPage(): ReactElement {
   const [searchParams, setSearchParams] = useSearchParams();
   const requestedPage: number = Number(searchParams.get('page') ?? 0);
   const page: number = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 0;
   const blogPostsQuery: UseQueryResult<PageResponse<BlogPostSummary>> = useQuery({
      queryKey: publishedBlogPostsKey(page),
      queryFn: ({ signal }) => getPublishedBlogPosts(page, PAGE_SIZE, signal),
   });
   const blogPostsPage: PageResponse<BlogPostSummary> | undefined = blogPostsQuery.data;

   function changePage(nextPage: number): void {
      setSearchParams(nextPage === 0 ? {} : { page: String(nextPage) });
      document.getElementById('blog-list-heading')?.scrollIntoView({ block: 'start' });
   }

   return (
      <>
         <CommunityHeader />
         <section
            aria-labelledby="blog-list-heading"
            className="mx-auto w-full max-w-6xl space-y-5 px-4 py-8 sm:px-6 sm:py-10"
         >
            <h2 id="blog-list-heading" className="scroll-mt-24 text-2xl font-extrabold text-ink-900">
               Bài viết mới nhất
            </h2>
            {blogPostsQuery.isPending && (
               <p role="status" className="text-sm text-ink-600">
                  Đang tải bài viết…
               </p>
            )}
            {blogPostsQuery.isError && (
               <div className="space-y-3">
                  <Alert variant="error">{getErrorMessage(blogPostsQuery.error)}</Alert>
                  <Button variant="secondary" size="sm" onClick={() => void blogPostsQuery.refetch()}>
                     Thử lại
                  </Button>
               </div>
            )}
            {blogPostsPage?.totalElements === 0 && (
               <p className="rounded-2xl border border-ink-200 bg-white p-10 text-center text-ink-700">
                  Chưa có bài viết được xuất bản.
               </p>
            )}
            {blogPostsPage &&
               blogPostsPage.totalElements > 0 &&
               (blogPostsPage.content.length === 0 ? (
                  <Button variant="secondary" onClick={() => changePage(0)}>
                     Về trang đầu
                  </Button>
               ) : (
                  <>
                     <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {blogPostsPage.content.map((blogPostSummary) => (
                           <li key={blogPostSummary.id}>
                              <BlogPostCard blogPostSummary={blogPostSummary} />
                           </li>
                        ))}
                     </ul>
                     {blogPostsPage.totalPages > 1 && (
                        <Pagination
                           page={blogPostsPage.page}
                           totalPages={blogPostsPage.totalPages}
                           totalElements={blogPostsPage.totalElements}
                           onPageChange={changePage}
                        />
                     )}
                  </>
               ))}
         </section>
      </>
   );
}
