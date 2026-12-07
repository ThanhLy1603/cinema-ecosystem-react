import type { AiChatHistoryMessage, ChatMessage } from '@/types/ai/aiChat';

export const MAX_QUESTION_LENGTH: number = 1000;

const MAX_HISTORY_MESSAGES: number = 10;

export const SUGGESTED_QUESTIONS: string[] = [
   'Tối nay có phim gì?',
   'Gợi ý 2 ghế đẹp cho suất tối nay',
   'Giữ ghế được bao lâu?',
   'Tích điểm thưởng thế nào?',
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
