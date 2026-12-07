import { Pencil, Trash2 } from 'lucide-react';
import type { ReactElement } from 'react';
import Button from '@/components/ui/Button';
import { KNOWLEDGE_CATEGORY_LABELS } from '@/lib/ai/knowledgeCategoryLabels';
import { formatDisplayDate, toVietnamDate } from '@/lib/common/vietnamTime';
import type { AdminKnowledgeArticle } from '@/types/ai/aiKnowledge';
import KnowledgeIndexBadge from './KnowledgeIndexBadge';

interface KnowledgeArticleTableProps {
   adminKnowledgeArticles: AdminKnowledgeArticle[];
   onEdit: (adminKnowledgeArticle: AdminKnowledgeArticle) => void;
   onDelete: (adminKnowledgeArticle: AdminKnowledgeArticle) => void;
}

export function KnowledgeArticleTable({
   adminKnowledgeArticles,
   onEdit,
   onDelete,
}: KnowledgeArticleTableProps): ReactElement {
   return (
      <div className="overflow-x-auto rounded-3xl bg-white shadow-card ring-1 ring-ink-200/80">
         <table className="w-full min-w-[880px] table-fixed text-sm">
            <thead className="border-b border-ink-100 bg-ink-50/80 text-xs text-ink-500">
               <tr>
                  <th data-align="left" scope="col" className="w-[30%] px-4 py-3 font-semibold">
                     Tiêu đề và nội dung
                  </th>
                  <th scope="col" className="w-[14%] px-4 py-3 font-semibold">
                     Nhóm
                  </th>
                  <th scope="col" className="w-[13%] px-4 py-3 font-semibold">
                     Trạng thái
                  </th>
                  <th scope="col" className="w-[14%] px-4 py-3 font-semibold">
                     Vector tìm kiếm
                  </th>
                  <th scope="col" className="w-[11%] px-4 py-3 font-semibold">
                     Cập nhật
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold"></th>
               </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
               {adminKnowledgeArticles.map((adminKnowledgeArticle) => (
                  <tr key={adminKnowledgeArticle.id} className="align-top hover:bg-ink-50/60">
                     <th data-align="left" scope="row" className="px-4 py-3 font-normal">
                        <span className="block font-bold text-ink-900">{adminKnowledgeArticle.title}</span>
                        <span className="mt-1 line-clamp-2 text-sm text-ink-600">{adminKnowledgeArticle.content}</span>
                     </th>
                     <td className="px-4 py-3 text-ink-700">
                        {KNOWLEDGE_CATEGORY_LABELS[adminKnowledgeArticle.category]}
                     </td>
                     <td className="px-4 py-3">
                        <span
                           className={
                              adminKnowledgeArticle.active
                                 ? 'inline-block rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700 ring-1 ring-brand-200'
                                 : 'inline-block rounded-full bg-ink-100 px-3 py-1 text-xs font-bold text-ink-600 ring-1 ring-ink-200'
                           }
                        >
                           {adminKnowledgeArticle.active ? 'Đang dùng' : 'Tạm ẩn'}
                        </span>
                     </td>
                     <td className="px-4 py-3">
                        <KnowledgeIndexBadge knowledgeIndexState={adminKnowledgeArticle.indexState} />
                     </td>
                     <td className="px-4 py-3 text-ink-700">
                        {formatDisplayDate(toVietnamDate(adminKnowledgeArticle.updatedAt))}
                     </td>
                     <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center justify-center gap-2">
                           <Button
                              variant="edit"
                              className="h-9 px-3"
                              aria-label={`Sửa bài ${adminKnowledgeArticle.title}`}
                              icon={<Pencil className="size-4" aria-hidden="true" />}
                              onClick={() => onEdit(adminKnowledgeArticle)}
                           >
                              Sửa
                           </Button>
                           <Button
                              variant="remove"
                              className="h-9 px-3"
                              aria-label={`Xóa bài ${adminKnowledgeArticle.title}`}
                              icon={<Trash2 className="size-4" aria-hidden="true" />}
                              onClick={() => onDelete(adminKnowledgeArticle)}
                           >
                              Xóa
                           </Button>
                        </div>
                     </td>
                  </tr>
               ))}
            </tbody>
         </table>
      </div>
   );
}

export default KnowledgeArticleTable;
