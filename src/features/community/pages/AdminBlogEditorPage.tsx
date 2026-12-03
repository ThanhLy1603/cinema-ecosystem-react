import { useMutation, useQuery, useQueryClient, type QueryClient, type UseQueryResult } from '@tanstack/react-query';
import type { JSONContent } from '@tiptap/react';
import { ArrowLeft, ArrowUpRight, Eye } from 'lucide-react';
import { useState, type FormEvent, type ReactElement } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { changeBlogPostStatus, createBlogDraft, getAdminBlogPost, updateBlogPost } from '@/api/community/blogPostApi';
import ConsoleBanner from '@/components/common/ConsoleBanner';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import TextAreaField from '@/components/ui/TextAreaField';
import TextField from '@/components/ui/TextField';
import { getErrorCode, getErrorMessage, getFieldErrors } from '@/lib/common/apiError';
import { blogContentHasText, EMPTY_BLOG_CONTENT, getSafeBlogUrl } from '@/lib/community/blogPostFormat';
import {
   ADMIN_BLOG_LIST_KEY,
   adminBlogPostKey,
   PUBLIC_BLOG_KEY,
   publishedBlogPostKey,
} from '@/lib/community/blogPostQueryKeys';
import type { AdminBlogPost, BlogPostRequest, BlogPostStatus, BlogPostTransition } from '@/types/community/blogPost';
import BlogArticle from '../components/BlogArticle';
import BlogRichTextEditor from '../components/BlogRichTextEditor';
import BlogStatusBadge from '../components/BlogStatusBadge';

interface BlogEditorFormProps {
   initialPost: AdminBlogPost | null;
   onReload?: () => void;
}

function toForm(adminBlogPost: AdminBlogPost | null): BlogPostRequest {
   return {
      title: adminBlogPost?.article.post.title ?? '',
      summary: adminBlogPost?.article.post.summary ?? '',
      thumbnailUrl: adminBlogPost?.article.post.thumbnailUrl ?? '',
      content: adminBlogPost?.article.content ?? EMPTY_BLOG_CONTENT,
   };
}

function BlogEditorForm({ initialPost, onReload }: BlogEditorFormProps): ReactElement {
   const queryClient: QueryClient = useQueryClient();
   const navigate = useNavigate();
   const [savedPost, setSavedPost] = useState<AdminBlogPost | null>(initialPost);
   const [blogPostRequest, setBlogPostRequest] = useState<BlogPostRequest>(() => toForm(initialPost));
   const [isPreview, setIsPreview] = useState<boolean>(false);
   const [wasSubmitted, setWasSubmitted] = useState<boolean>(false);
   const [notice, setNotice] = useState<string>('');
   const postId: number | undefined = savedPost?.article.post.id;
   const status: BlogPostStatus = savedPost?.article.post.status ?? 'DRAFT';
   const isDirty: boolean = JSON.stringify(blogPostRequest) !== JSON.stringify(toForm(savedPost));
   const hasContent: boolean = blogContentHasText(blogPostRequest.content);

   async function refreshBlog(adminBlogPost: AdminBlogPost): Promise<void> {
      const { id, slug, status } = adminBlogPost.article.post;
      const queryKey = adminBlogPostKey(id);
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData(queryKey, adminBlogPost);
      setSavedPost(adminBlogPost);
      setBlogPostRequest(toForm(adminBlogPost));
      if (status === 'ARCHIVED') {
         queryClient.removeQueries({ queryKey: publishedBlogPostKey(slug), exact: true });
      }
      await Promise.all([
         queryClient.invalidateQueries({ queryKey: ADMIN_BLOG_LIST_KEY }),
         queryClient.invalidateQueries({ queryKey: PUBLIC_BLOG_KEY }),
      ]);
   }

   const saveMutation = useMutation({
      mutationFn: (post: BlogPostRequest) =>
         savedPost && postId !== undefined
            ? updateBlogPost(postId, { version: savedPost.version, post })
            : createBlogDraft(post),
      async onSuccess(adminBlogPost): Promise<void> {
         await refreshBlog(adminBlogPost);
         setWasSubmitted(false);
         setNotice(status === 'DRAFT' ? 'Đã lưu bản nháp.' : 'Đã lưu bài viết.');
         if (postId === undefined) {
            void navigate(`/admin/community/${adminBlogPost.article.post.id}`, { replace: true });
         }
      },
   });
   const statusMutation = useMutation({
      async mutationFn(nextStatus: BlogPostTransition): Promise<AdminBlogPost> {
         if (savedPost === null || postId === undefined) {
            throw new Error('Bài viết chưa được lưu');
         }
         return changeBlogPostStatus(postId, { version: savedPost.version, status: nextStatus });
      },
      async onSuccess(adminBlogPost): Promise<void> {
         await refreshBlog(adminBlogPost);
         setNotice(
            adminBlogPost.article.post.status === 'PUBLISHED' ? 'Đã xuất bản bài viết.' : 'Đã lưu trữ bài viết.',
         );
      },
   });

   const isPending: boolean = saveMutation.isPending || statusMutation.isPending;
   const serverError: unknown = saveMutation.error ?? statusMutation.error;
   const fieldErrors: Record<string, string> = getFieldErrors(serverError);
   const titleError: string | undefined =
      wasSubmitted && !blogPostRequest.title.trim()
         ? 'Vui lòng nhập tiêu đề.'
         : (fieldErrors.title ?? fieldErrors['post.title']);
   const coverError: string | undefined =
      wasSubmitted && blogPostRequest.thumbnailUrl.trim() && !getSafeBlogUrl(blogPostRequest.thumbnailUrl.trim())
         ? 'URL ảnh bìa phải bắt đầu bằng https:// hoặc http://.'
         : (fieldErrors.thumbnailUrl ?? fieldErrors['post.thumbnailUrl']);
   const contentError: string | undefined =
      wasSubmitted && status === 'PUBLISHED' && !hasContent
         ? 'Nhập nội dung để lưu bài đã xuất bản.'
         : (fieldErrors.content ?? fieldErrors['post.content']);

   function updateField(field: keyof Omit<BlogPostRequest, 'content'>, value: string): void {
      setBlogPostRequest((previousBlogPostRequest) => ({ ...previousBlogPostRequest, [field]: value }));
      setNotice('');
   }

   function updateContent(content: JSONContent): void {
      setBlogPostRequest((previousBlogPostRequest) => ({ ...previousBlogPostRequest, content }));
      setNotice('');
   }

   function submit(formEvent: FormEvent<HTMLFormElement>): void {
      formEvent.preventDefault();
      setWasSubmitted(true);
      if (isPending || isPreview || !blogPostRequest.title.trim() || (status === 'PUBLISHED' && !hasContent)) {
         return;
      }
      const thumbnailUrl: string = blogPostRequest.thumbnailUrl.trim();
      if (thumbnailUrl && !getSafeBlogUrl(thumbnailUrl)) {
         return;
      }
      setNotice('');
      statusMutation.reset();
      saveMutation.mutate({
         ...blogPostRequest,
         title: blogPostRequest.title.trim(),
         summary: blogPostRequest.summary.trim(),
         thumbnailUrl,
      });
   }

   function changeStatus(nextStatus: BlogPostTransition): void {
      setNotice('');
      saveMutation.reset();
      statusMutation.mutate(nextStatus);
   }

   return (
      <div className="space-y-5">
         <Link
            to="/admin/community"
            className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:underline"
         >
            <ArrowLeft className="size-4" aria-hidden="true" /> Danh sách bài viết
         </Link>
         <ConsoleBanner
            title={postId === undefined ? 'Viết bài mới' : 'Soạn bài viết'}
            description={
               postId === undefined
                  ? 'Lưu bản nháp để xuất bản khi bài đã sẵn sàng.'
                  : 'Chỉnh sửa nội dung hoặc xem trước bài viết.'
            }
         />
         <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
               <BlogStatusBadge status={status} />
               {postId !== undefined && (
                  <Link
                     to={`/admin/community/${postId}/comments`}
                     className="text-sm font-semibold text-brand-700 hover:underline"
                  >
                     Quản lý bình luận
                  </Link>
               )}
               {status === 'PUBLISHED' && savedPost && (
                  <Link
                     target="_blank"
                     rel="noopener noreferrer"
                     to={`/community/blog/${encodeURIComponent(savedPost.article.post.slug)}`}
                     className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline"
                  >
                     Xem bài công khai <ArrowUpRight className="size-4" aria-hidden="true" />
                  </Link>
               )}
            </div>
            <Button
               variant="secondary"
               disabled={isPending}
               icon={<Eye className="size-4" aria-hidden="true" />}
               onClick={() => setIsPreview(!isPreview)}
            >
               {isPreview ? 'Quay lại soạn thảo' : 'Xem trước'}
            </Button>
         </div>
         {notice && <Alert variant="success">{notice}</Alert>}
         {serverError != null && Object.keys(fieldErrors).length === 0 && (
            <div className="space-y-2">
               <Alert variant="error">{getErrorMessage(serverError)}</Alert>
               {getErrorCode(serverError) === 'CONCURRENT_MODIFICATION' && onReload && (
                  <Button variant="secondary" onClick={onReload}>
                     Bỏ thay đổi và tải bản mới
                  </Button>
               )}
            </div>
         )}
         {isPreview && (
            <BlogArticle
               {...blogPostRequest}
               authorName={savedPost?.article.authorName}
               publishedAt={savedPost?.article.post.publishedAt}
               isPreview
            />
         )}
         <form
            onSubmit={submit}
            noValidate
            hidden={isPreview}
            className="space-y-5 rounded-2xl bg-white p-4 shadow-card ring-1 ring-ink-200 sm:p-6"
         >
            <TextField
               id="article-title"
               label="Tiêu đề"
               value={blogPostRequest.title}
               onChange={(value) => updateField('title', value)}
               maxLength={255}
               disabled={isPending}
               error={titleError}
            />
            <TextAreaField
               id="article-summary"
               label="Tóm tắt"
               value={blogPostRequest.summary}
               onChange={(value) => updateField('summary', value)}
               rows={2}
               maxLength={600}
               disabled={isPending}
               optional
               error={fieldErrors.summary ?? fieldErrors['post.summary']}
            />
            <TextField
               id="article-cover"
               label="URL ảnh bìa"
               value={blogPostRequest.thumbnailUrl}
               onChange={(value) => updateField('thumbnailUrl', value)}
               placeholder="https://…"
               maxLength={2048}
               disabled={isPending}
               optional
               error={coverError}
            />
            <BlogRichTextEditor
               initialContent={blogPostRequest.content}
               onChange={updateContent}
               disabled={isPending}
            />
            {contentError && (
               <p role="alert" className="text-sm text-danger-700">
                  {contentError}
               </p>
            )}
            <div className="flex flex-wrap gap-2">
               <Button
                  type="submit"
                  isLoading={saveMutation.isPending}
                  disabled={statusMutation.isPending || (savedPost !== null && !isDirty)}
               >
                  {status === 'DRAFT' ? 'Lưu bản nháp' : 'Lưu thay đổi'}
               </Button>
               {savedPost && status !== 'ARCHIVED' && (
                  <Button variant="secondary" disabled={isPending || isDirty} onClick={() => changeStatus('ARCHIVED')}>
                     Lưu trữ
                  </Button>
               )}
               {savedPost && status !== 'PUBLISHED' && (
                  <Button disabled={isPending || isDirty || !hasContent} onClick={() => changeStatus('PUBLISHED')}>
                     {status === 'ARCHIVED' ? 'Xuất bản lại' : 'Xuất bản'}
                  </Button>
               )}
            </div>
            {savedPost && isDirty && (
               <p className="text-sm text-ink-600">Lưu thay đổi để chuyển trạng thái bài viết.</p>
            )}
            {savedPost && !isDirty && status !== 'PUBLISHED' && !hasContent && (
               <p className="text-sm text-ink-600">Nhập và lưu nội dung trước khi xuất bản.</p>
            )}
         </form>
      </div>
   );
}

export default function AdminBlogEditorPage(): ReactElement {
   const { postId: postIdParam } = useParams<{ postId: string }>();
   const postId: number = Number(postIdParam);
   const isNew: boolean = postIdParam === undefined;
   const isValidPostId: boolean = Number.isSafeInteger(postId) && postId > 0;
   const [reloadCount, setReloadCount] = useState<number>(0);
   const adminBlogPostQuery: UseQueryResult<AdminBlogPost> = useQuery({
      queryKey: adminBlogPostKey(postId),
      queryFn: ({ signal }) => getAdminBlogPost(postId, signal),
      enabled: isValidPostId,
   });

   async function reloadPost(): Promise<void> {
      const result = await adminBlogPostQuery.refetch();
      if (result.isSuccess) {
         setReloadCount((previousCount) => previousCount + 1);
      }
   }

   if (isNew) {
      return <BlogEditorForm key="new" initialPost={null} />;
   }
   if (!isValidPostId || (adminBlogPostQuery.isError && !adminBlogPostQuery.data)) {
      return (
         <div className="space-y-3">
            <Alert variant="error">
               {isValidPostId ? getErrorMessage(adminBlogPostQuery.error) : 'Đường dẫn bài viết không hợp lệ.'}
            </Alert>
            <Link to="/admin/community" className="text-sm font-semibold text-brand-700">
               Về danh sách bài viết
            </Link>
         </div>
      );
   }
   if (adminBlogPostQuery.isPending || !adminBlogPostQuery.data) {
      return (
         <p role="status" className="text-sm text-ink-600">
            Đang tải bài viết…
         </p>
      );
   }
   return (
      <BlogEditorForm
         key={`${postId}:${reloadCount}`}
         initialPost={adminBlogPostQuery.data}
         onReload={() => void reloadPost()}
      />
   );
}
