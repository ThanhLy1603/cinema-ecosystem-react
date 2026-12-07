import {
   useMutation,
   useQuery,
   useQueryClient,
   type QueryClient,
   type UseMutationResult,
   type UseQueryResult,
} from '@tanstack/react-query';
import { Plus, RefreshCw } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { getAdminAiStatus, listKnowledgeArticles, reindexKnowledgeArticles } from '@/api/ai/aiKnowledgeApi';
import Pagination from '@/components/common/Pagination';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import SelectField from '@/components/ui/SelectField';
import TextField from '@/components/ui/TextField';
import { ADMIN_AI_KNOWLEDGE_KEY, ADMIN_AI_STATUS_KEY } from '@/lib/ai/aiQueryKeys';
import { getErrorMessage } from '@/lib/common/apiError';
import { normalizeSearchText } from '@/lib/common/searchText';
import { useModalParams, type ModalParams } from '@/lib/common/useModalParams';
import type { AdminAiStatus, AdminKnowledgeArticle, KnowledgeReindexResult } from '@/types/ai/aiKnowledge';
import AiStatusPanel from '../components/AiStatusPanel';
import DeleteKnowledgeArticleDialog from '../components/DeleteKnowledgeArticleDialog';
import KnowledgeArticleFormModal from '../components/KnowledgeArticleFormModal';
import KnowledgeArticleTable from '../components/KnowledgeArticleTable';
import KnowledgeSearchPreview from '../components/KnowledgeSearchPreview';
import { KNOWLEDGE_CATEGORY_FILTER_OPTIONS } from '../utils/labels';

const MODAL_PARAM: string = 'modal';
const ARTICLE_ID_PARAM: string = 'articleId';
const CREATE_MODAL: string = 'create';
const PAGE_SIZE: number = 20;

function describeReindexResult(knowledgeReindexResult: KnowledgeReindexResult): string {
   const parts: string[] = [`Đã tạo vector cho ${knowledgeReindexResult.indexedCount} bài`];
   if (knowledgeReindexResult.failedCount > 0) {
      parts.push(`lỗi ${knowledgeReindexResult.failedCount} bài`);
   }
   if (knowledgeReindexResult.remainingCount > 0) {
      parts.push(`còn ${knowledgeReindexResult.remainingCount} bài chờ, bấm Tạo vector lần nữa để tiếp tục`);
   }
   return parts.join(', ');
}

function matchesFilters(
   adminKnowledgeArticle: AdminKnowledgeArticle,
   normalizedKeyword: string,
   categoryFilter: string,
): boolean {
   return (
      (categoryFilter === '' || adminKnowledgeArticle.category === categoryFilter) &&
      normalizeSearchText(`${adminKnowledgeArticle.title} ${adminKnowledgeArticle.content}`).includes(normalizedKeyword)
   );
}

export function AiKnowledgeManagementPage(): ReactElement {
   const [keyword, setKeyword] = useState<string>('');
   const [categoryFilter, setCategoryFilter] = useState<string>('');
   const [page, setPage] = useState<number>(0);
   const [successMessage, setSuccessMessage] = useState<string | null>(null);
   const [pendingDeleteArticle, setPendingDeleteArticle] = useState<AdminKnowledgeArticle | null>(null);
   const queryClient: QueryClient = useQueryClient();
   const modalParams: ModalParams = useModalParams();
   const articlesQuery: UseQueryResult<AdminKnowledgeArticle[]> = useQuery<AdminKnowledgeArticle[]>({
      queryKey: ADMIN_AI_KNOWLEDGE_KEY,
      queryFn: listKnowledgeArticles,
   });
   const statusQuery: UseQueryResult<AdminAiStatus> = useQuery<AdminAiStatus>({
      queryKey: ADMIN_AI_STATUS_KEY,
      queryFn: getAdminAiStatus,
   });
   const reindexMutation: UseMutationResult<KnowledgeReindexResult, unknown, void> = useMutation<
      KnowledgeReindexResult,
      unknown,
      void
   >({
      mutationFn: reindexKnowledgeArticles,
      onSuccess: (knowledgeReindexResult): void => {
         setSuccessMessage(describeReindexResult(knowledgeReindexResult));
         refreshKnowledge();
      },
   });

   const adminKnowledgeArticles: AdminKnowledgeArticle[] = articlesQuery.data ?? [];
   const normalizedKeyword: string = normalizeSearchText(keyword);
   const matchedArticles: AdminKnowledgeArticle[] = adminKnowledgeArticles.filter((adminKnowledgeArticle) =>
      matchesFilters(adminKnowledgeArticle, normalizedKeyword, categoryFilter),
   );
   const totalPages: number = Math.ceil(matchedArticles.length / PAGE_SIZE);
   const currentPage: number = Math.min(page, Math.max(totalPages - 1, 0));
   const visibleArticles: AdminKnowledgeArticle[] = matchedArticles.slice(
      currentPage * PAGE_SIZE,
      (currentPage + 1) * PAGE_SIZE,
   );
   const editingArticleId: number | null = modalParams.getId(ARTICLE_ID_PARAM);
   const editingArticle: AdminKnowledgeArticle | null =
      adminKnowledgeArticles.find((adminKnowledgeArticle) => adminKnowledgeArticle.id === editingArticleId) ?? null;
   const isCreating: boolean = modalParams.getText(MODAL_PARAM) === CREATE_MODAL;
   const isEmbeddingAvailable: boolean = statusQuery.data?.embeddingAvailable ?? false;

   function refreshKnowledge(): void {
      void queryClient.invalidateQueries({ queryKey: ADMIN_AI_KNOWLEDGE_KEY });
      void queryClient.invalidateQueries({ queryKey: ADMIN_AI_STATUS_KEY });
   }

   function handleCreate(): void {
      setSuccessMessage(null);
      modalParams.openModal(MODAL_PARAM, CREATE_MODAL);
   }

   function handleEdit(adminKnowledgeArticle: AdminKnowledgeArticle): void {
      setSuccessMessage(null);
      modalParams.openModal(ARTICLE_ID_PARAM, adminKnowledgeArticle.id);
   }

   function handleCloseForm(): void {
      modalParams.closeModal(MODAL_PARAM, ARTICLE_ID_PARAM);
   }

   function handleSaved(message: string): void {
      handleCloseForm();
      setSuccessMessage(message);
      refreshKnowledge();
   }

   function handleDeleted(): void {
      setPendingDeleteArticle(null);
      setSuccessMessage('Đã xóa bài tri thức');
      refreshKnowledge();
   }

   function handleKeywordChange(nextKeyword: string): void {
      setKeyword(nextKeyword);
      setPage(0);
   }

   function handleCategoryChange(nextCategoryFilter: string): void {
      setCategoryFilter(nextCategoryFilter);
      setPage(0);
   }

   return (
      <div className="w-full max-w-7xl space-y-6">
         <header className="flex flex-wrap items-center justify-between gap-4">
            <div>
               <h1 className="text-2xl font-bold text-ink-900">Trợ lý AI</h1>
               <p className="mt-1 text-sm text-ink-500">
                  Quản lý cơ sở tri thức mà trợ lý ảo dùng để trả lời khách về chính sách, đặt vé và điểm thưởng.
               </p>
            </div>
            <div className="flex flex-wrap gap-3">
               <Button
                  variant="secondary"
                  disabled={!isEmbeddingAvailable}
                  isLoading={reindexMutation.isPending}
                  icon={<RefreshCw className="size-4" aria-hidden="true" />}
                  onClick={(): void => {
                     setSuccessMessage(null);
                     reindexMutation.mutate();
                  }}
               >
                  Tạo vector
               </Button>
               <Button onClick={handleCreate} icon={<Plus className="size-4" aria-hidden="true" />}>
                  Thêm bài tri thức
               </Button>
            </div>
         </header>

         {statusQuery.data && <AiStatusPanel adminAiStatus={statusQuery.data} />}
         {statusQuery.isError && <Alert variant="error">{getErrorMessage(statusQuery.error)}</Alert>}
         {statusQuery.data && !statusQuery.data.chatAvailable && (
            <Alert variant="info">
               Trợ lý chưa hiện trên trang khách vì backend chưa có khóa API của model AI. Xem hướng dẫn cấu hình trong
               config/application.example.yml của backend.
            </Alert>
         )}
         {successMessage && <Alert variant="success">{successMessage}</Alert>}
         {reindexMutation.isError && <Alert variant="error">{getErrorMessage(reindexMutation.error)}</Alert>}
         {articlesQuery.isError && <Alert variant="error">{getErrorMessage(articlesQuery.error)}</Alert>}

         <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_16rem]">
            <TextField
               id="knowledge-keyword"
               label="Tìm kiếm"
               value={keyword}
               onChange={handleKeywordChange}
               placeholder="Tiêu đề hoặc nội dung"
               clearable
            />
            <SelectField
               id="knowledge-category-filter"
               label="Nhóm tri thức"
               value={categoryFilter}
               onChange={handleCategoryChange}
               options={KNOWLEDGE_CATEGORY_FILTER_OPTIONS}
            />
         </div>

         {articlesQuery.isPending && <p className="text-sm text-ink-500">Đang tải cơ sở tri thức...</p>}
         {articlesQuery.data && matchedArticles.length === 0 && (
            <p className="rounded-3xl bg-white p-8 text-center text-sm text-ink-500 shadow-card ring-1 ring-ink-200/80">
               {adminKnowledgeArticles.length === 0 ? 'Chưa có bài tri thức nào.' : 'Không có bài nào khớp bộ lọc.'}
            </p>
         )}
         {visibleArticles.length > 0 && (
            <>
               <KnowledgeArticleTable
                  adminKnowledgeArticles={visibleArticles}
                  onEdit={handleEdit}
                  onDelete={(adminKnowledgeArticle): void => {
                     setSuccessMessage(null);
                     setPendingDeleteArticle(adminKnowledgeArticle);
                  }}
               />
               <Pagination
                  page={currentPage}
                  totalPages={totalPages}
                  totalElements={matchedArticles.length}
                  onPageChange={setPage}
               />
            </>
         )}

         <KnowledgeSearchPreview isEmbeddingAvailable={isEmbeddingAvailable} />

         {(isCreating || editingArticle !== null) && (
            <KnowledgeArticleFormModal
               key={editingArticle?.id ?? CREATE_MODAL}
               adminKnowledgeArticle={editingArticle}
               onSaved={handleSaved}
               onClose={handleCloseForm}
            />
         )}

         {pendingDeleteArticle && (
            <DeleteKnowledgeArticleDialog
               adminKnowledgeArticle={pendingDeleteArticle}
               onClose={() => setPendingDeleteArticle(null)}
               onDeleted={handleDeleted}
            />
         )}
      </div>
   );
}

export default AiKnowledgeManagementPage;
