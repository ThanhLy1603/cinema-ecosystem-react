import { useMutation, useQuery, useQueryClient, type QueryClient, type UseQueryResult } from '@tanstack/react-query';
import { ArrowLeft, Box, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { Link, Navigate, useParams, useSearchParams, type SetURLSearchParams } from 'react-router-dom';
import {
   cancelPendingBooking,
   getMySeatHold,
   getShowtimeSeatMap,
   holdSeat,
   releaseSeat,
} from '@/api/booking/bookingApi';
import type { ConnectionState } from '@/api/websocketClient';
import FullPageSpinner from '@/components/common/FullPageSpinner';
import SeatGrid from '@/components/common/SeatGrid';
import SeatLegend from '@/components/common/SeatLegend';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import { mySeatHoldKey, showtimeSeatMapKey } from '@/lib/booking/bookingQueryKeys';
import { MAX_SEATS_PER_BOOKING, compareShowtimeSeats, getShowtimeSeatLabel } from '@/lib/booking/seatLabels';
import { buildOrphanSeatMessage, findOrphanSeatLabels } from '@/lib/booking/seatGapRule';
import { applySeatStatusMessage } from '@/lib/booking/seatStatusMessage';
import { getLayoutRowLetters, type GridSeat } from '@/lib/cinema/seatMap';
import { useSeatTypes } from '@/lib/cinema/useSeatTypes';
import { getErrorCode, getErrorMessage } from '@/lib/common/apiError';
import {
   SUGGESTED_SEATS_PARAM,
   getFnbSelectionPath,
   getSeatSelectionPath,
   getShowtimeSelectionPath,
} from '@/lib/booking/bookingPaths';
import { getMovieBookingPath } from '@/lib/movie/moviePath';
import { useBookingStore } from '@/stores/useBookingStore';
import type { SeatHold } from '@/types/booking/seatHold';
import type { SeatAvailability, ShowtimeSeat, ShowtimeSeatMap } from '@/types/booking/seatMap';
import type { SeatType } from '@/types/cinema/cinema';
import BookingStepper from '../components/BookingStepper';
import BookingSummaryAside, { type SummarySeat } from '../components/BookingSummaryAside';
import ConnectionBadge from '@/components/common/ConnectionBadge';
import { useHoldCountdown } from '@/lib/booking/useHoldCountdown';
import { useSeatMapRealtime } from '@/lib/booking/useSeatMapRealtime';
import { buildDisplayedSeatIds, toGridSeat } from '@/lib/booking/seatSelection';
import { parsePositiveInteger, parseSeatIdList } from '../utils/selectionParams';
import SeatViewModal from '../components/SeatViewModal';
import { cn } from '@/lib/common/utils';

const PENDING_OTHER_SHOWTIME_CODE: string = 'PENDING_BOOKING_OTHER_SHOWTIME';
const SEAT_ALREADY_HELD_CODE: string = 'SEAT_ALREADY_HELD';

const OCCUPIED_SEAT_NOTICES: Record<Exclude<SeatAvailability, 'AVAILABLE'>, string> = {
   HELD: 'Ghế đang được giữ bởi người khác.',
   SOLD: 'Ghế này đã được bán.',
   UNAVAILABLE: 'Ghế này đang bảo trì, không thể chọn.',
};

interface SuggestedSeatsNoticeProps {
   seatLabels: string[];
   unavailableSeatLabels: string[];
   exceedsLimit: boolean;
   isHolding: boolean;
   isDisabled: boolean;
   onHold: () => void;
   onDismiss: () => void;
}

function SuggestedSeatsNotice({
   seatLabels,
   unavailableSeatLabels,
   exceedsLimit,
   isHolding,
   isDisabled,
   onHold,
   onDismiss,
}: SuggestedSeatsNoticeProps): ReactElement {
   const hasUnavailableSeat: boolean = unavailableSeatLabels.length > 0;

   return (
      <div className="space-y-2 rounded-xl bg-brand-50 p-3 text-sm text-brand-900 ring-1 ring-brand-200">
         <p className="flex flex-wrap items-center gap-1.5 font-semibold">
            <Sparkles className="size-4 text-brand-600" aria-hidden="true" />
            Trợ lý gợi ý ghế
            {seatLabels.map((seatLabel) => (
               <span
                  key={seatLabel}
                  className="rounded-md bg-white px-1.5 py-0.5 text-xs font-bold ring-1 ring-brand-200"
               >
                  {seatLabel}
               </span>
            ))}
         </p>
         {hasUnavailableSeat && (
            <p className="text-xs text-danger-700">
               Ghế {unavailableSeatLabels.join(', ')} vừa có người chọn. Bạn chọn ghế khác trên sơ đồ nhé.
            </p>
         )}
         {!hasUnavailableSeat && exceedsLimit && (
            <p className="text-xs text-danger-700">
               Mỗi lần đặt tối đa {MAX_SEATS_PER_BOOKING} ghế. Bỏ bớt ghế đang giữ để chọn các ghế gợi ý.
            </p>
         )}
         <div className="flex flex-wrap gap-2">
            {!hasUnavailableSeat && !exceedsLimit && (
               <Button size="sm" isLoading={isHolding} disabled={isDisabled} onClick={onHold}>
                  Chọn các ghế này
               </Button>
            )}
            <Button size="sm" variant="ghost" disabled={isHolding} onClick={onDismiss}>
               Bỏ gợi ý
            </Button>
         </div>
      </div>
   );
}

export function SeatSelectionPage(): ReactElement {
   const { movieSlug: movieSlugParam, showtimeId: showtimeIdParam } = useParams<{
      movieSlug: string;
      showtimeId: string;
   }>();
   const showtimeId: number | null = parsePositiveInteger(showtimeIdParam ?? null);
   const [searchParams, setSearchParams]: [URLSearchParams, SetURLSearchParams] = useSearchParams();
   const suggestedSeatIdsParam: string | null = searchParams.get(SUGGESTED_SEATS_PARAM);
   const suggestedSeatIds: number[] = useMemo(
      () => parseSeatIdList(suggestedSeatIdsParam, MAX_SEATS_PER_BOOKING),
      [suggestedSeatIdsParam],
   );
   const queryClient: QueryClient = useQueryClient();
   const selectShowtime: (showtimeId: number) => void = useBookingStore((bookingState) => bookingState.selectShowtime);
   const setNotice: (notice: string | null) => void = useBookingStore((bookingState) => bookingState.setNotice);
   const notice: string | null = useBookingStore((bookingState) => bookingState.notice);
   const [conflictSeatId, setConflictSeatId] = useState<number | null>(null);
   const [previewSeatId, setPreviewSeatId] = useState<number | null>(null);
   const [isSeatViewEnabled, setIsSeatViewEnabled] = useState<boolean>(false);
   const seatTypesQuery: UseQueryResult<SeatType[]> = useSeatTypes();
   const seatMapQuery: UseQueryResult<ShowtimeSeatMap> = useQuery<ShowtimeSeatMap>({
      queryKey: showtimeSeatMapKey(showtimeId ?? 0),
      queryFn: () => getShowtimeSeatMap(showtimeId ?? 0),
      enabled: showtimeId !== null,
      retry: false,
   });
   const myHoldQuery: UseQueryResult<SeatHold> = useQuery<SeatHold>({
      queryKey: mySeatHoldKey(showtimeId ?? 0),
      queryFn: () => getMySeatHold(showtimeId ?? 0),
      enabled: showtimeId !== null,
   });
   const connectionState: ConnectionState = useSeatMapRealtime(seatMapQuery.isSuccess ? showtimeId : null);
   const showtimeSeatMap: ShowtimeSeatMap | undefined = seatMapQuery.data;
   const myHold: SeatHold | undefined = myHoldQuery.data;
   const mySeatIds: Set<number> = useMemo(
      () => new Set<number>((myHold?.seats ?? []).map((heldSeat) => heldSeat.seatId)),
      [myHold],
   );
   const remainingSeconds: number | null = useHoldCountdown(
      myHold?.expiresAt ?? null,
      myHold?.serverTime ?? null,
      myHoldQuery.dataUpdatedAt,
   );

   function applySeatChange(seatId: number, state: SeatAvailability): void {
      if (showtimeId === null) {
         return;
      }
      queryClient.setQueryData<ShowtimeSeatMap>(showtimeSeatMapKey(showtimeId), (previousShowtimeSeatMap) =>
         previousShowtimeSeatMap === undefined
            ? previousShowtimeSeatMap
            : applySeatStatusMessage(previousShowtimeSeatMap, {
                 showtimeId,
                 changes: [{ seatId, state }],
                 occurredAt: new Date().toISOString(),
              }),
      );
   }

   function handleHoldFailure(error: unknown, seatId: number): void {
      const errorCode: string | null = getErrorCode(error);
      if (errorCode === PENDING_OTHER_SHOWTIME_CODE) {
         setConflictSeatId(seatId);
         setNotice(null);
         return;
      }
      setNotice(errorCode === SEAT_ALREADY_HELD_CODE ? 'Ghế vừa có người chọn.' : getErrorMessage(error));
      void queryClient.invalidateQueries({ queryKey: showtimeSeatMapKey(showtimeId ?? 0) });
      void queryClient.invalidateQueries({ queryKey: mySeatHoldKey(showtimeId ?? 0) });
   }

   const holdMutation = useMutation<SeatHold, unknown, number>({
      mutationFn: (seatId: number) => holdSeat(showtimeId ?? 0, seatId),
      onSuccess(seatHold: SeatHold, seatId: number): void {
         queryClient.setQueryData<SeatHold>(mySeatHoldKey(showtimeId ?? 0), seatHold);
         applySeatChange(seatId, 'HELD');
         setNotice(null);
         setConflictSeatId(null);
      },
      onError: handleHoldFailure,
   });
   const releaseMutation = useMutation<SeatHold, unknown, number>({
      mutationFn: (seatId: number) => releaseSeat(showtimeId ?? 0, seatId),
      onSuccess(seatHold: SeatHold, seatId: number): void {
         queryClient.setQueryData<SeatHold>(mySeatHoldKey(showtimeId ?? 0), seatHold);
         applySeatChange(seatId, 'AVAILABLE');
         setNotice(null);
      },
      onError(error: unknown): void {
         setNotice(getErrorMessage(error));
      },
   });
   const replaceBookingMutation = useMutation<void, unknown, number>({
      mutationFn: async (seatId: number): Promise<void> => {
         await cancelPendingBooking();
         await holdSeat(showtimeId ?? 0, seatId);
      },
      onSuccess(): void {
         setConflictSeatId(null);
         void queryClient.invalidateQueries({ queryKey: mySeatHoldKey(showtimeId ?? 0) });
         void queryClient.invalidateQueries({ queryKey: showtimeSeatMapKey(showtimeId ?? 0) });
      },
      onError(error: unknown): void {
         setNotice(getErrorMessage(error));
      },
   });
   const holdSuggestedSeatsMutation = useMutation<SeatHold | null, unknown, number[]>({
      mutationFn: async (seatIds: number[]): Promise<SeatHold | null> => {
         let latestSeatHold: SeatHold | null = null;
         for (const seatId of seatIds) {
            latestSeatHold = await holdSeat(showtimeId ?? 0, seatId);
         }
         return latestSeatHold;
      },
      onSuccess(seatHold: SeatHold | null): void {
         if (seatHold !== null) {
            queryClient.setQueryData<SeatHold>(mySeatHoldKey(showtimeId ?? 0), seatHold);
         }
         void queryClient.invalidateQueries({ queryKey: showtimeSeatMapKey(showtimeId ?? 0) });
         setNotice(null);
         setConflictSeatId(null);
      },
      onError(error: unknown, seatIds: number[]): void {
         handleHoldFailure(error, seatIds[0]);
      },
   });
   const isBusy: boolean =
      holdMutation.isPending ||
      releaseMutation.isPending ||
      replaceBookingMutation.isPending ||
      holdSuggestedSeatsMutation.isPending;
   const holdingSeatId: number | null = holdMutation.isPending ? holdMutation.variables : null;
   const releasingSeatId: number | null = releaseMutation.isPending ? releaseMutation.variables : null;
   const displayedSeatIds: Set<number> = useMemo(
      () => buildDisplayedSeatIds(mySeatIds, holdingSeatId, releasingSeatId),
      [mySeatIds, holdingSeatId, releasingSeatId],
   );

   useEffect((): void => {
      if (showtimeId !== null) {
         selectShowtime(showtimeId);
      }
   }, [showtimeId, selectShowtime]);

   useEffect((): void => {
      if (!showtimeSeatMap || myHoldQuery.isFetching) {
         return;
      }
      const hasLostSeat: boolean = showtimeSeatMap.seats.some(
         (showtimeSeat) => mySeatIds.has(showtimeSeat.id) && showtimeSeat.state !== 'HELD',
      );
      if (hasLostSeat) {
         void myHoldQuery.refetch();
      }
   }, [showtimeSeatMap, mySeatIds, myHoldQuery]);

   useEffect((): void => {
      if (remainingSeconds === 0 && myHold?.expiresAt) {
         setNotice('Đã hết thời gian giữ ghế. Vui lòng chọn lại ghế.');
         void queryClient.invalidateQueries({ queryKey: mySeatHoldKey(showtimeId ?? 0) });
         void queryClient.invalidateQueries({ queryKey: showtimeSeatMapKey(showtimeId ?? 0) });
      }
   }, [remainingSeconds, myHold, setNotice, queryClient, showtimeId]);

   const gridSeats: GridSeat[] = useMemo(
      () =>
         (showtimeSeatMap?.seats ?? []).map((showtimeSeat) =>
            toGridSeat(
               showtimeSeat.id === releasingSeatId ? { ...showtimeSeat, state: 'AVAILABLE' } : showtimeSeat,
               displayedSeatIds.has(showtimeSeat.id),
            ),
         ),
      [showtimeSeatMap, displayedSeatIds, releasingSeatId],
   );
   const orphanSeatLabels: string[] = useMemo(
      (): string[] => findOrphanSeatLabels(showtimeSeatMap?.seats ?? [], displayedSeatIds),
      [showtimeSeatMap, displayedSeatIds],
   );
   const orphanSeatMessage: string | null =
      orphanSeatLabels.length > 0 ? buildOrphanSeatMessage(orphanSeatLabels) : null;
   const heldShowtimeSeats: ShowtimeSeat[] = useMemo(
      () =>
         (showtimeSeatMap?.seats ?? [])
            .filter((showtimeSeat) => displayedSeatIds.has(showtimeSeat.id))
            .sort(compareShowtimeSeats),
      [showtimeSeatMap, displayedSeatIds],
   );
   const selectedSeatLabels: Set<string> = new Set<string>(heldShowtimeSeats.map(getShowtimeSeatLabel));
   const pendingSuggestedShowtimeSeats: ShowtimeSeat[] = useMemo(
      () =>
         (showtimeSeatMap?.seats ?? [])
            .filter(
               (showtimeSeat) => suggestedSeatIds.includes(showtimeSeat.id) && !displayedSeatIds.has(showtimeSeat.id),
            )
            .sort(compareShowtimeSeats),
      [showtimeSeatMap, suggestedSeatIds, displayedSeatIds],
   );
   const highlightedSeatLabels: Set<string> = new Set<string>(pendingSuggestedShowtimeSeats.map(getShowtimeSeatLabel));

   if (showtimeId === null) {
      return (
         <section className="mx-auto w-full max-w-4xl space-y-4 px-4 py-12 sm:px-6">
            <Alert variant="error">Đường dẫn suất chiếu không hợp lệ.</Alert>
            <Link to="/movies" className="text-sm font-semibold text-brand-700">
               Về danh sách phim
            </Link>
         </section>
      );
   }
   if (seatMapQuery.isPending) {
      return <FullPageSpinner />;
   }
   if (seatMapQuery.isError || !showtimeSeatMap) {
      return (
         <section className="mx-auto w-full max-w-4xl space-y-4 px-4 py-12 sm:px-6">
            <Alert variant="error">{getErrorMessage(seatMapQuery.error)}</Alert>
            <Link to="/movies" className="text-sm font-semibold text-brand-700">
               Về danh sách phim
            </Link>
         </section>
      );
   }

   const seatMap: ShowtimeSeatMap = showtimeSeatMap;
   if (seatMap.movieSlug !== movieSlugParam) {
      return <Navigate to={getSeatSelectionPath(seatMap.movieSlug, seatMap.showtimeId)} replace />;
   }
   const priceBySeatId: Map<number, number> = new Map<number, number>(
      (myHold?.seats ?? []).map((heldSeat) => [heldSeat.seatId, heldSeat.price]),
   );
   const summarySeats: SummarySeat[] = heldShowtimeSeats.map((showtimeSeat) => ({
      id: showtimeSeat.id,
      label: getShowtimeSeatLabel(showtimeSeat),
      price: priceBySeatId.get(showtimeSeat.id) ?? showtimeSeat.price,
   }));

   function toggleSeat(showtimeSeat: ShowtimeSeat): void {
      if (isBusy) {
         return;
      }
      if (mySeatIds.has(showtimeSeat.id)) {
         releaseMutation.mutate(showtimeSeat.id);
         return;
      }
      if (showtimeSeat.state !== 'AVAILABLE') {
         setNotice(OCCUPIED_SEAT_NOTICES[showtimeSeat.state]);
         return;
      }
      if (mySeatIds.size >= MAX_SEATS_PER_BOOKING) {
         setNotice(`Bạn chỉ có thể chọn tối đa ${MAX_SEATS_PER_BOOKING} ghế cho mỗi lần đặt.`);
         return;
      }
      setNotice(null);
      holdMutation.mutate(showtimeSeat.id);
   }

   function handleSeatPick(gridSeat: GridSeat): void {
      const pickedShowtimeSeat: ShowtimeSeat | undefined = seatMap.seats.find(
         (showtimeSeat) => showtimeSeat.id === gridSeat.id,
      );
      if (!pickedShowtimeSeat || isBusy) {
         return;
      }
      const isPickedByMe: boolean = mySeatIds.has(pickedShowtimeSeat.id);
      if (!isPickedByMe && pickedShowtimeSeat.state !== 'AVAILABLE') {
         setNotice(OCCUPIED_SEAT_NOTICES[pickedShowtimeSeat.state]);
         return;
      }
      if (isSeatViewEnabled) {
         setNotice(null);
         setPreviewSeatId(pickedShowtimeSeat.id);
         return;
      }
      toggleSeat(pickedShowtimeSeat);
   }

   function handleToggleSeatFromView(seatId: number): void {
      const toggledShowtimeSeat: ShowtimeSeat | undefined = seatMap.seats.find(
         (showtimeSeat) => showtimeSeat.id === seatId,
      );
      setPreviewSeatId(null);
      if (toggledShowtimeSeat) {
         toggleSeat(toggledShowtimeSeat);
      }
   }

   function handleClosePreview(): void {
      setPreviewSeatId(null);
   }

   function handleToggleSeatView(): void {
      setIsSeatViewEnabled((previousIsSeatViewEnabled) => !previousIsSeatViewEnabled);
   }

   function handleHoldSuggestedSeats(): void {
      if (isBusy || pendingSuggestedShowtimeSeats.length === 0) {
         return;
      }
      setNotice(null);
      holdSuggestedSeatsMutation.mutate(pendingSuggestedShowtimeSeats.map((showtimeSeat) => showtimeSeat.id));
   }

   function handleDismissSuggestion(): void {
      const nextSearchParams: URLSearchParams = new URLSearchParams(searchParams);
      nextSearchParams.delete(SUGGESTED_SEATS_PARAM);
      setSearchParams(nextSearchParams, { replace: true });
   }

   function handleReplaceBooking(): void {
      if (conflictSeatId !== null) {
         replaceBookingMutation.mutate(conflictSeatId);
      }
   }

   return (
      <div className="mx-auto w-full max-w-6xl space-y-6 px-4 pb-28 pt-8 sm:px-6 lg:px-12 lg:pb-8">
         <div className="space-y-4">
            <Link
               to={`${getMovieBookingPath(seatMap.movieSlug)}?showtime=${seatMap.showtimeId}`}
               className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700"
            >
               <ArrowLeft className="size-4" aria-hidden="true" />
               Đổi suất chiếu
            </Link>
            <h1 className="text-2xl font-extrabold text-ink-900">Chọn ghế: {seatMap.movieTitle}</h1>
            <BookingStepper
               currentStepIndex={1}
               stepPaths={[getShowtimeSelectionPath(seatMap.movieSlug, seatMap.showtimeId)]}
            />
         </div>

         <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
            <section className="space-y-5 rounded-2xl border border-ink-200 bg-white p-5 shadow-xs sm:p-6">
               <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                     <h2 className="text-lg font-bold text-ink-900">Sơ đồ ghế · {seatMap.hallName}</h2>
                     <p className="mt-0.5 text-xs text-ink-500">
                        {isSeatViewEnabled
                           ? 'Bấm vào một ghế để xem góc nhìn thật từ chỗ ngồi đó.'
                           : 'Bấm vào ghế để chọn hoặc bỏ chọn. Bật Xem 3D từ ghế nếu muốn xem góc nhìn thật.'}
                     </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                     <button
                        type="button"
                        role="switch"
                        aria-checked={isSeatViewEnabled}
                        onClick={handleToggleSeatView}
                        className={cn(
                           'inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ring-1 transition-colors focus-visible:outline-2 focus-visible:outline-brand-500',
                           isSeatViewEnabled
                              ? 'bg-brand-50 text-brand-700 ring-brand-300'
                              : 'bg-white text-ink-500 ring-ink-200 hover:bg-ink-50',
                        )}
                     >
                        <Box className="size-3.5" aria-hidden="true" />
                        Xem 3D từ ghế
                     </button>
                     <ConnectionBadge connectionState={connectionState} />
                  </div>
               </div>
               {notice && <Alert variant="info">{notice}</Alert>}
               {conflictSeatId !== null && (
                  <Alert variant="error">
                     <span className="block">
                        Bạn đang giữ ghế ở một suất chiếu khác. Hủy lượt giữ ghế đó để chọn ghế ở suất này?
                     </span>
                     <Button
                        size="sm"
                        className="mt-2"
                        isLoading={replaceBookingMutation.isPending}
                        onClick={handleReplaceBooking}
                     >
                        Hủy lượt giữ cũ và tiếp tục
                     </Button>
                  </Alert>
               )}
               {pendingSuggestedShowtimeSeats.length > 0 && (
                  <SuggestedSeatsNotice
                     seatLabels={pendingSuggestedShowtimeSeats.map(getShowtimeSeatLabel)}
                     unavailableSeatLabels={pendingSuggestedShowtimeSeats
                        .filter((showtimeSeat) => showtimeSeat.state !== 'AVAILABLE')
                        .map(getShowtimeSeatLabel)}
                     exceedsLimit={mySeatIds.size + pendingSuggestedShowtimeSeats.length > MAX_SEATS_PER_BOOKING}
                     isHolding={holdSuggestedSeatsMutation.isPending}
                     isDisabled={isBusy}
                     onHold={handleHoldSuggestedSeats}
                     onDismiss={handleDismissSuggestion}
                  />
               )}
               {gridSeats.length === 0 ? (
                  <p className="py-10 text-center text-sm text-ink-500">Phòng chiếu này chưa có sơ đồ ghế.</p>
               ) : (
                  <SeatGrid
                     rows={getLayoutRowLetters(seatMap.rows)}
                     columns={seatMap.columns}
                     seats={gridSeats}
                     ariaLabel={`Sơ đồ ghế ${seatMap.hallName}`}
                     selectedSeatLabels={selectedSeatLabels}
                     highlightedSeatLabels={highlightedSeatLabels}
                     onSeatPick={handleSeatPick}
                     showSeatLabels={false}
                  />
               )}
               <SeatLegend
                  seatTypes={seatTypesQuery.data ?? []}
                  showMaintenance={seatMap.seats.some((showtimeSeat) => showtimeSeat.state === 'UNAVAILABLE')}
                  bookingStates={['selected', 'held', 'sold']}
               />
            </section>

            {previewSeatId !== null && (
               <SeatViewModal
                  seatMap={seatMap}
                  viewSeatId={previewSeatId}
                  selectedSeatIds={displayedSeatIds}
                  seatTypes={seatTypesQuery.data ?? []}
                  isBusy={isBusy}
                  onChangeSeat={setPreviewSeatId}
                  onToggleSeat={handleToggleSeatFromView}
                  onClose={handleClosePreview}
               />
            )}

            <BookingSummaryAside
               movieTitle={seatMap.movieTitle}
               posterUrl={seatMap.posterUrl}
               rated={seatMap.rated}
               durationMinutes={seatMap.durationMinutes}
               summaryShowtime={{
                  cinemaName: seatMap.cinemaName,
                  hallName: seatMap.hallName,
                  screenType: seatMap.screenType,
                  startTime: seatMap.startTime,
                  endTime: seatMap.endTime,
               }}
               priceFrom={null}
               summarySeats={summarySeats}
               actionLabel="Tiếp tục"
               actionTo={
                  summarySeats.length > 0 && orphanSeatMessage === null
                     ? getFnbSelectionPath(seatMap.movieSlug, seatMap.showtimeId)
                     : null
               }
               actionHint={
                  orphanSeatMessage === null
                     ? 'Ghế được giữ trong 10 phút kể từ lúc chọn ghế đầu tiên.'
                     : orphanSeatMessage
               }
               isActionHintWarning={orphanSeatMessage !== null}
               holdRemainingSeconds={remainingSeconds}
               collapsibleOnMobile
            />
         </div>
      </div>
   );
}

export default SeatSelectionPage;
