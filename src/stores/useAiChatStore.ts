import { create, type StoreApi, type UseBoundStore } from 'zustand';
import type { ChatMessage } from '@/types/ai/aiChat';

interface AiChatState {
   ownerKey: string;
   isOpen: boolean;
   chatMessages: ChatMessage[];

   bindOwner: (ownerKey: string) => void;
   setOpen: (isOpen: boolean) => void;
   appendChatMessage: (chatMessage: ChatMessage) => void;
   markFailed: (chatMessageId: string, isFailed: boolean) => void;
   removeChatMessage: (chatMessageId: string) => void;
   resetChat: () => void;
}

export const useAiChatStore: UseBoundStore<StoreApi<AiChatState>> = create<AiChatState>((set, get) => ({
   ownerKey: '',
   isOpen: false,
   chatMessages: [],

   bindOwner(ownerKey: string): void {
      if (get().ownerKey !== ownerKey) {
         set({ ownerKey, chatMessages: [] });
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

   resetChat(): void {
      set({ chatMessages: [] });
   },
}));
