import { LoaderCircle, MessageSquareText, Trash2 } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { cn } from '@/lib/common/utils';
import { formatDayMonth, toVietnamDate, toVietnamTimeOfDay } from '@/lib/common/vietnamTime';
import { useAiChatStore } from '@/stores/useAiChatStore';
import { useAiChatSessions, type AiChatSessionsController } from '../hooks/useAiChatSessions';

interface ChatHistoryViewProps {
   onOpened: () => void;
}

export function ChatHistoryView({ onOpened }: ChatHistoryViewProps): ReactElement {
   const aiChatSessionsController: AiChatSessionsController = useAiChatSessions();
   const currentSessionId: number | null = useAiChatStore((aiChatState) => aiChatState.sessionId);
   const [confirmingSessionId, setConfirmingSessionId] = useState<number | null>(null);
   const isBusy: boolean =
      aiChatSessionsController.openingSessionId !== null || aiChatSessionsController.deletingSessionId !== null;

   function confirmDelete(sessionId: number): void {
      setConfirmingSessionId(null);
      aiChatSessionsController.deleteSession(sessionId);
   }

   if (aiChatSessionsController.isLoading) {
      return (
         <p className="flex items-center gap-2 text-sm text-ink-500">
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Đang tải lịch sử trò chuyện...
         </p>
      );
   }

   return (
      <div className="space-y-3">
         <h3 className="text-sm font-bold text-ink-900">Lịch sử trò chuyện</h3>
         {aiChatSessionsController.errorMessage && (
            <p role="alert" className="text-xs font-medium text-danger-700">
               {aiChatSessionsController.errorMessage}
            </p>
         )}
         {aiChatSessionsController.aiChatSessions.length === 0 ? (
            <p className="text-sm text-ink-500">Chưa có cuộc trò chuyện nào được lưu.</p>
         ) : (
            <ul className="space-y-2">
               {aiChatSessionsController.aiChatSessions.map((aiChatSession) => {
                  const isCurrent: boolean = aiChatSession.id === currentSessionId;
                  const isConfirming: boolean = aiChatSession.id === confirmingSessionId;
                  return (
                     <li
                        key={aiChatSession.id}
                        className={cn(
                           'rounded-lg ring-1 transition-colors',
                           isCurrent ? 'bg-brand-50 ring-brand-300' : 'bg-white ring-ink-200 hover:bg-ink-50',
                        )}
                     >
                        {isConfirming ? (
                           <div className="flex items-center justify-between gap-2 px-3 py-2">
                              <span className="text-xs font-semibold text-ink-800">Xóa cuộc trò chuyện này?</span>
                              <span className="flex shrink-0 gap-1.5">
                                 <button
                                    type="button"
                                    onClick={() => setConfirmingSessionId(null)}
                                    className="rounded-md px-2 py-1 text-xs font-semibold text-ink-600 hover:bg-ink-100"
                                 >
                                    Hủy
                                 </button>
                                 <button
                                    type="button"
                                    onClick={() => confirmDelete(aiChatSession.id)}
                                    className="rounded-md bg-danger-600 px-2 py-1 text-xs font-semibold text-white hover:bg-danger-700"
                                 >
                                    Xóa
                                 </button>
                              </span>
                           </div>
                        ) : (
                           <div className="flex items-center gap-1">
                              <button
                                 type="button"
                                 disabled={isBusy}
                                 onClick={() => aiChatSessionsController.openSession(aiChatSession.id, onOpened)}
                                 className="flex min-w-0 flex-1 items-start gap-2 px-3 py-2 text-left disabled:cursor-wait"
                              >
                                 {aiChatSessionsController.openingSessionId === aiChatSession.id ? (
                                    <LoaderCircle
                                       className="mt-0.5 size-4 shrink-0 animate-spin text-brand-600"
                                       aria-hidden="true"
                                    />
                                 ) : (
                                    <MessageSquareText
                                       className="mt-0.5 size-4 shrink-0 text-brand-600"
                                       aria-hidden="true"
                                    />
                                 )}
                                 <span className="min-w-0">
                                    <span className="block truncate text-sm font-semibold text-ink-900">
                                       {aiChatSession.title}
                                    </span>
                                    <span className="block text-xs text-ink-500">
                                       {toVietnamTimeOfDay(aiChatSession.updatedAt)}{' '}
                                       {formatDayMonth(toVietnamDate(aiChatSession.updatedAt))}
                                       {isCurrent && ' · Đang mở'}
                                    </span>
                                 </span>
                              </button>
                              <button
                                 type="button"
                                 disabled={isBusy}
                                 onClick={() => setConfirmingSessionId(aiChatSession.id)}
                                 aria-label={`Xóa cuộc trò chuyện ${aiChatSession.title}`}
                                 className="mr-1.5 grid size-8 shrink-0 place-items-center rounded-lg text-ink-500 hover:bg-danger-50 hover:text-danger-700 disabled:opacity-50"
                              >
                                 {aiChatSessionsController.deletingSessionId === aiChatSession.id ? (
                                    <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                                 ) : (
                                    <Trash2 className="size-4" aria-hidden="true" />
                                 )}
                              </button>
                           </div>
                        )}
                     </li>
                  );
               })}
            </ul>
         )}
         <p className="text-xs text-ink-500">Lưu 30 cuộc trò chuyện gần nhất của tài khoản.</p>
      </div>
   );
}

export default ChatHistoryView;
