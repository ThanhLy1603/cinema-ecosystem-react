import { parseValidMoneyInput } from '@/lib/common/moneyInput';
import { getMinutesFromDayStart } from '@/lib/common/vietnamTime';
import type { MovieInfo, Showtime } from '@/types/showtime/showtime';
import type { ShowtimeDraft } from '@/types/showtime/showtimeDraft';
import { overlapsAny, toBusyInterval, type BusyInterval } from './draftPlanning';

export type DraftIssue = 'PAST' | 'OVERLAP' | 'MISSING_PRICE';

export interface ShowtimeDraftView {
   showtimeDraft: ShowtimeDraft;
   movieInfo: MovieInfo;
   basePrice: number | null;
   draftIssue: DraftIssue | null;
}

export const DRAFT_ISSUE_LABELS: Record<DraftIssue, string> = {
   PAST: 'Đã qua giờ',
   OVERLAP: 'Trùng giờ',
   MISSING_PRICE: 'Thiếu giá',
};

export interface DraftViewContext {
   date: string;
   showtimes: Showtime[];
   showtimeDrafts: ShowtimeDraft[];
   movieInfoById: ReadonlyMap<number, MovieInfo>;
}

export function collectBusyIntervals(
   draftViewContext: DraftViewContext,
   hallId: number,
   excludedDraftId: number | null,
): BusyInterval[] {
   const savedBusyIntervals: BusyInterval[] = draftViewContext.showtimes
      .filter((showtime) => showtime.hallId === hallId)
      .map((showtime) => ({
         startMinutes: getMinutesFromDayStart(showtime.startTime, draftViewContext.date),
         occupiedUntilMinutes: getMinutesFromDayStart(showtime.occupiedUntil, draftViewContext.date),
      }));
   const draftBusyIntervals: BusyInterval[] = draftViewContext.showtimeDrafts
      .filter((showtimeDraft) => showtimeDraft.hallId === hallId && showtimeDraft.draftId !== excludedDraftId)
      .flatMap((showtimeDraft) => {
         const movieInfo: MovieInfo | undefined = draftViewContext.movieInfoById.get(showtimeDraft.movieId);
         return movieInfo ? [toBusyInterval(showtimeDraft.startMinutes, movieInfo.durationMinutes)] : [];
      });
   return [...savedBusyIntervals, ...draftBusyIntervals];
}

export function buildShowtimeDraftViews(
   draftViewContext: DraftViewContext,
   basePriceByMovieId: Record<number, string>,
   nowMinutes: number,
): ShowtimeDraftView[] {
   return draftViewContext.showtimeDrafts.flatMap((showtimeDraft) => {
      const movieInfo: MovieInfo | undefined = draftViewContext.movieInfoById.get(showtimeDraft.movieId);
      if (!movieInfo) {
         return [];
      }
      const basePrice: number | null = parseValidMoneyInput(basePriceByMovieId[showtimeDraft.movieId] ?? '');
      const isOverlapping: boolean = overlapsAny(
         toBusyInterval(showtimeDraft.startMinutes, movieInfo.durationMinutes),
         collectBusyIntervals(draftViewContext, showtimeDraft.hallId, showtimeDraft.draftId),
      );
      let draftIssue: DraftIssue | null = null;
      if (showtimeDraft.startMinutes <= nowMinutes) {
         draftIssue = 'PAST';
      } else if (isOverlapping) {
         draftIssue = 'OVERLAP';
      } else if (basePrice === null) {
         draftIssue = 'MISSING_PRICE';
      }
      return [{ showtimeDraft, movieInfo, basePrice, draftIssue }];
   });
}
