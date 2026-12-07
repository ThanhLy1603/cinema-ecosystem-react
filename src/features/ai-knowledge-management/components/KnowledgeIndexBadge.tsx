import type { ReactElement } from 'react';
import { cn } from '@/lib/common/utils';
import type { KnowledgeIndexState } from '@/types/ai/aiKnowledge';
import { KNOWLEDGE_INDEX_STATE_CLASSES, KNOWLEDGE_INDEX_STATE_LABELS } from '../utils/labels';

interface KnowledgeIndexBadgeProps {
   knowledgeIndexState: KnowledgeIndexState;
}

export function KnowledgeIndexBadge({ knowledgeIndexState }: KnowledgeIndexBadgeProps): ReactElement {
   return (
      <span
         className={cn(
            'inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ring-1',
            KNOWLEDGE_INDEX_STATE_CLASSES[knowledgeIndexState],
         )}
      >
         {KNOWLEDGE_INDEX_STATE_LABELS[knowledgeIndexState]}
      </span>
   );
}

export default KnowledgeIndexBadge;
