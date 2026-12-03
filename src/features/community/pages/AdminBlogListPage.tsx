import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { ChevronRight, Plus } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getAdminBlogPosts } from '@/api/community/blogPostApi';
import ConsoleBanner from '@/components/common/ConsoleBanner';
import Pagination from '@/components/common/Pagination';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import LinkButton from '@/components/ui/LinkButton';
import SelectField, { type SelectOption } from '@/components/ui/SelectField';
import { getErrorMessage } from '@/lib/common/apiError';
import { formatDisplayDate, toVietnamDate } from '@/lib/common/vietnamTime';
import { BLOG_STATUS_LABELS } from '@/lib/community/blogPostFormat';
import { adminBlogPostsKey } from '@/lib/community/blogPostQueryKeys';
import type { PageResponse } from '@/types/common/api';
import { BLOG_POST_STATUSES, type BlogPostStatus, type BlogPostSummary } from '@/types/community/blogPost';
import BlogStatusBadge from '../components/BlogStatusBadge';

const PAGE_SIZE: number = 12;
const STATUS_OPTIONS: SelectOption[] = [
   { value: '', label: 'Tất cả trạng thái' },
   ...BLOG_POST_STATUSES.map((status) => ({ value: status, label: BLOG_STATUS_LABELS[status] })),
];

export default function AdminBlogListPage(): ReactElement {
   const [searchParams, setSearchParams] = useSearchParams();
   const status: BlogPostStatus | undefined = BLOG_POST_STATUSES.find(
      (status) => status === searchParams.get('status'),
   );
   const requestedPage: number = Number(searchParams.get('page') ?? 0);
   const page: number = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 0;
   const blogPostsQuery: UseQueryResult<PageResponse<BlogPostSummary>> = useQuery({
      queryKey: adminBlogPostsKey(status, page),
      queryFn: ({ signal }) => getAdminBlogPosts(status, page, PAGE_SIZE, signal),
   });
   const blogPostsPage: PageResponse<BlogPostSummary> | undefined = blogPostsQuery.data;

   function changePage(nextPage: number): void {
      const params = new URLSearchParams();
      if (status) {
         params.set('status', status);
      }
      if (nextPage > 0) {
         params.set('page', String(nextPage));
      }
      setSearchParams(params);
   }

   return (
      <div className="space-y-5">
         <ConsoleBanner
            title="Quản lý Blog điện ảnh"
            description="Soạn, xuất bản và lưu trữ bài viết."
            actions={
               <LinkButton
                  to="/admin/community/new"
                  variant="secondary"
                  icon={<Plus className="size-4" aria-hidden="true" />}
               >
                  Viết bài mới
               </LinkButton>
            }
         />
         <section
            className="space-y-4 rounded-2xl bg-white p-4 shadow-card ring-1 ring-ink-200 sm:p-5"
            aria-label="Danh sách bài viết"
         >
            <div className="max-w-xs">
               <SelectField
                  id="blog-status"
                  label="Trạng thái"
                  value={status ?? ''}
                  options={STATUS_OPTIONS}
                  onChange={(value) => setSearchParams(value ? { status: value } : {})}
               />
            </div>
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
               <p className="rounded-xl bg-ink-50 p-5 text-sm text-ink-700">
                  {status ? 'Chưa có bài viết ở trạng thái này.' : 'Chưa có bài viết.'}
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
                     <ul className="divide-y divide-ink-100 rounded-xl border border-ink-200">
                        {blogPostsPage.content.map((blogPostSummary) => (
                           <li key={blogPostSummary.id}>
                              <Link
                                 to={`/admin/community/${blogPostSummary.id}`}
                                 className="flex flex-wrap items-center gap-3 px-4 py-3 hover:bg-ink-50 sm:flex-nowrap"
                              >
                                 <div className="min-w-0 flex-1">
                                    <p className="wrap-anywhere font-bold text-ink-900">{blogPostSummary.title}</p>
                                    {blogPostSummary.publishedAt && (
                                       <time className="text-xs text-ink-600" dateTime={blogPostSummary.publishedAt}>
                                          {formatDisplayDate(toVietnamDate(blogPostSummary.publishedAt))}
                                       </time>
                                    )}
                                 </div>
                                 <BlogStatusBadge status={blogPostSummary.status} />
                                 <ChevronRight className="size-4 shrink-0 text-ink-500" aria-hidden="true" />
                              </Link>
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
      </div>
   );
}
