import { BookOpen, RotateCcw } from 'lucide-react';
import type { ReactElement } from 'react';
import { KNOWLEDGE_CATEGORY_LABELS } from '@/lib/ai/knowledgeCategoryLabels';
import { cn } from '@/lib/common/utils';
import type { ChatMessage } from '@/types/ai/aiChat';
import ChatCardList from './ChatCardList';

interface ChatMessageBubbleProps {
   chatMessage: ChatMessage;
   canRetry: boolean;
   onRetry: (chatMessageId: string) => void;
   onCardNavigate: () => void;
}

export function ChatMessageBubble({
   chatMessage,
   canRetry,
   onRetry,
   onCardNavigate,
}: ChatMessageBubbleProps): ReactElement {
   const isUser: boolean = chatMessage.role === 'USER';

   return (
      <li className={cn('flex flex-col gap-1.5', isUser ? 'items-end' : 'items-start')}>
         <p
            className={cn(
               'max-w-[85%] whitespace-pre-line break-words rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed',
               isUser ? 'rounded-br-md bg-brand-600 text-white' : 'rounded-bl-md bg-ink-100 text-ink-800',
               chatMessage.isFailed && 'bg-danger-50 text-danger-800 ring-1 ring-danger-200',
            )}
         >
            {chatMessage.content}
         </p>
         {chatMessage.isFailed && (
            <button
               type="button"
               disabled={!canRetry}
               onClick={() => onRetry(chatMessage.id)}
               className="inline-flex items-center gap-1 text-xs font-semibold text-danger-700 hover:underline disabled:opacity-60"
            >
               <RotateCcw className="size-3.5" aria-hidden="true" />
               Chưa gửi được, bấm để thử lại
            </button>
         )}
         {chatMessage.cards.length > 0 && <ChatCardList aiChatCards={chatMessage.cards} onNavigate={onCardNavigate} />}
         {chatMessage.sources.length > 0 && (
            <div className="flex max-w-[85%] flex-wrap items-center gap-1.5 text-xs text-ink-500">
               <span className="inline-flex items-center gap-1 font-semibold">
                  <BookOpen className="size-3.5" aria-hidden="true" />
                  Tham khảo
               </span>
               {chatMessage.sources.map((knowledgeSource) => (
                  <span
                     key={knowledgeSource.id}
                     title={KNOWLEDGE_CATEGORY_LABELS[knowledgeSource.category]}
                     className="rounded-full bg-brand-50 px-2 py-0.5 font-medium text-brand-800 ring-1 ring-brand-100"
                  >
                     {knowledgeSource.title}
                  </span>
               ))}
            </div>
         )}
      </li>
   );
}

export default ChatMessageBubble;
