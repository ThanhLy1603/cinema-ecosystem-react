import type { SelectOption } from '@/components/ui/SelectField';
import { KNOWLEDGE_CATEGORY_LABELS } from '@/lib/ai/knowledgeCategoryLabels';
import type { KnowledgeCategory, KnowledgeIndexState } from '@/types/ai/aiKnowledge';

export const KNOWLEDGE_INDEX_STATE_LABELS: Record<KnowledgeIndexState, string> = {
   INDEXED: 'Đã có vector',
   PENDING: 'Chờ tạo vector',
   OUTDATED: 'Vector cũ',
};

export const KNOWLEDGE_INDEX_STATE_CLASSES: Record<KnowledgeIndexState, string> = {
   INDEXED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
   PENDING: 'bg-amber-50 text-amber-700 ring-amber-200',
   OUTDATED: 'bg-amber-50 text-amber-700 ring-amber-200',
};

export const KNOWLEDGE_CATEGORY_OPTIONS: SelectOption[] = (
   Object.keys(KNOWLEDGE_CATEGORY_LABELS) as KnowledgeCategory[]
).map((knowledgeCategory) => ({ value: knowledgeCategory, label: KNOWLEDGE_CATEGORY_LABELS[knowledgeCategory] }));

export const KNOWLEDGE_CATEGORY_FILTER_OPTIONS: SelectOption[] = [
   { value: '', label: 'Tất cả nhóm' },
   ...KNOWLEDGE_CATEGORY_OPTIONS,
];

export const ACTIVE_VALUE: string = 'ACTIVE';
export const HIDDEN_VALUE: string = 'HIDDEN';

export const KNOWLEDGE_ACTIVE_OPTIONS: SelectOption[] = [
   { value: ACTIVE_VALUE, label: 'Đang dùng cho trợ lý' },
   { value: HIDDEN_VALUE, label: 'Tạm ẩn' },
];

export function isKnowledgeCategory(value: string): value is KnowledgeCategory {
   return value in KNOWLEDGE_CATEGORY_LABELS;
}
