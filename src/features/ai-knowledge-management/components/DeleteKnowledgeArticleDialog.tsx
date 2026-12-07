import { useMutation, type UseMutationResult } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import type { ReactElement } from 'react';
import { deleteKnowledgeArticle } from '@/api/ai/aiKnowledgeApi';
import Modal from '@/components/common/Modal';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import { getErrorMessage } from '@/lib/common/apiError';
import type { AdminKnowledgeArticle } from '@/types/ai/aiKnowledge';

interface DeleteKnowledgeArticleDialogProps {
   adminKnowledgeArticle: AdminKnowledgeArticle;
   onClose: () => void;
   onDeleted: () => void;
}

export function DeleteKnowledgeArticleDialog({
   adminKnowledgeArticle,
   onClose,
   onDeleted,
}: DeleteKnowledgeArticleDialogProps): ReactElement {
   const deleteMutation: UseMutationResult<void, unknown, void> = useMutation<void, unknown, void>({
      mutationFn: () => deleteKnowledgeArticle(adminKnowledgeArticle.id),
      onSuccess: onDeleted,
   });

   return (
      <Modal
         title="Xóa bài tri thức?"
         onClose={onClose}
         isDismissDisabled={deleteMutation.isPending}
         closeOnBackdrop
         showCloseButton={false}
         hideTitle
      >
         <div className="space-y-3 text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-full bg-danger-100 text-danger-600">
               <Trash2 className="size-6" aria-hidden="true" />
            </span>
            <h3 aria-hidden="true" className="text-sm font-bold text-ink-900">
               Xóa bài tri thức?
            </h3>
            <p className="text-sm leading-relaxed text-ink-500">
               Bài <strong className="text-ink-900">{adminKnowledgeArticle.title}</strong> sẽ bị xóa vĩnh viễn và trợ lý
               không dùng nội dung này nữa. Muốn ngừng dùng tạm thời thì chuyển trạng thái sang Tạm ẩn.
            </p>
            {deleteMutation.isError && <Alert variant="error">{getErrorMessage(deleteMutation.error)}</Alert>}
            <div className="flex justify-center gap-2 pt-2">
               <Button variant="secondary" className="flex-1" disabled={deleteMutation.isPending} onClick={onClose}>
                  Hủy
               </Button>
               <Button
                  variant="destructive"
                  className="flex-1"
                  isLoading={deleteMutation.isPending}
                  onClick={() => deleteMutation.mutate()}
               >
                  Xóa bài
               </Button>
            </div>
         </div>
      </Modal>
   );
}

export default DeleteKnowledgeArticleDialog;
