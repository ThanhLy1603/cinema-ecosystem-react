import type { ReactElement } from 'react';
import { cn } from '@/lib/common/utils';
import type { AdminAiStatus } from '@/types/ai/aiKnowledge';

interface AiStatusPanelProps {
   adminAiStatus: AdminAiStatus;
}

interface StatusCellProps {
   label: string;
   value: string;
   detail?: string;
   isWarning?: boolean;
}

function StatusCell({ label, value, detail, isWarning = false }: StatusCellProps): ReactElement {
   return (
      <div className="rounded-2xl bg-white p-4 shadow-card ring-1 ring-ink-200/80">
         <p className="text-xs text-ink-500">{label}</p>
         <p className={cn('mt-1 text-lg font-bold', isWarning ? 'text-amber-700' : 'text-ink-900')}>{value}</p>
         {detail && <p className="mt-0.5 break-all text-xs text-ink-500">{detail}</p>}
      </div>
   );
}

export function AiStatusPanel({ adminAiStatus }: AiStatusPanelProps): ReactElement {
   return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
         <StatusCell
            label="Trợ lý chat trên trang khách"
            value={adminAiStatus.chatAvailable ? 'Đang bật' : 'Chưa cấu hình'}
            isWarning={!adminAiStatus.chatAvailable}
         />
         <StatusCell
            label="Model tạo vector"
            value={adminAiStatus.embeddingAvailable ? 'Đang bật' : 'Chưa cấu hình'}
            detail={adminAiStatus.embeddingModel}
            isWarning={!adminAiStatus.embeddingAvailable}
         />
         <StatusCell label="Bài tri thức" value={adminAiStatus.totalArticles.toLocaleString('vi-VN')} />
         <StatusCell
            label="Bài chờ tạo vector"
            value={adminAiStatus.pendingArticles.toLocaleString('vi-VN')}
            isWarning={adminAiStatus.pendingArticles > 0}
         />
      </div>
   );
}

export default AiStatusPanel;
