export interface ShowtimeDraft {
  draftId: number;
  movieId: number;
  hallId: number;
  startMinutes: number;
  failureReason: string | null;
}

export interface ShowtimeDraftSession {
  ownerUserId: number;
  cinemaId: number;
  date: string;
}
