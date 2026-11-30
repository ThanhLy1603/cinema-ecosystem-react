import { create, type StoreApi, type UseBoundStore } from 'zustand';
import type { ShowtimeDraft, ShowtimeDraftSession } from '@/types/showtime/showtimeDraft';

interface ShowtimeDraftState {
   showtimeDraftSession: ShowtimeDraftSession | null;
   showtimeDrafts: ShowtimeDraft[];
   activeMovieId: number | null;
   recentMovieIds: number[];
   basePriceByMovieId: Record<number, string>;
   nextDraftId: number;

   startSession: (showtimeDraftSession: ShowtimeDraftSession) => void;
   retargetSession: (cinemaId: number, date: string) => void;
   endSession: () => void;
   selectMovie: (movieId: number | null, suggestedBasePrice: string) => void;
   setBasePrice: (movieId: number, basePrice: string) => void;
   addDraft: (movieId: number, hallId: number, startMinutes: number) => void;
   moveDraft: (draftId: number, hallId: number, startMinutes: number) => void;
   removeDraft: (draftId: number) => void;
   clearDrafts: () => void;
   applySaveResult: (createdDraftIds: number[], failureReasonByDraftId: Record<number, string>) => void;
}

export const useShowtimeDraftStore: UseBoundStore<StoreApi<ShowtimeDraftState>> = create<ShowtimeDraftState>(
   (set, get) => ({
      showtimeDraftSession: null,
      showtimeDrafts: [],
      activeMovieId: null,
      recentMovieIds: [],
      basePriceByMovieId: {},
      nextDraftId: 1,

      startSession(showtimeDraftSession: ShowtimeDraftSession): void {
         set({
            showtimeDraftSession,
            showtimeDrafts: [],
            activeMovieId: null,
            recentMovieIds: [],
            basePriceByMovieId: {},
         });
      },

      retargetSession(cinemaId: number, date: string): void {
         const { showtimeDraftSession } = get();
         if (showtimeDraftSession) {
            set({ showtimeDraftSession: { ...showtimeDraftSession, cinemaId, date }, showtimeDrafts: [] });
         }
      },

      endSession(): void {
         set({ showtimeDraftSession: null, showtimeDrafts: [] });
      },

      selectMovie(movieId: number | null, suggestedBasePrice: string): void {
         const { recentMovieIds, basePriceByMovieId } = get();
         if (movieId === null) {
            set({ activeMovieId: null });
            return;
         }
         set({
            activeMovieId: movieId,
            recentMovieIds: recentMovieIds.includes(movieId) ? recentMovieIds : [...recentMovieIds, movieId],
            basePriceByMovieId: basePriceByMovieId[movieId]
               ? basePriceByMovieId
               : { ...basePriceByMovieId, [movieId]: suggestedBasePrice },
         });
      },

      setBasePrice(movieId: number, basePrice: string): void {
         set({ basePriceByMovieId: { ...get().basePriceByMovieId, [movieId]: basePrice } });
      },

      addDraft(movieId: number, hallId: number, startMinutes: number): void {
         const { showtimeDrafts, nextDraftId } = get();
         set({
            showtimeDrafts: [
               ...showtimeDrafts,
               { draftId: nextDraftId, movieId, hallId, startMinutes, failureReason: null },
            ],
            nextDraftId: nextDraftId + 1,
         });
      },

      moveDraft(draftId: number, hallId: number, startMinutes: number): void {
         set({
            showtimeDrafts: get().showtimeDrafts.map((showtimeDraft) =>
               showtimeDraft.draftId === draftId
                  ? { ...showtimeDraft, hallId, startMinutes, failureReason: null }
                  : showtimeDraft,
            ),
         });
      },

      removeDraft(draftId: number): void {
         set({ showtimeDrafts: get().showtimeDrafts.filter((showtimeDraft) => showtimeDraft.draftId !== draftId) });
      },

      clearDrafts(): void {
         set({ showtimeDrafts: [] });
      },

      applySaveResult(createdDraftIds: number[], failureReasonByDraftId: Record<number, string>): void {
         set({
            showtimeDrafts: get()
               .showtimeDrafts.filter((showtimeDraft) => !createdDraftIds.includes(showtimeDraft.draftId))
               .map((showtimeDraft) => ({
                  ...showtimeDraft,
                  failureReason: failureReasonByDraftId[showtimeDraft.draftId] ?? showtimeDraft.failureReason,
               })),
         });
      },
   }),
);

function warnBeforeLosingDrafts(beforeUnloadEvent: BeforeUnloadEvent): void {
   if (useShowtimeDraftStore.getState().showtimeDrafts.length > 0) {
      beforeUnloadEvent.preventDefault();
   }
}

window.addEventListener('beforeunload', warnBeforeLosingDrafts);
