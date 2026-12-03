import { useQuery, useQueryClient, type QueryClient, type UseQueryResult } from '@tanstack/react-query';
import { CornerDownRight, MessageCircle } from 'lucide-react';
import { useEffect, useRef, useState, type ReactElement } from 'react';
import { useLocation } from 'react-router-dom';
import Pagination from '@/components/common/Pagination';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import LinkButton from '@/components/ui/LinkButton';
import { getErrorMessage } from '@/lib/common/apiError';
import { cn } from '@/lib/common/utils';
import { formatDisplayDate, toVietnamDate } from '@/lib/common/vietnamTime';
import { useAuthStore } from '@/stores/useAuthStore';
import type { PageResponse } from '@/types/common/api';
import type {
   DiscussionComment,
   DiscussionCommentRequest,
   DiscussionCommentThread,
} from '@/types/community/discussionComment';
import DiscussionCommentForm from './DiscussionCommentForm';

const PAGE_SIZE: number = 8;

interface CommentThreadProps {
   discussionCommentThread: DiscussionCommentThread;
   addComment: (discussionCommentRequest: DiscussionCommentRequest) => Promise<void>;
   canReply: boolean;
   replyToId: number | null;
   onReply: (commentId: number | null) => void;
   onReplySubmitted: (commentId: number) => Promise<void>;
   onParentUnavailable: () => void;
}

function CommentThread({
   discussionCommentThread,
   addComment,
   canReply,
   replyToId,
   onReply,
   onReplySubmitted,
   onParentUnavailable,
}: CommentThreadProps): ReactElement {
   const commentsById: Map<number, DiscussionComment> = new Map(
      discussionCommentThread.comments.map((discussionComment) => [discussionComment.id, discussionComment]),
   );

   return (
      <ol className="space-y-3 rounded-xl border border-ink-200 bg-white p-3 sm:p-4" aria-label="Nhánh bình luận">
         {discussionCommentThread.comments.map((discussionComment) => {
            const { id, parentId, hidden, createdAt, content, depth } = discussionComment;
            const parent: DiscussionComment | undefined = parentId == null ? undefined : commentsById.get(parentId);
            const authorName: string = discussionComment.authorName || 'Thành viên';
            const isReplying: boolean = canReply && !hidden && replyToId === id;

            return (
               <li
                  key={id}
                  style={{ marginInlineStart: `${Math.min(depth, 3) * 0.75}rem` }}
                  className={cn(depth > 0 && 'border-s-2 border-brand-100 ps-3')}
               >
                  <article
                     className={cn(
                        'space-y-2 rounded-lg p-3',
                        hidden ? 'bg-ink-50 text-ink-600' : 'bg-white text-ink-900',
                     )}
                  >
                     {parent && (
                        <p className="wrap-anywhere flex items-start gap-1.5 text-xs text-ink-600">
                           <CornerDownRight className="size-3.5 shrink-0" aria-hidden="true" />
                           {parent.hidden
                              ? 'Trả lời bình luận đã được ẩn'
                              : `Trả lời ${parent.authorName || 'Thành viên'}`}
                        </p>
                     )}
                     {hidden ? (
                        <p className="text-sm italic">Bình luận này đã được ẩn.</p>
                     ) : (
                        <>
                           <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                              <p className="wrap-anywhere text-sm font-bold">{authorName}</p>
                              {createdAt && (
                                 <time className="text-xs text-ink-600" dateTime={createdAt}>
                                    {formatDisplayDate(toVietnamDate(createdAt))}
                                 </time>
                              )}
                           </div>
                           <p className="wrap-anywhere whitespace-pre-wrap text-sm leading-relaxed">{content}</p>
                           {canReply && (
                              <button
                                 type="button"
                                 aria-expanded={isReplying}
                                 className="rounded-sm text-sm font-semibold text-brand-700 hover:underline"
                                 onClick={() => onReply(isReplying ? null : id)}
                              >
                                 Trả lời
                              </button>
                           )}
                        </>
                     )}
                     {isReplying && (
                        <DiscussionCommentForm
                           key={id}
                           addComment={addComment}
                           parentId={id}
                           replyToName={authorName}
                           onCancel={() => onReply(null)}
                           onSubmitted={() => onReplySubmitted(id)}
                           onParentUnavailable={onParentUnavailable}
                        />
                     )}
                  </article>
               </li>
            );
         })}
      </ol>
   );
}

interface DiscussionPanelProps {
   anchorId: string;
   threadKey: readonly (string | number)[];
   loadThreads: (page: number, size: number, signal: AbortSignal) => Promise<PageResponse<DiscussionCommentThread>>;
   addComment: (discussionCommentRequest: DiscussionCommentRequest) => Promise<void>;
   replyToName?: string;
}

export default function DiscussionPanel({
   anchorId,
   threadKey,
   loadThreads,
   addComment,
   replyToName,
}: DiscussionPanelProps): ReactElement {
   const anchorHash: string = `#${anchorId}`;
   const Heading = replyToName ? 'h4' : 'h2';
   const queryClient: QueryClient = useQueryClient();
   const location = useLocation();
   const isAuthLoading: boolean = useAuthStore((authState) => authState.isLoading);
   const userId: number | null = useAuthStore((authState) => authState.user?.id ?? null);
   const sectionRef = useRef<HTMLElement>(null);
   const commentsRef = useRef<HTMLDivElement>(null);
   const [page, setPage] = useState<number>(0);
   const [reply, setReply] = useState<{ commentId: number; userId: number } | null>(null);
   const [notice, setNotice] = useState<{ message: string; variant: 'success' | 'error' } | null>(null);
   const canComment: boolean = !isAuthLoading && userId !== null;
   const threadsQuery: UseQueryResult<PageResponse<DiscussionCommentThread>> = useQuery({
      queryKey: [...threadKey, page],
      queryFn: ({ signal }) => loadThreads(page, PAGE_SIZE, signal),
      staleTime: 0,
   });
   const threadsPage: PageResponse<DiscussionCommentThread> | undefined = threadsQuery.data;

   useEffect((): (() => void) | undefined => {
      if (location.hash !== anchorHash) {
         return;
      }
      const frame: number = window.requestAnimationFrame((): void => {
         sectionRef.current?.focus({ preventScroll: true });
         sectionRef.current?.scrollIntoView({ block: 'start' });
      });
      return () => window.cancelAnimationFrame(frame);
   }, [anchorHash, location.hash, location.key]);

   function changePage(nextPage: number): void {
      setPage(nextPage);
      setReply(null);
      setNotice(null);
      commentsRef.current?.scrollIntoView({ block: 'start' });
   }

   function openReply(commentId: number | null): void {
      setReply(commentId !== null && userId !== null ? { commentId, userId } : null);
      setNotice(null);
   }

   async function refreshAfterSubmit(parentId?: number): Promise<void> {
      if (parentId === undefined) {
         setPage(0);
         if (page !== 0) {
            setReply(null);
         }
      } else {
         setReply((previousReply) =>
            previousReply?.commentId === parentId && previousReply.userId === userId ? null : previousReply,
         );
      }
      setNotice({
         message: parentId === undefined && !replyToName ? 'Đã gửi bình luận.' : 'Đã gửi trả lời.',
         variant: 'success',
      });
      await queryClient.invalidateQueries({ queryKey: threadKey });
   }

   function refreshUnavailableParent(): void {
      setNotice({ message: 'Bình luận được trả lời không còn khả dụng.', variant: 'error' });
      void queryClient.invalidateQueries({ queryKey: threadKey });
   }

   return (
      <section
         ref={sectionRef}
         id={anchorId}
         tabIndex={-1}
         aria-labelledby={`${anchorId}-heading`}
         className="scroll-mt-28 space-y-4 rounded-2xl border border-ink-200 bg-white/85 p-4 outline-none sm:p-6"
      >
         <div className="flex flex-wrap items-center justify-between gap-2">
            <Heading
               id={`${anchorId}-heading`}
               className={cn(
                  'flex items-center gap-2 font-extrabold text-ink-900',
                  replyToName ? 'text-base' : 'text-2xl',
               )}
            >
               <MessageCircle className="size-5 text-brand-700" aria-hidden="true" />{' '}
               {replyToName ? `Thảo luận về đánh giá của ${replyToName}` : 'Bình luận'}
            </Heading>
            {threadsPage && threadsPage.totalElements > 0 && (
               <span className="text-sm text-ink-600">
                  {threadsPage.totalElements.toLocaleString('vi-VN')} luồng thảo luận
               </span>
            )}
         </div>
         {isAuthLoading ? (
            <p role="status" className="text-sm text-ink-600">
               Đang kiểm tra phiên đăng nhập…
            </p>
         ) : canComment ? (
            <DiscussionCommentForm
               key={userId}
               addComment={addComment}
               replyToName={replyToName}
               onSubmitted={refreshAfterSubmit}
               onParentUnavailable={refreshUnavailableParent}
            />
         ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-ink-50 p-3">
               <p className="text-sm text-ink-700">Đăng nhập để bình luận hoặc trả lời.</p>
               <LinkButton
                  to="/login"
                  size="sm"
                  state={{ from: { pathname: location.pathname, search: location.search, hash: anchorHash } }}
               >
                  Đăng nhập
               </LinkButton>
            </div>
         )}
         {notice && <Alert variant={notice.variant}>{notice.message}</Alert>}
         <div ref={commentsRef} className="scroll-mt-28 space-y-3">
            {threadsQuery.isPending && (
               <p role="status" className="text-sm text-ink-600">
                  Đang tải bình luận…
               </p>
            )}
            {threadsQuery.isError && (
               <div className="space-y-2">
                  <Alert variant="error">{getErrorMessage(threadsQuery.error)}</Alert>
                  <Button variant="secondary" size="sm" onClick={() => void threadsQuery.refetch()}>
                     Thử lại
                  </Button>
               </div>
            )}
            {threadsPage?.totalElements === 0 && (
               <p className="py-2 text-sm text-ink-600">
                  {replyToName ? 'Chưa có phản hồi cho đánh giá này.' : 'Bài viết này chưa có bình luận.'}
               </p>
            )}
            {threadsPage &&
               threadsPage.totalElements > 0 &&
               (threadsPage.content.length === 0 ? (
                  <Button variant="secondary" size="sm" onClick={() => changePage(0)}>
                     Về trang đầu
                  </Button>
               ) : (
                  <>
                     {threadsPage.content.map((discussionCommentThread) => (
                        <CommentThread
                           key={`${userId}:${discussionCommentThread.rootId}`}
                           addComment={addComment}
                           discussionCommentThread={discussionCommentThread}
                           canReply={canComment}
                           replyToId={reply && reply.userId === userId ? reply.commentId : null}
                           onReply={openReply}
                           onReplySubmitted={refreshAfterSubmit}
                           onParentUnavailable={refreshUnavailableParent}
                        />
                     ))}
                     {threadsPage.totalPages > 1 && (
                        <Pagination
                           page={threadsPage.page}
                           totalPages={threadsPage.totalPages}
                           totalElements={threadsPage.totalElements}
                           onPageChange={changePage}
                        />
                     )}
                  </>
               ))}
         </div>
      </section>
   );
}
