import { useMutation, type UseMutationResult } from '@tanstack/react-query';
import { useState, type PointerEvent, type ReactElement } from 'react';
import { createShowtimesBulk } from '@/api/showtime/showtimeApi';
import Alert from '@/components/ui/Alert';
import { getErrorMessage } from '@/lib/common/apiError';
import { getMinutesFromDayStart, toVietnamInstant } from '@/lib/common/vietnamTime';
import { useShowtimeDraftStore } from '@/stores/useShowtimeDraftStore';
import type { Hall } from '@/types/cinema/cinema';
import type { BulkShowtimeResult, MovieInfo, Showtime, ShowtimeRequest } from '@/types/showtime/showtime';
import { useDraftDrag, type DragPreview, type DragSource, type DraftDrag } from '../hooks/useDraftDrag';
import {
   findAppendStartMinutes,
   formatMinutesAsTime,
   overlapsAny,
   snapStartMinutes,
   toBusyInterval,
} from '../utils/draftPlanning';
import {
   buildShowtimeDraftViews,
   collectBusyIntervals,
   type DraftViewContext,
   type ShowtimeDraftView,
} from '../utils/draftViews';
import DiscardDraftsModal from './DiscardDraftsModal';
import DraftSaveBar from './DraftSaveBar';
import DraftShowtimeModal from './DraftShowtimeModal';
import DraftToolbar from './DraftToolbar';
import ShowtimeTimeline from './ShowtimeTimeline';
import type { DraftGhost, TimelineDraftLayer } from './TimelineDraftItems';

interface DraftScheduleWorkspaceProps {
   date: string;
   halls: Hall[];
   showtimes: Showtime[];
   movieInfos: MovieInfo[];
   onSaved: () => void;
}

interface DraftSubmission {
   draftId: number;
   showtimeRequest: ShowtimeRequest;
}

const MAXIMUM_SAVE_COUNT: number = 200;

function saveDraftSubmissions(draftSubmissions: DraftSubmission[]): Promise<BulkShowtimeResult> {
   return createShowtimesBulk({
      items: draftSubmissions.map((draftSubmission) => draftSubmission.showtimeRequest),
      dryRun: false,
   });
}

export function DraftScheduleWorkspace({
   date,
   halls,
   showtimes,
   movieInfos,
   onSaved,
}: DraftScheduleWorkspaceProps): ReactElement {
   const {
      showtimeDrafts,
      activeMovieId,
      recentMovieIds,
      basePriceByMovieId,
      selectMovie,
      setBasePrice,
      addDraft,
      moveDraft,
      removeDraft,
      clearDrafts,
      applySaveResult,
   } = useShowtimeDraftStore();
   const [editingDraftId, setEditingDraftId] = useState<number | null>(null);
   const [isConfirmingClear, setIsConfirmingClear] = useState<boolean>(false);
   const [isMovieMissing, setIsMovieMissing] = useState<boolean>(false);

   const movieInfoById: ReadonlyMap<number, MovieInfo> = new Map(
      movieInfos.map((movieInfo) => [movieInfo.id, movieInfo]),
   );
   const activeMovieInfo: MovieInfo | null = activeMovieId === null ? null : (movieInfoById.get(activeMovieId) ?? null);
   const recentMovieInfos: MovieInfo[] = recentMovieIds.flatMap((movieId) => {
      const movieInfo: MovieInfo | undefined = movieInfoById.get(movieId);
      return movieInfo ? [movieInfo] : [];
   });
   const nowMinutes: number = getMinutesFromDayStart(new Date().toISOString(), date);
   const draftViewContext: DraftViewContext = { date, showtimes, showtimeDrafts, movieInfoById };
   const showtimeDraftViews: ShowtimeDraftView[] = buildShowtimeDraftViews(
      draftViewContext,
      basePriceByMovieId,
      nowMinutes,
   );
   const draftSubmissions: DraftSubmission[] = buildDraftSubmissions();
   const failedShowtimeDraftViews: ShowtimeDraftView[] = showtimeDraftViews.filter(
      (showtimeDraftView) => showtimeDraftView.showtimeDraft.failureReason !== null,
   );
   const editingShowtimeDraftView: ShowtimeDraftView | undefined = showtimeDraftViews.find(
      (showtimeDraftView) => showtimeDraftView.showtimeDraft.draftId === editingDraftId,
   );
   const draftCountByMovieId: Map<number, number> = new Map();
   for (const showtimeDraft of showtimeDrafts) {
      draftCountByMovieId.set(showtimeDraft.movieId, (draftCountByMovieId.get(showtimeDraft.movieId) ?? 0) + 1);
   }

   const saveMutation: UseMutationResult<BulkShowtimeResult, unknown, DraftSubmission[]> = useMutation<
      BulkShowtimeResult,
      unknown,
      DraftSubmission[]
   >({
      mutationFn: saveDraftSubmissions,
      onSuccess: handleSaveSuccess,
   });
   const draftDrag: DraftDrag = useDraftDrag({ resolveStartMinutes, onDrop: handleDrop });

   function buildDraftSubmissions(): DraftSubmission[] {
      return showtimeDraftViews
         .flatMap((showtimeDraftView) => {
            const { showtimeDraft, basePrice, draftIssue } = showtimeDraftView;
            if (draftIssue !== null || basePrice === null) {
               return [];
            }
            const startTime: string = toVietnamInstant(date, formatMinutesAsTime(showtimeDraft.startMinutes));
            const showtimeRequest: ShowtimeRequest = {
               movieId: showtimeDraft.movieId,
               hallId: showtimeDraft.hallId,
               startTime,
               basePrice,
            };
            return [{ draftId: showtimeDraft.draftId, showtimeRequest }];
         })
         .sort(
            (firstDraftSubmission, secondDraftSubmission) =>
               Date.parse(firstDraftSubmission.showtimeRequest.startTime) -
               Date.parse(secondDraftSubmission.showtimeRequest.startTime),
         );
   }

   function handleSaveSuccess(bulkShowtimeResult: BulkShowtimeResult, savedDraftSubmissions: DraftSubmission[]): void {
      const createdDraftIds: number[] = [];
      const failureReasonByDraftId: Record<number, string> = {};
      bulkShowtimeResult.items.forEach((bulkShowtimeItem, i) => {
         const draftId: number = savedDraftSubmissions[i].draftId;
         if (bulkShowtimeItem.status === 'CREATED') {
            createdDraftIds.push(draftId);
         } else {
            failureReasonByDraftId[draftId] = bulkShowtimeItem.reason ?? 'Không tạo được suất chiếu';
         }
      });
      applySaveResult(createdDraftIds, failureReasonByDraftId);
      onSaved();
   }

   function getSuggestedBasePrice(movieId: number): string {
      const showtimeOfMovie: Showtime | undefined = showtimes.find((showtime) => showtime.movieId === movieId);
      return showtimeOfMovie ? String(Math.round(showtimeOfMovie.basePrice)) : '';
   }

   function chooseMovie(movieId: number | null): void {
      setIsMovieMissing(false);
      selectMovie(movieId, movieId === null ? '' : getSuggestedBasePrice(movieId));
   }

   function placeDraft(movieInfo: MovieInfo, hallId: number, startMinutes: number): void {
      saveMutation.reset();
      addDraft(movieInfo.id, hallId, startMinutes);
   }

   function handlePlace(hallId: number, rawMinutes: number): void {
      if (draftDrag.isClickSuppressed() || saveMutation.isPending) {
         return;
      }
      if (!activeMovieInfo) {
         setIsMovieMissing(true);
         return;
      }
      const startMinutes: number = snapStartMinutes(
         rawMinutes,
         activeMovieInfo.durationMinutes,
         collectBusyIntervals(draftViewContext, hallId, null),
      );
      placeDraft(activeMovieInfo, hallId, startMinutes);
   }

   function handleAppend(hallId: number): void {
      const startMinutes: number | undefined = appendStartMinutesByHallId.get(hallId);
      if (activeMovieInfo && startMinutes !== undefined && !saveMutation.isPending) {
         placeDraft(activeMovieInfo, hallId, startMinutes);
      }
   }

   function resolveStartMinutes(dragSource: DragSource, hallId: number, rawMinutes: number): number {
      return snapStartMinutes(
         rawMinutes,
         movieInfoById.get(dragSource.movieId)?.durationMinutes ?? 0,
         collectBusyIntervals(draftViewContext, hallId, dragSource.draftId),
      );
   }

   function handleDrop(dragPreview: DragPreview): void {
      const { dragSource, hallId, startMinutes } = dragPreview;
      if (saveMutation.isPending) {
         return;
      }
      if (dragSource.draftId === null) {
         const movieInfo: MovieInfo | undefined = movieInfoById.get(dragSource.movieId);
         if (movieInfo) {
            chooseMovie(movieInfo.id);
            placeDraft(movieInfo, hallId, startMinutes);
         }
         return;
      }
      const isUnchanged: boolean = showtimeDrafts.some(
         (showtimeDraft) =>
            showtimeDraft.draftId === dragSource.draftId &&
            showtimeDraft.hallId === hallId &&
            showtimeDraft.startMinutes === startMinutes,
      );
      if (!isUnchanged) {
         saveMutation.reset();
         moveDraft(dragSource.draftId, hallId, startMinutes);
      }
   }

   function handleStartDraftDrag(showtimeDraftView: ShowtimeDraftView, pointerEvent: PointerEvent<HTMLElement>): void {
      if (!saveMutation.isPending) {
         const { draftId, movieId } = showtimeDraftView.showtimeDraft;
         draftDrag.startDrag({ draftId, movieId }, pointerEvent);
      }
   }

   function handleStartMovieDrag(movieInfo: MovieInfo, pointerEvent: PointerEvent<HTMLElement>): void {
      draftDrag.startDrag({ draftId: null, movieId: movieInfo.id }, pointerEvent);
   }

   function handleClickMovie(movieId: number): void {
      if (!draftDrag.isClickSuppressed()) {
         chooseMovie(movieId);
      }
   }

   function handleOpenDraft(draftId: number): void {
      if (!draftDrag.isClickSuppressed() && !saveMutation.isPending) {
         setEditingDraftId(draftId);
      }
   }

   function handleSubmitDraft(hallId: number, startMinutes: number, basePrice: string): void {
      if (editingShowtimeDraftView) {
         const { draftId, movieId } = editingShowtimeDraftView.showtimeDraft;
         saveMutation.reset();
         setBasePrice(movieId, basePrice);
         moveDraft(draftId, hallId, startMinutes);
      }
      setEditingDraftId(null);
   }

   function handleRemoveDraft(draftId: number): void {
      if (!saveMutation.isPending) {
         removeDraft(draftId);
         setEditingDraftId(null);
      }
   }

   function handleConfirmClear(): void {
      saveMutation.reset();
      clearDrafts();
      setIsConfirmingClear(false);
   }

   function buildAppendStartMinutes(): ReadonlyMap<number, number> {
      const startMinutesByHallId: Map<number, number> = new Map();
      if (!activeMovieInfo || draftDrag.dragState) {
         return startMinutesByHallId;
      }
      for (const hall of halls) {
         const startMinutes: number | null = findAppendStartMinutes(
            collectBusyIntervals(draftViewContext, hall.id, null),
            nowMinutes,
         );
         if (hall.status === 'ACTIVE' && startMinutes !== null) {
            startMinutesByHallId.set(hall.id, startMinutes);
         }
      }
      return startMinutesByHallId;
   }

   function buildDraftGhost(): DraftGhost | null {
      const dragPreview: DragPreview | null = draftDrag.dragState?.dragPreview ?? null;
      if (!dragPreview) {
         return null;
      }
      const movieInfo: MovieInfo | undefined = movieInfoById.get(dragPreview.dragSource.movieId);
      if (!movieInfo) {
         return null;
      }
      const hasProblem: boolean =
         dragPreview.startMinutes <= nowMinutes ||
         overlapsAny(
            toBusyInterval(dragPreview.startMinutes, movieInfo.durationMinutes),
            collectBusyIntervals(draftViewContext, dragPreview.hallId, dragPreview.dragSource.draftId),
         );
      return { hallId: dragPreview.hallId, startMinutes: dragPreview.startMinutes, movieInfo, hasProblem };
   }

   const appendStartMinutesByHallId: ReadonlyMap<number, number> = buildAppendStartMinutes();
   const timelineDraftLayer: TimelineDraftLayer = {
      showtimeDraftViews,
      activeMovieInfo,
      appendStartMinutesByHallId,
      draftGhost: buildDraftGhost(),
      draggingDraftId: draftDrag.dragState?.dragSource.draftId ?? null,
      onPlace: handlePlace,
      onAppend: handleAppend,
      onOpenDraft: handleOpenDraft,
      onRemoveDraft: handleRemoveDraft,
      onStartDraftDrag: handleStartDraftDrag,
   };
   const floatingMovieInfo: MovieInfo | undefined =
      draftDrag.dragState && !draftDrag.dragState.dragPreview
         ? movieInfoById.get(draftDrag.dragState.dragSource.movieId)
         : undefined;

   return (
      <div className="space-y-4">
         <DraftToolbar
            movieInfos={movieInfos}
            recentMovieInfos={recentMovieInfos}
            activeMovieId={activeMovieId}
            activeBasePrice={activeMovieId === null ? '' : (basePriceByMovieId[activeMovieId] ?? '')}
            draftCountByMovieId={draftCountByMovieId}
            disabled={saveMutation.isPending}
            onSelectMovie={chooseMovie}
            onChangeBasePrice={(basePrice) => activeMovieId !== null && setBasePrice(activeMovieId, basePrice)}
            onStartMovieDrag={handleStartMovieDrag}
            onClickMovie={handleClickMovie}
         />
         {isMovieMissing && <Alert variant="info">Vui lòng chọn phim trước khi thêm suất nháp.</Alert>}
         <ShowtimeTimeline date={date} halls={halls} showtimes={showtimes} timelineDraftLayer={timelineDraftLayer} />
         <p className="text-xs text-ink-500">
            Bấm vào chỗ trống hoặc kéo phim vào phòng để thêm suất nháp. Kéo suất nháp để đổi giờ hoặc đổi phòng, bấm
            vào để sửa. Suất đã lưu không di chuyển được trong chế độ này.
         </p>
         {saveMutation.isError && <Alert variant="error">{getErrorMessage(saveMutation.error)}</Alert>}
         {saveMutation.data && saveMutation.data.acceptedCount > 0 && (
            <Alert variant="success">
               Đã tạo {saveMutation.data.acceptedCount} suất chiếu. Thoát xếp lịch rồi dùng Sao chép cả ngày nếu muốn
               lặp sang ngày khác.
            </Alert>
         )}
         {failedShowtimeDraftViews.length > 0 && (
            <Alert variant="error">
               <p className="font-semibold">Các suất chưa lưu được</p>
               <ul className="mt-1 space-y-0.5">
                  {failedShowtimeDraftViews.map(({ showtimeDraft, movieInfo }) => (
                     <li key={showtimeDraft.draftId}>
                        {halls.find((hall) => hall.id === showtimeDraft.hallId)?.name} ·{' '}
                        {formatMinutesAsTime(showtimeDraft.startMinutes)} · {movieInfo.title}:{' '}
                        {showtimeDraft.failureReason}
                     </li>
                  ))}
               </ul>
            </Alert>
         )}
         <DraftSaveBar
            showtimeDraftViews={showtimeDraftViews}
            sendableCount={draftSubmissions.length}
            maximumCount={MAXIMUM_SAVE_COUNT}
            isSaving={saveMutation.isPending}
            onClear={() => setIsConfirmingClear(true)}
            onSave={() => saveMutation.mutate(draftSubmissions)}
         />
         {floatingMovieInfo && draftDrag.dragState && (
            <div
               className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-full rounded-lg bg-ink-900 px-3 py-1.5 text-xs font-bold text-white shadow-soft"
               style={{ left: draftDrag.dragState.pointerX, top: draftDrag.dragState.pointerY - 8 }}
            >
               {floatingMovieInfo.title}
            </div>
         )}
         {editingShowtimeDraftView && (
            <DraftShowtimeModal
               key={editingShowtimeDraftView.showtimeDraft.draftId}
               showtimeDraftView={editingShowtimeDraftView}
               halls={halls}
               basePrice={basePriceByMovieId[editingShowtimeDraftView.showtimeDraft.movieId] ?? ''}
               onSubmit={handleSubmitDraft}
               onRemove={() => handleRemoveDraft(editingShowtimeDraftView.showtimeDraft.draftId)}
               onClose={() => setEditingDraftId(null)}
            />
         )}
         {isConfirmingClear && (
            <DiscardDraftsModal
               draftCount={showtimeDrafts.length}
               onConfirm={handleConfirmClear}
               onClose={() => setIsConfirmingClear(false)}
            />
         )}
      </div>
   );
}

export default DraftScheduleWorkspace;
