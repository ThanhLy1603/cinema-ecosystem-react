import type { AiChatHistoryMessage, AiChatMessage, ChatMessage } from '@/types/ai/aiChat';

export const MAX_QUESTION_LENGTH: number = 1000;

const MAX_HISTORY_MESSAGES: number = 10;

export const SUGGESTED_QUESTIONS: string[] = [
   'Tối nay có phim gì?',
   'Gợi ý 2 ghế đẹp cho suất tối nay',
   'Vé của tôi hôm nay',
   'Giữ ghế được bao lâu?',
];

let chatMessageSequence: number = 0;

export function createChatMessageId(): string {
   chatMessageSequence += 1;
   return `${Date.now().toString(36)}-${chatMessageSequence}`;
}

export function toChatHistory(chatMessages: ChatMessage[]): AiChatHistoryMessage[] {
   return chatMessages
      .filter((chatMessage) => !chatMessage.isFailed)
      .slice(-MAX_HISTORY_MESSAGES)
      .map((chatMessage) => ({ role: chatMessage.role, content: chatMessage.content }));
}

export function toChatMessage(aiChatMessage: AiChatMessage): ChatMessage {
   return {
      id: `stored-${aiChatMessage.id}`,
      role: aiChatMessage.role,
      content: aiChatMessage.content,
      sources: aiChatMessage.sources ?? [],
      cards: aiChatMessage.cards ?? [],
      isFailed: false,
   };
}
