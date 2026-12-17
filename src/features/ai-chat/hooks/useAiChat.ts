import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import { useState } from 'react';
import { sendAiChatMessage } from '@/api/ai/aiChatApi';
import { AI_CHAT_SESSIONS_KEY } from '@/lib/ai/aiQueryKeys';
import { getErrorMessage } from '@/lib/common/apiError';
import { useAiChatStore } from '@/stores/useAiChatStore';
import type { AiChatHistoryMessage, AiChatReply, AiChatRequest, ChatMessage } from '@/types/ai/aiChat';
import { createChatMessageId, toChatHistory } from '../utils/chatMessages';

export interface AiChatController {
   chatMessages: ChatMessage[];
   isSending: boolean;
   errorMessage: string | null;
   sendMessage: (question: string) => void;
   retryMessage: (chatMessageId: string) => void;
   resetChat: () => void;
}

export function useAiChat(): AiChatController {
   const queryClient: QueryClient = useQueryClient();
   const chatMessages: ChatMessage[] = useAiChatStore((aiChatState) => aiChatState.chatMessages);
   const [errorMessage, setErrorMessage] = useState<string | null>(null);
   const chatMutation: UseMutationResult<AiChatReply, unknown, AiChatRequest> = useMutation<
      AiChatReply,
      unknown,
      AiChatRequest
   >({ mutationFn: sendAiChatMessage });

   function isStillCurrent(ownerKey: string, userChatMessageId: string): boolean {
      const { ownerKey: currentOwnerKey, chatMessages: currentChatMessages } = useAiChatStore.getState();
      return (
         currentOwnerKey === ownerKey && currentChatMessages.some((chatMessage) => chatMessage.id === userChatMessageId)
      );
   }

   function requestReply(userChatMessage: ChatMessage, history: AiChatHistoryMessage[]): void {
      const { ownerKey, sessionId } = useAiChatStore.getState();
      setErrorMessage(null);
      chatMutation.mutate(
         { message: userChatMessage.content, history, sessionId },
         {
            onSuccess(aiChatReply: AiChatReply): void {
               if (!isStillCurrent(ownerKey, userChatMessage.id)) {
                  return;
               }
               useAiChatStore.getState().appendChatMessage({
                  id: createChatMessageId(),
                  role: 'ASSISTANT',
                  content: aiChatReply.reply,
                  sources: aiChatReply.sources,
                  cards: aiChatReply.cards ?? [],
                  isFailed: false,
               });
               if (typeof aiChatReply.sessionId === 'number') {
                  useAiChatStore.getState().setSessionId(aiChatReply.sessionId);
                  void queryClient.invalidateQueries({ queryKey: AI_CHAT_SESSIONS_KEY });
               }
            },
            onError(error: unknown): void {
               if (!isStillCurrent(ownerKey, userChatMessage.id)) {
                  return;
               }
               useAiChatStore.getState().markFailed(userChatMessage.id, true);
               setErrorMessage(getErrorMessage(error));
            },
         },
      );
   }

   function sendMessage(question: string): void {
      const content: string = question.trim();
      if (content.length === 0 || chatMutation.isPending) {
         return;
      }
      const history: AiChatHistoryMessage[] = toChatHistory(useAiChatStore.getState().chatMessages);
      const userChatMessage: ChatMessage = {
         id: createChatMessageId(),
         role: 'USER',
         content,
         sources: [],
         cards: [],
         isFailed: false,
      };
      useAiChatStore.getState().appendChatMessage(userChatMessage);
      requestReply(userChatMessage, history);
   }

   function retryMessage(chatMessageId: string): void {
      if (chatMutation.isPending) {
         return;
      }
      const currentChatMessages: ChatMessage[] = useAiChatStore.getState().chatMessages;
      const failedIndex: number = currentChatMessages.findIndex((chatMessage) => chatMessage.id === chatMessageId);
      if (failedIndex < 0) {
         return;
      }
      useAiChatStore.getState().markFailed(chatMessageId, false);
      requestReply(currentChatMessages[failedIndex], toChatHistory(currentChatMessages.slice(0, failedIndex)));
   }

   function resetChat(): void {
      setErrorMessage(null);
      useAiChatStore.getState().resetChat();
   }

   return {
      chatMessages,
      isSending: chatMutation.isPending,
      errorMessage,
      sendMessage,
      retryMessage,
      resetChat,
   };
}
