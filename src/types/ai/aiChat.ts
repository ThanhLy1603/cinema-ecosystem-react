import type { BookingStatus } from '@/types/booking/bookingDetail';
import type { SeatHoldProposal, SeatSuggestion } from '@/types/booking/seatSuggestion';
import type { ScreenType } from '@/types/cinema/cinema';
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
  sessionId: number | null;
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

export interface AiSeatHoldProposalCard {
  type: 'SEAT_HOLD_PROPOSAL';
  proposal: SeatHoldProposal;
}

export interface AiTicketSummary {
  bookingCode: string;
  status: BookingStatus;
  showtimeId: number;
  movieSlug: string;
  movieTitle: string;
  posterUrl: string | null;
  cinemaName: string;
  hallName: string;
  screenType: ScreenType;
  startTime: string;
  seatLabels: string[];
  hasFnb: boolean;
  finalAmount: number;
  ticketCount: number;
  checkedInCount: number;
  expiresAt: string | null;
}

export interface AiMyTicketsCard {
  type: 'MY_TICKETS';
  bookings: AiTicketSummary[];
  pendingBooking: AiTicketSummary | null;
}

export type AiChatCard =
  AiShowtimeListCard | AiMovieCard | AiSeatSuggestionCard | AiSeatHoldProposalCard | AiMyTicketsCard;

export interface AiChatReply {
  reply: string;
  sources: KnowledgeSource[];
  cards: AiChatCard[];
  sessionId: number | null;
}

export interface AiChatSession {
  id: number;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface AiChatMessage {
  id: number;
  role: AiChatRole;
  content: string;
  sources: KnowledgeSource[];
  cards: AiChatCard[];
  createdAt: string;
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
