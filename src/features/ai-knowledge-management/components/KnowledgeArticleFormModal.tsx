import { useMutation, type UseMutationResult } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { useState, type FormEvent, type ReactElement } from 'react';
import { createKnowledgeArticle, updateKnowledgeArticle, type SavedKnowledgeArticle } from '@/api/ai/aiKnowledgeApi';
import Modal from '@/components/common/Modal';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import SelectField from '@/components/ui/SelectField';
import TextAreaField from '@/components/ui/TextAreaField';
import TextField from '@/components/ui/TextField';
import { getErrorCode, getErrorMessage, getFieldErrors } from '@/lib/common/apiError';
import type { AdminKnowledgeArticle, KnowledgeArticleRequest } from '@/types/ai/aiKnowledge';
import { KNOWLEDGE_ACTIVE_OPTIONS, KNOWLEDGE_CATEGORY_OPTIONS } from '../utils/labels';
import {
   buildKnowledgeArticleRequest,
   buildKnowledgeFormValues,
   CONTENT_MAX_LENGTH,
   hasKnowledgeFormErrors,
   TITLE_MAX_LENGTH,
   validateKnowledgeForm,
   type KnowledgeFormErrors,
   type KnowledgeFormValues,
} from '../utils/validation';

interface KnowledgeArticleFormModalProps {
   adminKnowledgeArticle: AdminKnowledgeArticle | null;
   onSaved: (message: string) => void;
   onClose: () => void;
}

const TITLE_EXISTS_ERROR_CODE: string = 'KNOWLEDGE_TITLE_EXISTS';

export function KnowledgeArticleFormModal({
   adminKnowledgeArticle,
   onSaved,
   onClose,
}: KnowledgeArticleFormModalProps): ReactElement {
   const [knowledgeFormValues, setKnowledgeFormValues] = useState<KnowledgeFormValues>(() =>
      buildKnowledgeFormValues(adminKnowledgeArticle),
   );
   const [knowledgeFormErrors, setKnowledgeFormErrors] = useState<KnowledgeFormErrors>({});
   const formIdPrefix: string = `knowledge-${adminKnowledgeArticle?.id ?? 'new'}`;

   const saveMutation: UseMutationResult<SavedKnowledgeArticle, unknown, KnowledgeArticleRequest> = useMutation<
      SavedKnowledgeArticle,
      unknown,
      KnowledgeArticleRequest
   >({
      mutationFn: (knowledgeArticleRequest) =>
         adminKnowledgeArticle
            ? updateKnowledgeArticle(adminKnowledgeArticle.id, knowledgeArticleRequest)
            : createKnowledgeArticle(knowledgeArticleRequest),
      onSuccess: (savedKnowledgeArticle) => onSaved(savedKnowledgeArticle.message),
   });

   const serverFieldErrors: Record<string, string> = saveMutation.isError ? getFieldErrors(saveMutation.error) : {};
   const isTitleTaken: boolean = saveMutation.isError && getErrorCode(saveMutation.error) === TITLE_EXISTS_ERROR_CODE;
   const hasServerFieldError: boolean = isTitleTaken || Object.keys(serverFieldErrors).length > 0;

   function updateField(fieldName: keyof KnowledgeFormValues, value: string): void {
      setKnowledgeFormValues((previousKnowledgeFormValues) => ({ ...previousKnowledgeFormValues, [fieldName]: value }));
      setKnowledgeFormErrors((previousKnowledgeFormErrors) => ({
         ...previousKnowledgeFormErrors,
         [fieldName]: undefined,
      }));
   }

   function handleSubmit(formEvent: FormEvent<HTMLFormElement>): void {
      formEvent.preventDefault();
      saveMutation.reset();
      const nextKnowledgeFormErrors: KnowledgeFormErrors = validateKnowledgeForm(knowledgeFormValues);
      setKnowledgeFormErrors(nextKnowledgeFormErrors);
      if (hasKnowledgeFormErrors(nextKnowledgeFormErrors)) {
         return;
      }
      const knowledgeArticleRequest: KnowledgeArticleRequest | null = buildKnowledgeArticleRequest(
         knowledgeFormValues,
         adminKnowledgeArticle,
      );
      if (knowledgeArticleRequest) {
         saveMutation.mutate(knowledgeArticleRequest);
      }
   }

   return (
      <Modal
         title={adminKnowledgeArticle ? 'Sửa bài tri thức' : 'Thêm bài tri thức'}
         onClose={onClose}
         isDismissDisabled={saveMutation.isPending}
         size="lg"
      >
         <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {saveMutation.isError && !hasServerFieldError && (
               <Alert variant="error">{getErrorMessage(saveMutation.error)}</Alert>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
               <SelectField
                  id={`${formIdPrefix}-category`}
                  label="Nhóm tri thức"
                  value={knowledgeFormValues.category}
                  onChange={(category) => updateField('category', category)}
                  options={KNOWLEDGE_CATEGORY_OPTIONS}
                  error={knowledgeFormErrors.category ?? serverFieldErrors.category}
               />
               <SelectField
                  id={`${formIdPrefix}-active`}
                  label="Trạng thái"
                  value={knowledgeFormValues.activeState}
                  onChange={(activeState) => updateField('activeState', activeState)}
                  options={KNOWLEDGE_ACTIVE_OPTIONS}
                  error={knowledgeFormErrors.activeState ?? serverFieldErrors.active}
               />
            </div>
            <TextField
               id={`${formIdPrefix}-title`}
               expandable
               label="Tiêu đề"
               value={knowledgeFormValues.title}
               onChange={(title) => updateField('title', title)}
               maxLength={TITLE_MAX_LENGTH}
               placeholder="Ví dụ: Thời gian giữ ghế khi đặt vé online"
               error={
                  knowledgeFormErrors.title ??
                  serverFieldErrors.title ??
                  (isTitleTaken ? getErrorMessage(saveMutation.error) : undefined)
               }
            />
            <TextAreaField
               id={`${formIdPrefix}-content`}
               label="Nội dung"
               value={knowledgeFormValues.content}
               onChange={(content) => updateField('content', content)}
               rows={10}
               maxLength={CONTENT_MAX_LENGTH}
               hint="Viết đúng sự thật, đủ con số và điều kiện. Trợ lý chỉ trả lời dựa trên nội dung này."
               error={knowledgeFormErrors.content ?? serverFieldErrors.content}
            />
            <div className="flex flex-wrap justify-end gap-3">
               <Button variant="secondary" disabled={saveMutation.isPending} onClick={onClose}>
                  Hủy
               </Button>
               <Button
                  type="submit"
                  isLoading={saveMutation.isPending}
                  icon={<Save className="size-4" aria-hidden="true" />}
               >
                  {adminKnowledgeArticle ? 'Lưu thay đổi' : 'Thêm bài tri thức'}
               </Button>
            </div>
         </form>
      </Modal>
   );
}

export default KnowledgeArticleFormModal;
