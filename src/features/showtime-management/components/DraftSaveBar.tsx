import { Save, Trash2 } from 'lucide-react';
import type { ReactElement } from 'react';
import Button from '@/components/ui/Button';
import { DRAFT_ISSUE_LABELS, type DraftIssue, type ShowtimeDraftView } from '../utils/draftViews';

interface DraftSaveBarProps {
   showtimeDraftViews: ShowtimeDraftView[];
   sendableCount: number;
   maximumCount: number;
   isSaving: boolean;
   onClear: () => void;
   onSave: () => void;
}

const DRAFT_ISSUES: DraftIssue[] = ['OVERLAP', 'PAST', 'MISSING_PRICE'];

export function DraftSaveBar({
   showtimeDraftViews,
   sendableCount,
   maximumCount,
   isSaving,
   onClear,
   onSave,
}: DraftSaveBarProps): ReactElement {
   const isOverLimit: boolean = sendableCount > maximumCount;

   function countIssue(draftIssue: DraftIssue): number {
      return showtimeDraftViews.filter((showtimeDraftView) => showtimeDraftView.draftIssue === draftIssue).length;
   }

   return (
      <div className="sticky bottom-4 z-30 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white px-5 py-3 shadow-soft ring-1 ring-ink-200">
         <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink-800" aria-live="polite">
            <span>{showtimeDraftViews.length} suất nháp</span>
            {DRAFT_ISSUES.filter((draftIssue) => countIssue(draftIssue) > 0).map((draftIssue) => (
               <span key={draftIssue} className="rounded-full bg-danger-50 px-2.5 py-0.5 text-xs text-danger-700">
                  {countIssue(draftIssue)} {DRAFT_ISSUE_LABELS[draftIssue].toLowerCase()}
               </span>
            ))}
            {isOverLimit && (
               <span className="text-xs text-danger-700">Mỗi lượt chỉ lưu tối đa {maximumCount} suất</span>
            )}
         </div>
         <div className="flex flex-wrap gap-3">
            <Button
               variant="secondary"
               icon={<Trash2 className="size-4" aria-hidden="true" />}
               disabled={showtimeDraftViews.length === 0 || isSaving}
               onClick={onClear}
            >
               Bỏ hết nháp
            </Button>
            <Button
               icon={<Save className="size-4" aria-hidden="true" />}
               isLoading={isSaving}
               disabled={sendableCount === 0 || isOverLimit}
               onClick={onSave}
            >
               Lưu {sendableCount} suất
            </Button>
         </div>
      </div>
   );
}

export default DraftSaveBar;
