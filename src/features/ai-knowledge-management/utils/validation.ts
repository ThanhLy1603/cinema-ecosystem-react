import { validateRequiredSelection, validateRequiredText } from '@/lib/common/formValidation';
import type { AdminKnowledgeArticle, KnowledgeArticleRequest } from '@/types/ai/aiKnowledge';
import { ACTIVE_VALUE, HIDDEN_VALUE, isKnowledgeCategory } from './labels';

export const TITLE_MAX_LENGTH: number = 255;
export const CONTENT_MAX_LENGTH: number = 6000;

export interface KnowledgeFormValues {
   category: string;
   title: string;
   content: string;
   activeState: string;
}

export interface KnowledgeFormErrors {
   category?: string;
   title?: string;
   content?: string;
   activeState?: string;
}

export function buildKnowledgeFormValues(adminKnowledgeArticle: AdminKnowledgeArticle | null): KnowledgeFormValues {
   return {
      category: adminKnowledgeArticle?.category ?? '',
      title: adminKnowledgeArticle?.title ?? '',
      content: adminKnowledgeArticle?.content ?? '',
      activeState: adminKnowledgeArticle && !adminKnowledgeArticle.active ? HIDDEN_VALUE : ACTIVE_VALUE,
   };
}

export function validateKnowledgeForm(knowledgeFormValues: KnowledgeFormValues): KnowledgeFormErrors {
   return {
      category: validateRequiredSelection(knowledgeFormValues.category, 'Vui lòng chọn nhóm tri thức'),
      title: validateRequiredText(knowledgeFormValues.title, 'Vui lòng nhập tiêu đề', TITLE_MAX_LENGTH),
      content: validateRequiredText(knowledgeFormValues.content, 'Vui lòng nhập nội dung', CONTENT_MAX_LENGTH),
      activeState: validateRequiredSelection(knowledgeFormValues.activeState, 'Vui lòng chọn trạng thái'),
   };
}

export function hasKnowledgeFormErrors(knowledgeFormErrors: KnowledgeFormErrors): boolean {
   return Object.values(knowledgeFormErrors).some((errorMessage) => errorMessage !== undefined);
}

export function buildKnowledgeArticleRequest(
   knowledgeFormValues: KnowledgeFormValues,
   adminKnowledgeArticle: AdminKnowledgeArticle | null,
): KnowledgeArticleRequest | null {
   if (!isKnowledgeCategory(knowledgeFormValues.category)) {
      return null;
   }
   return {
      category: knowledgeFormValues.category,
      title: knowledgeFormValues.title.trim(),
      content: knowledgeFormValues.content.trim(),
      active: knowledgeFormValues.activeState === ACTIVE_VALUE,
      version: adminKnowledgeArticle?.version ?? null,
   };
}
