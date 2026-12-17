import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { ArrowLeft, Bot, History, MessageCircle, RotateCcw, SendHorizontal, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactElement } from 'react';
import { useLocation, type Location } from 'react-router-dom';
import { getAiStatus } from '@/api/ai/aiChatApi';
import { AI_STATUS_KEY } from '@/lib/ai/aiQueryKeys';
import { cn } from '@/lib/common/utils';
import { useAiChatStore } from '@/stores/useAiChatStore';
import { useAuthStore } from '@/stores/useAuthStore';
import type { AiStatus } from '@/types/ai/aiChat';
import type { User } from '@/types/auth/auth';
import { useAiChat, type AiChatController } from '../hooks/useAiChat';
import { useRestoreLatestChatSession } from '../hooks/useAiChatSessions';
import { useScrollToLatest } from '../hooks/useScrollToLatest';
import { MAX_QUESTION_LENGTH, SUGGESTED_QUESTIONS } from '../utils/chatMessages';
import ChatHistoryView from './ChatHistoryView';
import ChatMessageBubble from './ChatMessageBubble';

const STATUS_STALE_TIME_MS: number = 5 * 60 * 1000;
const CHECKOUT_PATH_PATTERN: RegExp = /^\/(movies\/[^/]+\/booking\/\d+\/|payment\/)/;

function isCheckoutPath(pathname: string): boolean {
   return CHECKOUT_PATH_PATTERN.test(pathname);
}

export function FloatingChatbotWidget(): ReactElement | null {
   const location: Location = useLocation();
   const user: User | null = useAuthStore((authState) => authState.user);
   const isOpen: boolean = useAiChatStore((aiChatState) => aiChatState.isOpen);
   const setOpen: (isOpen: boolean) => void = useAiChatStore((aiChatState) => aiChatState.setOpen);
   const bindOwner: (ownerKey: string) => void = useAiChatStore((aiChatState) => aiChatState.bindOwner);
   const aiStatusQuery: UseQueryResult<AiStatus> = useQuery<AiStatus>({
      queryKey: AI_STATUS_KEY,
      queryFn: getAiStatus,
      staleTime: STATUS_STALE_TIME_MS,
      retry: false,
   });
   const ownerKey: string = user ? `user:${user.id}` : 'guest';

   useEffect((): void => {
      bindOwner(ownerKey);
   }, [bindOwner, ownerKey]);

   if (!aiStatusQuery.data?.available || isCheckoutPath(location.pathname)) {
      return null;
   }

   return (
      <>
         {isOpen && (
            <ChatPanel
               assistantName={aiStatusQuery.data.assistantName}
               isSignedIn={user !== null}
               onClose={() => setOpen(false)}
            />
         )}
         <button
            type="button"
            onClick={() => setOpen(!isOpen)}
            aria-expanded={isOpen}
            aria-label={isOpen ? 'Đóng trợ lý ảo' : 'Mở trợ lý ảo'}
            className="fixed bottom-6 right-6 z-40 grid size-14 place-items-center rounded-full bg-brand-600 text-white shadow-soft transition-all hover:-translate-y-0.5 hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-200"
         >
            {isOpen ? (
               <X className="size-6" aria-hidden="true" />
            ) : (
               <MessageCircle className="size-6" aria-hidden="true" />
            )}
         </button>
      </>
   );
}

interface ChatPanelProps {
   assistantName: string;
   isSignedIn: boolean;
   onClose: () => void;
}

function ChatPanel({ assistantName, isSignedIn, onClose }: ChatPanelProps): ReactElement {
   const aiChatController: AiChatController = useAiChat();
   const isRestoring: boolean = useRestoreLatestChatSession(isSignedIn);
   const [question, setQuestion] = useState<string>('');
   const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
   const panelTitleId: string = useId();
   const listRef = useRef<HTMLDivElement>(null);
   const inputRef = useRef<HTMLTextAreaElement>(null);
   const hasMessages: boolean = aiChatController.chatMessages.length > 0;

   useScrollToLatest(listRef, aiChatController.chatMessages.length, aiChatController.isSending);

   useEffect((): void => {
      if (!isHistoryOpen) {
         inputRef.current?.focus();
      }
   }, [isHistoryOpen]);

   function startNewChat(): void {
      aiChatController.resetChat();
      setIsHistoryOpen(false);
   }

   function submitQuestion(nextQuestion: string): void {
      if (nextQuestion.trim().length === 0 || aiChatController.isSending) {
         return;
      }
      aiChatController.sendMessage(nextQuestion);
      setQuestion('');
   }

   function handleSubmit(formEvent: FormEvent<HTMLFormElement>): void {
      formEvent.preventDefault();
      submitQuestion(question);
   }

   function handleKeyDown(keyboardEvent: KeyboardEvent<HTMLTextAreaElement>): void {
      if (keyboardEvent.key === 'Escape') {
         keyboardEvent.preventDefault();
         onClose();
         return;
      }
      if (keyboardEvent.key === 'Enter' && !keyboardEvent.shiftKey && !keyboardEvent.nativeEvent.isComposing) {
         keyboardEvent.preventDefault();
         submitQuestion(question);
      }
   }

   return (
      <section
         role="dialog"
         aria-labelledby={panelTitleId}
         className="fixed bottom-24 right-4 z-40 flex h-[min(36rem,calc(100dvh-8rem))] w-[min(24rem,calc(100vw-2rem))] animate-fade-in flex-col overflow-hidden rounded-2xl bg-white shadow-soft ring-1 ring-ink-200 sm:right-6"
      >
         <header className="flex items-center gap-3 border-b border-ink-100 bg-brand-600 px-4 py-3 text-white">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/15">
               <Bot className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
               <h2 id={panelTitleId} className="truncate text-sm font-bold">
                  Trợ lý ảo {assistantName}
               </h2>
               <p className="text-xs text-white/80">Hỏi lịch chiếu, gợi ý ghế, đặt vé, điểm thưởng</p>
            </div>
            {isSignedIn && (
               <button
                  type="button"
                  onClick={() => setIsHistoryOpen(!isHistoryOpen)}
                  aria-pressed={isHistoryOpen}
                  aria-label={isHistoryOpen ? 'Quay lại cuộc trò chuyện' : 'Xem lịch sử trò chuyện'}
                  title={isHistoryOpen ? 'Quay lại' : 'Lịch sử trò chuyện'}
                  className="grid size-8 place-items-center rounded-lg text-white/90 hover:bg-white/15"
               >
                  {isHistoryOpen ? (
                     <ArrowLeft className="size-4" aria-hidden="true" />
                  ) : (
                     <History className="size-4" aria-hidden="true" />
                  )}
               </button>
            )}
            {(hasMessages || isHistoryOpen) && (
               <button
                  type="button"
                  onClick={startNewChat}
                  disabled={aiChatController.isSending}
                  aria-label="Bắt đầu cuộc trò chuyện mới"
                  title="Trò chuyện mới"
                  className="grid size-8 place-items-center rounded-lg text-white/90 hover:bg-white/15 disabled:opacity-60"
               >
                  <RotateCcw className="size-4" aria-hidden="true" />
               </button>
            )}
            <button
               type="button"
               onClick={onClose}
               aria-label="Đóng trợ lý ảo"
               className="grid size-8 place-items-center rounded-lg text-white/90 hover:bg-white/15"
            >
               <X className="size-5" aria-hidden="true" />
            </button>
         </header>

         {isHistoryOpen ? (
            <div className="relative flex-1 overflow-y-auto px-4 py-4">
               <ChatHistoryView onOpened={() => setIsHistoryOpen(false)} />
            </div>
         ) : (
            <>
               <div ref={listRef} className="relative flex-1 space-y-4 overflow-y-auto px-4 py-4" aria-live="polite">
                  <p className="max-w-[85%] rounded-2xl rounded-bl-md bg-ink-100 px-3.5 py-2.5 text-sm leading-relaxed text-ink-800">
                     Xin chào! Mình là trợ lý ảo của {assistantName}. Mình có thể tra lịch chiếu, thông tin phim, gợi ý
                     ghế đẹp, giữ ghế giúp bạn xác nhận, tra vé đã mua và trả lời về đặt vé, thanh toán, điểm thưởng.
                  </p>
                  {isRestoring && !hasMessages && (
                     <p className="text-xs text-ink-500">Đang mở cuộc trò chuyện gần nhất...</p>
                  )}
                  {!hasMessages && !isRestoring && (
                     <div className="flex flex-wrap gap-2">
                        {SUGGESTED_QUESTIONS.map((suggestedQuestion) => (
                           <button
                              key={suggestedQuestion}
                              type="button"
                              onClick={() => submitQuestion(suggestedQuestion)}
                              className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-brand-700 ring-1 ring-brand-200 transition-colors hover:bg-brand-50"
                           >
                              {suggestedQuestion}
                           </button>
                        ))}
                     </div>
                  )}
                  <ul className="space-y-4">
                     {aiChatController.chatMessages.map((chatMessage) => (
                        <ChatMessageBubble
                           key={chatMessage.id}
                           chatMessage={chatMessage}
                           canRetry={!aiChatController.isSending}
                           onRetry={aiChatController.retryMessage}
                           onCardNavigate={onClose}
                        />
                     ))}
                  </ul>
                  {aiChatController.isSending && (
                     <p className="inline-flex items-center gap-1 rounded-2xl rounded-bl-md bg-ink-100 px-3.5 py-3">
                        <span className="sr-only">Trợ lý đang trả lời</span>
                        {[0, 150, 300].map((delayMs) => (
                           <span
                              key={delayMs}
                              style={{ animationDelay: `${delayMs}ms` }}
                              className="size-1.5 animate-bounce rounded-full bg-ink-400"
                              aria-hidden="true"
                           />
                        ))}
                     </p>
                  )}
                  {aiChatController.errorMessage && (
                     <p role="alert" className="text-xs font-medium text-danger-700">
                        {aiChatController.errorMessage}
                     </p>
                  )}
               </div>

               <form onSubmit={handleSubmit} className="border-t border-ink-100 p-3">
                  <div className="flex items-end gap-2">
                     <label htmlFor={`${panelTitleId}-question`} className="sr-only">
                        Câu hỏi cho trợ lý ảo
                     </label>
                     <textarea
                        ref={inputRef}
                        id={`${panelTitleId}-question`}
                        value={question}
                        onChange={(changeEvent) => setQuestion(changeEvent.target.value)}
                        onKeyDown={handleKeyDown}
                        rows={1}
                        maxLength={MAX_QUESTION_LENGTH}
                        placeholder="Nhập câu hỏi..."
                        className="field-sizing-content max-h-28 min-h-10 flex-1 resize-none rounded-xl border border-ink-200 bg-white px-3 py-2 text-sm text-ink-900 placeholder:text-ink-400 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"
                     />
                     <button
                        type="submit"
                        disabled={question.trim().length === 0 || aiChatController.isSending}
                        aria-label="Gửi câu hỏi"
                        className={cn(
                           'grid size-10 shrink-0 place-items-center rounded-xl bg-brand-600 text-white transition-colors hover:bg-brand-700',
                           'disabled:cursor-not-allowed disabled:bg-ink-200 disabled:text-ink-500',
                        )}
                     >
                        <SendHorizontal className="size-5" aria-hidden="true" />
                     </button>
                  </div>
                  <p className="mt-2 text-xs text-ink-500">
                     Trợ lý AI có thể nhầm, hãy kiểm tra lại thông tin quan trọng.
                     {!isSignedIn && ' Đăng nhập để lưu lịch sử trò chuyện.'}
                  </p>
               </form>
            </>
         )}
      </section>
   );
}

export default FloatingChatbotWidget;
