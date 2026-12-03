import { useMutation } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState, type FormEvent, type ReactElement } from 'react';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import TextAreaField from '@/components/ui/TextAreaField';
import { getErrorCode, getErrorMessage, getFieldErrors } from '@/lib/common/apiError';
import type { DiscussionCommentRequest } from '@/types/community/discussionComment';

interface DiscussionCommentFormProps {
   addComment: (discussionCommentRequest: DiscussionCommentRequest) => Promise<void>;
   parentId?: number;
   replyToName?: string;
   onCancel?: () => void;
   onSubmitted: () => Promise<void>;
   onParentUnavailable: () => void;
}

const MAX_COMMENT_LENGTH: number = 2000;

export default function DiscussionCommentForm({
   addComment,
   parentId,
   replyToName,
   onCancel,
   onSubmitted,
   onParentUnavailable,
}: DiscussionCommentFormProps): ReactElement {
   const contentId: string = useId();
   const [content, setContent] = useState<string>('');
   const [wasSubmitted, setWasSubmitted] = useState<boolean>(false);
   const attemptRef = useRef<DiscussionCommentRequest | null>(null);
   const commentMutation = useMutation({
      mutationFn: addComment,
      async onSuccess(): Promise<void> {
         attemptRef.current = null;
         setContent('');
         setWasSubmitted(false);
         await onSubmitted();
      },
      onError(error): void {
         if (getErrorCode(error)?.endsWith('_COMMENT_PARENT_UNAVAILABLE')) {
            onParentUnavailable();
         }
      },
   });

   useEffect((): void => {
      if (replyToName) {
         document.getElementById(contentId)?.focus();
      }
   }, [contentId, replyToName]);

   const fieldErrors: Record<string, string> = getFieldErrors(commentMutation.error);
   const contentError: string | undefined =
      wasSubmitted && !content.trim() ? 'Vui lòng nhập bình luận.' : fieldErrors.content;

   function submitComment(formEvent: FormEvent<HTMLFormElement>): void {
      formEvent.preventDefault();
      setWasSubmitted(true);
      const nextContent: string = content.trim();
      if (commentMutation.isPending || !nextContent || content.length > MAX_COMMENT_LENGTH) {
         return;
      }
      const discussionCommentRequest: DiscussionCommentRequest =
         attemptRef.current?.content === nextContent && attemptRef.current?.parentId === parentId
            ? attemptRef.current
            : { requestId: crypto.randomUUID(), parentId, content: nextContent };
      attemptRef.current = discussionCommentRequest;
      commentMutation.mutate(discussionCommentRequest);
   }

   return (
      <form onSubmit={submitComment} className="space-y-3">
         <TextAreaField
            id={contentId}
            label={replyToName ? `Trả lời ${replyToName}` : 'Viết bình luận'}
            value={content}
            onChange={(value): void => {
               setContent(value);
               commentMutation.reset();
            }}
            rows={3}
            maxLength={MAX_COMMENT_LENGTH}
            hint={`${content.length.toLocaleString('vi-VN')}/${MAX_COMMENT_LENGTH.toLocaleString('vi-VN')} ký tự`}
            disabled={commentMutation.isPending}
            error={contentError}
         />
         {commentMutation.isError && !fieldErrors.content && (
            <Alert variant="error">{getErrorMessage(commentMutation.error)}</Alert>
         )}
         <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" isLoading={commentMutation.isPending}>
               {replyToName ? 'Gửi trả lời' : 'Gửi bình luận'}
            </Button>
            {onCancel && (
               <Button variant="secondary" size="sm" disabled={commentMutation.isPending} onClick={onCancel}>
                  Hủy
               </Button>
            )}
         </div>
      </form>
   );
}
