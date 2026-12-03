import { useMutation, useQuery, useQueryClient, type QueryClient, type UseQueryResult } from '@tanstack/react-query';
import { ArrowLeft, ArrowUpRight, Eye, EyeOff } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { changeBlogCommentStatus, getAdminBlogComments } from '@/api/community/blogCommentApi';
import { getAdminBlogPost } from '@/api/community/blogPostApi';
import ConsoleBanner from '@/components/common/ConsoleBanner';
import Pagination from '@/components/common/Pagination';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import LinkButton from '@/components/ui/LinkButton';
import SelectField, { type SelectOption } from '@/components/ui/SelectField';
import { getErrorMessage } from '@/lib/common/apiError';
import { cn } from '@/lib/common/utils';
import { formatDisplayDate, toVietnamDate } from '@/lib/common/vietnamTime';
import {
   adminBlogCommentPagesKey,
   adminBlogCommentsKey,
   blogCommentPagesKey,
} from '@/lib/community/blogCommentQueryKeys';
import { adminBlogPostKey } from '@/lib/community/blogPostQueryKeys';
import type { PageResponse } from '@/types/common/api';
import type { AdminBlogComment, BlogCommentStatus } from '@/types/community/blogComment';
import type { AdminBlogPost } from '@/types/community/blogPost';

const PAGE_SIZE: number = 20;
const STATUS_OPTIONS: SelectOption[] = [
   { value: '', label: 'Tất cả trạng thái' },
   { value: 'ACTIVE', label: 'Đang hiển thị' },
   { value: 'HIDDEN', label: 'Đã ẩn' },
];

interface StatusChange {
   commentId: number;
   status: BlogCommentStatus;
}

export default function AdminBlogCommentsPage(): ReactElement {
   const { postId: rawPostId } = useParams<{ postId: string }>();
   const postId: number = Number(rawPostId);
   const isValidPostId: boolean = Number.isSafeInteger(postId) && postId > 0;
   const [searchParams, setSearchParams] = useSearchParams();
   const [notice, setNotice] = useState<string>('');
   const statusParam: string | null = searchParams.get('status');
   const status: BlogCommentStatus | undefined =
      statusParam === 'ACTIVE' || statusParam === 'HIDDEN' ? statusParam : undefined;
   const requestedPage: number = Number(searchParams.get('page') ?? 0);
   const page: number = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 0;
   const queryClient: QueryClient = useQueryClient();
   const adminBlogPostQuery: UseQueryResult<AdminBlogPost> = useQuery({
      queryKey: adminBlogPostKey(postId),
      queryFn: ({ signal }) => getAdminBlogPost(postId, signal),
      enabled: isValidPostId,
   });
   const commentsQuery: UseQueryResult<PageResponse<AdminBlogComment>> = useQuery({
      queryKey: adminBlogCommentsKey(postId, status, page),
      queryFn: ({ signal }) => getAdminBlogComments(postId, status, page, PAGE_SIZE, signal),
      enabled: isValidPostId,
      staleTime: 0,
   });
   const post = adminBlogPostQuery.data?.article.post;
   const commentsPage: PageResponse<AdminBlogComment> | undefined = commentsQuery.data;
   const statusMutation = useMutation({
      mutationFn: ({ commentId, status }: StatusChange) => changeBlogCommentStatus(postId, commentId, { status }),
      async onSuccess(_data, statusChange): Promise<void> {
         setNotice(statusChange.status === 'HIDDEN' ? 'Đã ẩn bình luận.' : 'Đã hiện lại bình luận.');
         const refreshes: Promise<void>[] = [
            queryClient.invalidateQueries({ queryKey: adminBlogCommentPagesKey(postId) }),
         ];
         if (post) {
            refreshes.push(queryClient.invalidateQueries({ queryKey: blogCommentPagesKey(post.slug) }));
         }
         await Promise.all(refreshes);
      },
   });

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

   function moderate(adminBlogComment: AdminBlogComment): void {
      setNotice('');
      statusMutation.mutate({
         commentId: adminBlogComment.id,
         status: adminBlogComment.status === 'HIDDEN' ? 'ACTIVE' : 'HIDDEN',
      });
   }

   if (!isValidPostId) {
      return (
         <div className="space-y-3">
            <Alert variant="error">Đường dẫn bài viết không hợp lệ.</Alert>
            <Link to="/admin/community" className="text-sm font-semibold text-brand-700">
               Về danh sách bài viết
            </Link>
         </div>
      );
   }

   return (
      <div className="space-y-5">
         <Link
            to={`/admin/community/${postId}`}
            className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:underline"
         >
            <ArrowLeft className="size-4" aria-hidden="true" /> Về bài viết
         </Link>
         <ConsoleBanner
            title="Kiểm duyệt bình luận"
            description={post?.title ?? 'Bình luận trên bài viết'}
            actions={
               post?.status === 'PUBLISHED' && (
                  <LinkButton
                     variant="secondary"
                     target="_blank"
                     rel="noopener noreferrer"
                     to={`/community/blog/${encodeURIComponent(post.slug)}#comments`}
                     icon={<ArrowUpRight className="size-4" aria-hidden="true" />}
                  >
                     Xem thảo luận công khai
                  </LinkButton>
               )
            }
         />
         {notice && <Alert variant="success">{notice}</Alert>}
         {statusMutation.isError && <Alert variant="error">{getErrorMessage(statusMutation.error)}</Alert>}
         <section
            aria-label="Danh sách bình luận để kiểm duyệt"
            className="space-y-4 rounded-2xl bg-white p-4 shadow-card ring-1 ring-ink-200 sm:p-5"
         >
            <div className="max-w-xs">
               <SelectField
                  id="comment-status"
                  label="Trạng thái bình luận"
                  value={status ?? ''}
                  options={STATUS_OPTIONS}
                  onChange={(value) => setSearchParams(value ? { status: value } : {})}
               />
            </div>
            {commentsQuery.isPending && (
               <p role="status" className="text-sm text-ink-600">
                  Đang tải bình luận…
               </p>
            )}
            {commentsQuery.isError && (
               <div className="space-y-2">
                  <Alert variant="error">{getErrorMessage(commentsQuery.error)}</Alert>
                  <Button variant="secondary" size="sm" onClick={() => void commentsQuery.refetch()}>
                     Thử lại
                  </Button>
               </div>
            )}
            {commentsPage?.totalElements === 0 && (
               <p className="rounded-xl bg-ink-50 p-5 text-sm text-ink-700">
                  {status ? 'Chưa có bình luận ở trạng thái này.' : 'Bài viết này chưa có bình luận.'}
               </p>
            )}
            {commentsPage &&
               commentsPage.totalElements > 0 &&
               (commentsPage.content.length === 0 ? (
                  <Button variant="secondary" onClick={() => changePage(0)}>
                     Về trang đầu
                  </Button>
               ) : (
                  <>
                     <ul className="divide-y divide-ink-100 rounded-xl border border-ink-200">
                        {commentsPage.content.map((adminBlogComment) => {
                           const isHidden: boolean = adminBlogComment.status === 'HIDDEN';
                           const isUpdating: boolean =
                              statusMutation.isPending && statusMutation.variables?.commentId === adminBlogComment.id;
                           return (
                              <li
                                 key={adminBlogComment.id}
                                 className="flex flex-wrap items-start gap-3 p-4 sm:flex-nowrap"
                              >
                                 <div className="min-w-0 flex-1 space-y-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                       <p className="wrap-anywhere text-sm font-bold text-ink-900">
                                          {adminBlogComment.authorName || 'Thành viên'}
                                       </p>
                                       <span
                                          className={cn(
                                             'rounded-full px-2 py-0.5 text-xs font-semibold',
                                             isHidden ? 'bg-ink-100 text-ink-700' : 'bg-emerald-50 text-emerald-800',
                                          )}
                                       >
                                          {isHidden ? 'Đã ẩn' : 'Đang hiển thị'}
                                       </span>
                                       {adminBlogComment.createdAt && (
                                          <time dateTime={adminBlogComment.createdAt} className="text-xs text-ink-600">
                                             {formatDisplayDate(toVietnamDate(adminBlogComment.createdAt))}
                                          </time>
                                       )}
                                    </div>
                                    <p className="text-xs text-ink-600">
                                       #{adminBlogComment.id}
                                       {adminBlogComment.parentId != null && ` · Trả lời #${adminBlogComment.parentId}`}
                                    </p>
                                    <p className="wrap-anywhere whitespace-pre-wrap text-sm leading-relaxed text-ink-800">
                                       {adminBlogComment.content}
                                    </p>
                                 </div>
                                 <Button
                                    variant="secondary"
                                    size="sm"
                                    disabled={statusMutation.isPending}
                                    isLoading={isUpdating}
                                    onClick={() => moderate(adminBlogComment)}
                                    icon={
                                       isHidden ? (
                                          <Eye className="size-4" aria-hidden="true" />
                                       ) : (
                                          <EyeOff className="size-4" aria-hidden="true" />
                                       )
                                    }
                                 >
                                    {isHidden ? 'Hiện lại' : 'Ẩn bình luận'}
                                 </Button>
                              </li>
                           );
                        })}
                     </ul>
                     {commentsPage.totalPages > 1 && (
                        <Pagination
                           page={commentsPage.page}
                           totalPages={commentsPage.totalPages}
                           totalElements={commentsPage.totalElements}
                           onPageChange={changePage}
                        />
                     )}
                  </>
               ))}
         </section>
      </div>
   );
}
