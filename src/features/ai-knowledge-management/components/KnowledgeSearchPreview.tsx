import { useMutation, type UseMutationResult } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useState, type FormEvent, type ReactElement } from 'react';
import { searchKnowledgePreview } from '@/api/ai/aiKnowledgeApi';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import TextField from '@/components/ui/TextField';
import { KNOWLEDGE_CATEGORY_LABELS } from '@/lib/ai/knowledgeCategoryLabels';
import { getErrorMessage } from '@/lib/common/apiError';
import type { KnowledgeMatch } from '@/types/ai/aiKnowledge';

interface KnowledgeSearchPreviewProps {
   isEmbeddingAvailable: boolean;
}

const QUERY_MAX_LENGTH: number = 1000;

export function KnowledgeSearchPreview({ isEmbeddingAvailable }: KnowledgeSearchPreviewProps): ReactElement {
   const [query, setQuery] = useState<string>('');
   const [queryError, setQueryError] = useState<string | undefined>(undefined);
   const searchMutation: UseMutationResult<KnowledgeMatch[], unknown, string> = useMutation<
      KnowledgeMatch[],
      unknown,
      string
   >({ mutationFn: searchKnowledgePreview });

   function handleSubmit(formEvent: FormEvent<HTMLFormElement>): void {
      formEvent.preventDefault();
      const trimmedQuery: string = query.trim();
      if (trimmedQuery.length === 0) {
         setQueryError('Vui lòng nhập câu hỏi để thử tìm');
         return;
      }
      setQueryError(undefined);
      searchMutation.mutate(trimmedQuery);
   }

   return (
      <section className="space-y-4 rounded-3xl bg-white p-5 shadow-card ring-1 ring-ink-200/80">
         <div>
            <h2 className="text-base font-bold text-ink-900">Thử tìm tri thức</h2>
            <p className="mt-1 text-sm text-ink-500">
               Nhập câu hỏi như khách hàng để xem trợ lý sẽ đọc những bài nào. Độ khớp càng cao thì bài càng được ưu
               tiên.
            </p>
         </div>
         {!isEmbeddingAvailable && (
            <Alert variant="info">Cần cấu hình model tạo vector ở backend trước khi thử tìm.</Alert>
         )}
         <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0 sm:flex-1">
               <TextField
                  id="knowledge-search-preview"
                  label="Câu hỏi thử"
                  value={query}
                  onChange={setQuery}
                  icon={Search}
                  maxLength={QUERY_MAX_LENGTH}
                  placeholder="Ví dụ: dùng điểm thưởng được tối đa bao nhiêu?"
                  disabled={!isEmbeddingAvailable}
                  error={queryError}
                  clearable
               />
            </div>
            <Button
               type="submit"
               variant="secondary"
               className="shrink-0 self-end"
               disabled={!isEmbeddingAvailable}
               isLoading={searchMutation.isPending}
            >
               Thử tìm
            </Button>
         </form>
         {searchMutation.isError && <Alert variant="error">{getErrorMessage(searchMutation.error)}</Alert>}
         {searchMutation.data && searchMutation.data.length === 0 && (
            <p className="text-sm text-ink-500">Chưa có bài nào có vector để so khớp.</p>
         )}
         {searchMutation.data && searchMutation.data.length > 0 && (
            <ol className="space-y-3">
               {searchMutation.data.map((knowledgeMatch) => (
                  <li key={knowledgeMatch.id} className="rounded-2xl p-3 ring-1 ring-ink-200">
                     <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-700">
                           {Math.round(knowledgeMatch.similarity * 100)}%
                        </span>
                        <span className="text-sm font-bold text-ink-900">{knowledgeMatch.title}</span>
                        <span className="text-xs text-ink-500">
                           {KNOWLEDGE_CATEGORY_LABELS[knowledgeMatch.category]}
                        </span>
                     </div>
                     <p className="mt-1.5 line-clamp-3 text-sm text-ink-600">{knowledgeMatch.content}</p>
                  </li>
               ))}
            </ol>
         )}
      </section>
   );
}

export default KnowledgeSearchPreview;
