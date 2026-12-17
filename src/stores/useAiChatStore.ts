import { create, type StoreApi, type UseBoundStore } from 'zustand';
import type { ChatMessage } from '@/types/ai/aiChat';

interface AiChatState {
   ownerKey: string;
   isOpen: boolean;
   chatMessages: ChatMessage[];
   sessionId: number | null;
   restoredOwnerKey: string | null;
   isRestoring: boolean;

   bindOwner: (ownerKey: string) => void;
   setOpen: (isOpen: boolean) => void;
   appendChatMessage: (chatMessage: ChatMessage) => void;
   markFailed: (chatMessageId: string, isFailed: boolean) => void;
   removeChatMessage: (chatMessageId: string) => void;
   setSessionId: (sessionId: number | null) => void;
   loadSession: (sessionId: number, chatMessages: ChatMessage[]) => void;
   markRestored: (ownerKey: string) => void;
   setRestoring: (isRestoring: boolean) => void;
   resetChat: () => void;
}

export const useAiChatStore: UseBoundStore<StoreApi<AiChatState>> = create<AiChatState>((set, get) => ({
   ownerKey: '',
   isOpen: false,
   chatMessages: [],
   sessionId: null,
   restoredOwnerKey: null,
   isRestoring: false,

   bindOwner(ownerKey: string): void {
      if (get().ownerKey !== ownerKey) {
         set({ ownerKey, chatMessages: [], sessionId: null, restoredOwnerKey: null, isRestoring: false });
      }
   },

   setOpen(isOpen: boolean): void {
      set({ isOpen });
   },

   appendChatMessage(chatMessage: ChatMessage): void {
      set({ chatMessages: [...get().chatMessages, chatMessage] });
   },

   markFailed(chatMessageId: string, isFailed: boolean): void {
      set({
         chatMessages: get().chatMessages.map((chatMessage) =>
            chatMessage.id === chatMessageId ? { ...chatMessage, isFailed } : chatMessage,
         ),
      });
   },

   removeChatMessage(chatMessageId: string): void {
      set({ chatMessages: get().chatMessages.filter((chatMessage) => chatMessage.id !== chatMessageId) });
   },

   setSessionId(sessionId: number | null): void {
      set({ sessionId });
   },

   loadSession(sessionId: number, chatMessages: ChatMessage[]): void {
      set({ sessionId, chatMessages });
   },

   markRestored(ownerKey: string): void {
      set({ restoredOwnerKey: ownerKey });
   },

   setRestoring(isRestoring: boolean): void {
      set({ isRestoring });
   },

   resetChat(): void {
      set({ chatMessages: [], sessionId: null });
   },
}));
