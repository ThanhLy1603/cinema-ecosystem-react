import type { ScreenType } from '@/types/cinema/cinema';

export type SeatZonePreference = 'CENTER' | 'FRONT' | 'BACK' | 'AISLE';

export interface SuggestedSeat {
  id: number;
  row: string;
  number: number;
  type: string;
  span: number;
  price: number;
}

export interface SeatSuggestionOption {
  seats: SuggestedSeat[];
  totalPrice: number;
  nearAisle: boolean;
}

export interface SeatSuggestion {
  showtimeId: number;
  movieId: number;
  movieSlug: string;
  movieTitle: string;
  cinemaName: string;
  hallName: string;
  screenType: ScreenType;
  startTime: string;
  quantity: number;
  seatTypeCode: string | null;
  preference: SeatZonePreference;
  availableSeatCount: number;
  hallSeatTypeCodes: string[];
  options: SeatSuggestionOption[];
}

export interface SeatHoldProposal {
  showtimeId: number;
  movieId: number;
  movieSlug: string;
  movieTitle: string;
  posterUrl: string | null;
  cinemaName: string;
  hallName: string;
  screenType: ScreenType;
  startTime: string;
  seats: SuggestedSeat[];
  totalPrice: number;
}
