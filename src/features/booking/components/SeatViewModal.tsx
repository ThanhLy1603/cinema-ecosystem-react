import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Eye, Minus, Plus, type LucideIcon } from 'lucide-react';
import { Suspense, lazy, useMemo, type ReactElement } from 'react';
import Button from '@/components/ui/Button';
import Modal from '@/components/common/Modal';
import {
   buildSeatViewLayout,
   countSeatViewRows,
   findAdjacentSeat,
   getSeatViewMetrics,
   type SeatViewDirection,
   type SeatViewLayout,
   type SeatViewMetrics,
   type SeatViewSeat,
} from '@/lib/booking/seatViewGeometry';
import { getShowtimeSeatLabel } from '@/lib/booking/seatLabels';
import { SEAT_STATE_FILLS, getRowIndex, getSeatTypeStyle } from '@/lib/cinema/seatMap';
import { formatVnd } from '@/lib/common/currencyFormat';
import { cn } from '@/lib/common/utils';
import type { ShowtimeSeat, ShowtimeSeatMap } from '@/types/booking/seatMap';
import type { SeatType } from '@/types/cinema/cinema';

const SeatViewCanvas = lazy(() => import('./SeatViewCanvas'));

interface SeatViewModalProps {
   seatMap: ShowtimeSeatMap;
   viewSeatId: number;
   selectedSeatIds: ReadonlySet<number>;
   seatTypes: SeatType[];
   isBusy: boolean;
   onChangeSeat: (seatId: number) => void;
   onToggleSeat: (seatId: number) => void;
   onClose: () => void;
}

interface DirectionControl {
   direction: SeatViewDirection;
   label: string;
   Icon: LucideIcon;
}

interface MiniMapLegendItem {
   label: string;
   fill: string;
}

interface SeatMiniMapProps {
   seatMap: ShowtimeSeatMap;
   viewSeatId: number;
   selectedSeatIds: ReadonlySet<number>;
}

const DIRECTION_CONTROLS: DirectionControl[] = [
   { direction: 'LEFT', label: 'Ghế bên trái', Icon: ArrowLeft },
   { direction: 'RIGHT', label: 'Ghế bên phải', Icon: ArrowRight },
   { direction: 'FRONT', label: 'Hàng phía trước', Icon: ArrowUp },
   { direction: 'BACK', label: 'Hàng phía sau', Icon: ArrowDown },
];

const MINI_MAP_CELL: number = 6;

function formatMeters(meters: number): string {
   return `${meters.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} m`;
}

function toSeatViewSeat(showtimeSeat: ShowtimeSeat): SeatViewSeat {
   return {
      id: showtimeSeat.id,
      row: showtimeSeat.row,
      number: showtimeSeat.number,
      span: showtimeSeat.span,
      type: showtimeSeat.type,
      state: showtimeSeat.state,
   };
}

const CURRENT_SEAT_FILL: string = '#3b79f0';
const MAINTENANCE_MINI_MAP_FILL: string = '#4b4860';

const MINI_MAP_LEGEND: MiniMapLegendItem[] = [
   { label: 'Thường', fill: getSeatTypeStyle('STANDARD').fill },
   { label: 'VIP', fill: getSeatTypeStyle('VIP').fill },
   { label: 'Đôi', fill: getSeatTypeStyle('SWEETBOX').fill },
   { label: 'Đang giữ', fill: SEAT_STATE_FILLS.held },
   { label: 'Đã bán', fill: SEAT_STATE_FILLS.sold },
   { label: 'Bạn chọn', fill: SEAT_STATE_FILLS.selected },
   { label: 'Đang xem', fill: CURRENT_SEAT_FILL },
];

function resolveMiniMapFill(showtimeSeat: ShowtimeSeat, isSelected: boolean): string {
   if (isSelected) {
      return SEAT_STATE_FILLS.selected;
   }
   if (showtimeSeat.state === 'SOLD') {
      return SEAT_STATE_FILLS.sold;
   }
   if (showtimeSeat.state === 'HELD') {
      return SEAT_STATE_FILLS.held;
   }
   if (showtimeSeat.state === 'UNAVAILABLE') {
      return MAINTENANCE_MINI_MAP_FILL;
   }
   return getSeatTypeStyle(showtimeSeat.type).fill;
}

function SeatMiniMap({ seatMap, viewSeatId, selectedSeatIds }: SeatMiniMapProps): ReactElement {
   const rowCount: number = countSeatViewRows(seatMap.seats.map(toSeatViewSeat));
   const width: number = seatMap.columns * MINI_MAP_CELL;
   const height: number = rowCount * MINI_MAP_CELL;
   return (
      <svg
         viewBox={`-2 -7 ${width + 4} ${height + 9}`}
         className="h-auto w-28 shrink-0"
         role="img"
         aria-label="Vị trí ghế trong phòng chiếu"
      >
         <path
            d={`M 2 -3 Q ${width / 2} -7 ${width - 2} -3`}
            fill="none"
            stroke="#c9b8ff"
            strokeWidth={1.4}
            strokeLinecap="round"
         />
         {seatMap.seats.map((showtimeSeat) => (
            <rect
               key={showtimeSeat.id}
               x={(showtimeSeat.number - 1) * MINI_MAP_CELL}
               y={getRowIndex(showtimeSeat.row) * MINI_MAP_CELL}
               width={showtimeSeat.span * MINI_MAP_CELL - 1.2}
               height={MINI_MAP_CELL - 1.2}
               rx={1.2}
               fill={resolveMiniMapFill(showtimeSeat, selectedSeatIds.has(showtimeSeat.id))}
            />
         ))}
         {seatMap.seats
            .filter((showtimeSeat) => showtimeSeat.id === viewSeatId)
            .map((showtimeSeat) => (
               <rect
                  key="current"
                  x={(showtimeSeat.number - 1) * MINI_MAP_CELL - 1}
                  y={getRowIndex(showtimeSeat.row) * MINI_MAP_CELL - 1}
                  width={showtimeSeat.span * MINI_MAP_CELL + 0.8}
                  height={MINI_MAP_CELL + 0.8}
                  rx={2}
                  fill={CURRENT_SEAT_FILL}
                  stroke="#ffffff"
                  strokeWidth={0.9}
               />
            ))}
      </svg>
   );
}

interface StatTileProps {
   value: string;
   caption: string;
}

function StatTile({ value, caption }: StatTileProps): ReactElement {
   return (
      <div className="rounded-lg bg-white/6 px-2.5 py-2 ring-1 ring-white/10">
         <p className="text-base font-bold leading-tight text-white">{value}</p>
         <p className="mt-0.5 text-[11px] leading-snug text-ink-300">{caption}</p>
      </div>
   );
}

export function SeatViewModal({
   seatMap,
   viewSeatId,
   selectedSeatIds,
   seatTypes,
   isBusy,
   onChangeSeat,
   onToggleSeat,
   onClose,
}: SeatViewModalProps): ReactElement {
   const seatViewSeats: SeatViewSeat[] = useMemo(() => seatMap.seats.map(toSeatViewSeat), [seatMap.seats]);
   const rowCount: number = useMemo(() => countSeatViewRows(seatViewSeats), [seatViewSeats]);
   const layout: SeatViewLayout = useMemo(
      () => buildSeatViewLayout(rowCount, seatMap.columns, seatMap.screenType),
      [rowCount, seatMap.columns, seatMap.screenType],
   );
   const viewShowtimeSeat: ShowtimeSeat | undefined = seatMap.seats.find(
      (showtimeSeat) => showtimeSeat.id === viewSeatId,
   );
   const viewSeat: SeatViewSeat | undefined = seatViewSeats.find((seatViewSeat) => seatViewSeat.id === viewSeatId);

   if (!viewShowtimeSeat || !viewSeat) {
      return <></>;
   }

   const metrics: SeatViewMetrics = getSeatViewMetrics(layout, viewSeat);
   const isMine: boolean = selectedSeatIds.has(viewSeat.id);
   const isAvailable: boolean = viewShowtimeSeat.state === 'AVAILABLE';
   const seatTypeName: string = seatTypes.find((seatType) => seatType.code === viewSeat.type)?.name ?? viewSeat.type;
   const seatLabel: string =
      viewSeat.span > 1 ? `${viewSeat.number}-${viewSeat.number + viewSeat.span - 1}` : String(viewSeat.number);
   const offsetCaption: string =
      metrics.offsetSide === 'CENTER'
         ? 'chính giữa phòng'
         : `lệch ${metrics.offsetSide === 'LEFT' ? 'trái' : 'phải'} so với giữa phòng`;
   const unavailableLabel: string = viewShowtimeSeat.state === 'SOLD' ? 'Ghế đã được bán' : 'Ghế đang được giữ';

   function handleDirection(direction: SeatViewDirection): void {
      const adjacentSeat: SeatViewSeat | null = findAdjacentSeat(
         layout,
         seatViewSeats,
         viewSeat as SeatViewSeat,
         direction,
         selectedSeatIds,
      );
      if (adjacentSeat !== null) {
         onChangeSeat(adjacentSeat.id);
      }
   }

   function handleToggle(): void {
      onToggleSeat(viewSeatId);
   }

   return (
      <Modal
         title={`Xem góc nhìn từ ghế ${getShowtimeSeatLabel(viewShowtimeSeat)}`}
         onClose={onClose}
         size="full"
         isFlush
         hideTitle
      >
         <div className="relative flex min-h-0 flex-1 flex-col overflow-y-auto bg-[#07050f] lg:block lg:overflow-hidden">
            <div className="relative h-[min(56dvh,32rem)] lg:h-[calc(100dvh-2rem)]">
               <Suspense
                  fallback={
                     <div className="grid size-full place-items-center text-sm text-ink-300" role="status">
                        Đang dựng phòng chiếu...
                     </div>
                  }
               >
                  <SeatViewCanvas
                     layout={layout}
                     seats={seatViewSeats}
                     screenType={seatMap.screenType}
                     posterUrl={seatMap.posterUrl}
                     trailerUrl={seatMap.trailerUrl}
                     movieTitle={seatMap.movieTitle}
                     viewSeat={viewSeat}
                     selectedSeatIds={selectedSeatIds}
                  />
               </Suspense>
               <span className="pointer-events-none absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-black/55 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm">
                  <Eye className="size-3.5" aria-hidden="true" />
                  Xem từ ghế {getShowtimeSeatLabel(viewShowtimeSeat)}
               </span>
            </div>

            <aside className="space-y-3 bg-[#0e0b20] p-4 text-white lg:absolute lg:bottom-4 lg:left-4 lg:w-85 lg:rounded-2xl lg:bg-[#0e0b20]/88 lg:shadow-2xl lg:ring-1 lg:ring-white/12 lg:backdrop-blur-md">
               <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                     <p className="text-[11px] font-bold tracking-wide text-brand-300">Góc nhìn từ ghế</p>
                     <h3 className="mt-0.5 text-xl font-extrabold leading-tight">
                        Hàng {viewSeat.row}, ghế {seatLabel}
                     </h3>
                     <p className="mt-1 text-xs text-ink-300">
                        {seatTypeName} · {seatMap.hallName} · {seatMap.screenType}
                     </p>
                  </div>
                  <SeatMiniMap seatMap={seatMap} viewSeatId={viewSeatId} selectedSeatIds={selectedSeatIds} />
               </div>

               <div className="grid grid-cols-3 gap-2">
                  <StatTile value={formatMeters(metrics.distanceMeters)} caption="đến màn hình" />
                  <StatTile value={`${Math.round(metrics.fieldOfViewDegrees)}°`} caption="góc nhìn màn hình" />
                  <StatTile value={formatMeters(metrics.offsetMeters)} caption={offsetCaption} />
               </div>

               <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-ink-300">
                  {MINI_MAP_LEGEND.map((miniMapLegendItem) => (
                     <li key={miniMapLegendItem.label} className="flex items-center gap-1.5">
                        <span
                           className="size-2.5 rounded-xs"
                           style={{ backgroundColor: miniMapLegendItem.fill }}
                           aria-hidden="true"
                        />
                        {miniMapLegendItem.label}
                     </li>
                  ))}
               </ul>

               <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold text-ink-300">Xem ghế khác</span>
                  <div className="ml-auto flex gap-1.5">
                     {DIRECTION_CONTROLS.map(({ direction, label, Icon }) => (
                        <button
                           key={direction}
                           type="button"
                           aria-label={label}
                           title={label}
                           disabled={
                              findAdjacentSeat(layout, seatViewSeats, viewSeat, direction, selectedSeatIds) === null
                           }
                           onClick={() => handleDirection(direction)}
                           className="grid size-8 place-items-center rounded-lg bg-white/8 text-white ring-1 ring-white/12 transition-colors hover:bg-white/16 focus-visible:outline-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-30"
                        >
                           <Icon className="size-4" aria-hidden="true" />
                        </button>
                     ))}
                  </div>
               </div>

               <Button
                  fullWidth
                  size="lg"
                  variant={isMine ? 'destructive' : 'primary'}
                  disabled={!isMine && !isAvailable}
                  isLoading={isBusy}
                  icon={
                     isMine ? (
                        <Minus className="size-4" aria-hidden="true" />
                     ) : (
                        <Plus className="size-4" aria-hidden="true" />
                     )
                  }
                  onClick={handleToggle}
                  className={cn(!isMine && !isAvailable && 'bg-white/10 text-ink-300 shadow-none')}
               >
                  {isMine
                     ? 'Bỏ chọn ghế'
                     : isAvailable
                       ? `Chọn ghế · ${formatVnd(viewShowtimeSeat.price)}`
                       : unavailableLabel}
               </Button>
            </aside>
         </div>
      </Modal>
   );
}

export default SeatViewModal;
