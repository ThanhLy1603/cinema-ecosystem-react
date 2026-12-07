import type { SeatSuggestion } from '@/types/booking/seatSuggestion';
import type { AgeRating, Movie } from '@/types/movie/movie';
import type { PublicShowtime } from '@/types/showtime/showtime';
import type { KnowledgeCategory } from './aiKnowledge';

export type AiChatRole = 'USER' | 'ASSISTANT';

export interface AiChatHistoryMessage {
  role: AiChatRole;
  content: string;
}

export interface AiChatRequest {
  message: string;
  history: AiChatHistoryMessage[];
}

export interface KnowledgeSource {
  id: number;
  category: KnowledgeCategory;
  title: string;
}

export interface AiShowtimeGroup {
  cinemaId: number;
  cinemaName: string;
  cinemaSlug: string;
  movieId: number;
  movieSlug: string;
  movieTitle: string;
  posterUrl: string | null;
  rated: AgeRating;
  durationMinutes: number;
  showtimes: PublicShowtime[];
}

export interface AiShowtimeListCard {
  type: 'SHOWTIME_LIST';
  date: string;
  groups: AiShowtimeGroup[];
}

export interface AiMovieCard {
  type: 'MOVIE';
  movie: Movie;
}

export interface AiSeatSuggestionCard {
  type: 'SEAT_SUGGESTION';
  suggestion: SeatSuggestion;
}

export type AiChatCard = AiShowtimeListCard | AiMovieCard | AiSeatSuggestionCard;

export interface AiChatReply {
  reply: string;
  sources: KnowledgeSource[];
  cards: AiChatCard[];
}

export interface AiStatus {
  available: boolean;
  assistantName: string;
}

export interface ChatMessage {
  id: string;
  role: AiChatRole;
  content: string;
  sources: KnowledgeSource[];
  cards: AiChatCard[];
  isFailed: boolean;
}
