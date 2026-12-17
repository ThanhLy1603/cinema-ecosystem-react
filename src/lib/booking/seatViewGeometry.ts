import { getRowIndex } from '@/lib/cinema/seatMap';
import type { SeatAvailability } from '@/types/booking/seatMap';
import type { ScreenType } from '@/types/cinema/cinema';

export interface SeatViewSeat {
   id: number;
   row: string;
   number: number;
   span: number;
   type: string;
   state: SeatAvailability;
}

export interface SeatViewLayout {
   rowCount: number;
   columns: number;
   hallWidth: number;
   screenWidth: number;
   screenHeight: number;
   screenBottom: number;
   firstRowDistance: number;
   backDistance: number;
   ceilingHeight: number;
}

export interface SeatViewPoint {
   x: number;
   y: number;
   z: number;
}

export type SeatViewSide = 'LEFT' | 'RIGHT' | 'CENTER';

export interface SeatViewMetrics {
   distanceMeters: number;
   fieldOfViewDegrees: number;
   offsetMeters: number;
   offsetSide: SeatViewSide;
}

export type SeatViewDirection = 'LEFT' | 'RIGHT' | 'FRONT' | 'BACK';

export const SEAT_VIEW_CELL_PITCH: number = 0.6;
export const SEAT_VIEW_ROW_PITCH: number = 1.15;
export const SEAT_VIEW_ROW_RISE: number = 0.2;
export const SEAT_VIEW_EYE_HEIGHT: number = 1.15;

const SIDE_MARGIN: number = 2.8;
const MIN_HALL_WIDTH: number = 9;
const MIN_SCREEN_WIDTH: number = 8;
const MAX_SCREEN_WIDTH: number = 24;
const CENTER_TOLERANCE: number = 0.15;

const SCREEN_ASPECT_RATIOS: Record<ScreenType, number> = {
   '2D': 1.85,
   '3D': 1.85,
   '4DX': 1.85,
   IMAX: 1.6,
};

const SCREEN_BOTTOMS: Record<ScreenType, number> = {
   '2D': 1.3,
   '3D': 1.3,
   '4DX': 1.3,
   IMAX: 0.9,
};

export function countSeatViewRows(seats: SeatViewSeat[]): number {
   return seats.reduce(
      (highestRowCount: number, seatViewSeat: SeatViewSeat) =>
         Math.max(highestRowCount, getRowIndex(seatViewSeat.row) + 1),
      1,
   );
}

export function buildSeatViewLayout(rowCount: number, columns: number, screenType: ScreenType): SeatViewLayout {
   const hallWidth: number = Math.max(MIN_HALL_WIDTH, columns * SEAT_VIEW_CELL_PITCH + SIDE_MARGIN);
   const screenWidth: number = Math.min(MAX_SCREEN_WIDTH, Math.max(MIN_SCREEN_WIDTH, hallWidth - 1.2));
   const screenHeight: number = screenWidth / SCREEN_ASPECT_RATIOS[screenType];
   const screenBottom: number = SCREEN_BOTTOMS[screenType];
   const firstRowDistance: number = Math.max(3.6, screenWidth * 0.42);
   const backDistance: number = firstRowDistance + rowCount * SEAT_VIEW_ROW_PITCH + 0.6;
   const lastRowFloor: number = (rowCount - 1) * SEAT_VIEW_ROW_RISE;
   const ceilingHeight: number = Math.max(screenBottom + screenHeight + 1.6, lastRowFloor + 4.8);
   return {
      rowCount,
      columns,
      hallWidth,
      screenWidth,
      screenHeight,
      screenBottom,
      firstRowDistance,
      backDistance,
      ceilingHeight,
   };
}

export function getSeatFloorHeight(rowIndex: number): number {
   return rowIndex * SEAT_VIEW_ROW_RISE;
}

export function getRowDistance(layout: SeatViewLayout, rowIndex: number): number {
   return layout.firstRowDistance + rowIndex * SEAT_VIEW_ROW_PITCH;
}

export function getSeatCenterX(layout: SeatViewLayout, seatViewSeat: SeatViewSeat): number {
   return (seatViewSeat.number - 1 + seatViewSeat.span / 2 - layout.columns / 2) * SEAT_VIEW_CELL_PITCH;
}

export function getSeatEyePoint(layout: SeatViewLayout, seatViewSeat: SeatViewSeat): SeatViewPoint {
   const rowIndex: number = getRowIndex(seatViewSeat.row);
   return {
      x: getSeatCenterX(layout, seatViewSeat),
      y: getSeatFloorHeight(rowIndex) + SEAT_VIEW_EYE_HEIGHT,
      z: getRowDistance(layout, rowIndex),
   };
}

export function getScreenCenterY(layout: SeatViewLayout): number {
   return layout.screenBottom + layout.screenHeight / 2;
}

export function getSeatViewMetrics(layout: SeatViewLayout, seatViewSeat: SeatViewSeat): SeatViewMetrics {
   const eyePoint: SeatViewPoint = getSeatEyePoint(layout, seatViewSeat);
   const fieldOfViewRadians: number = 2 * Math.atan(layout.screenWidth / 2 / eyePoint.z);
   const offsetMeters: number = Math.abs(eyePoint.x);
   let offsetSide: SeatViewSide = 'CENTER';
   if (offsetMeters > CENTER_TOLERANCE) {
      offsetSide = eyePoint.x < 0 ? 'LEFT' : 'RIGHT';
   }
   return {
      distanceMeters: eyePoint.z,
      fieldOfViewDegrees: (fieldOfViewRadians * 180) / Math.PI,
      offsetMeters,
      offsetSide,
   };
}

export function isSeatViewable(seatViewSeat: SeatViewSeat, selectedSeatIds: ReadonlySet<number>): boolean {
   return seatViewSeat.state === 'AVAILABLE' || selectedSeatIds.has(seatViewSeat.id);
}

export function findAdjacentSeat(
   layout: SeatViewLayout,
   seats: SeatViewSeat[],
   currentSeat: SeatViewSeat,
   direction: SeatViewDirection,
   selectedSeatIds: ReadonlySet<number>,
): SeatViewSeat | null {
   const currentRowIndex: number = getRowIndex(currentSeat.row);
   const currentX: number = getSeatCenterX(layout, currentSeat);
   const selectableSeats: SeatViewSeat[] = seats.filter(
      (seatViewSeat) => seatViewSeat.id !== currentSeat.id && isSeatViewable(seatViewSeat, selectedSeatIds),
   );

   if (direction === 'LEFT' || direction === 'RIGHT') {
      const sameRowSeats: SeatViewSeat[] = selectableSeats
         .filter((seatViewSeat) => seatViewSeat.row === currentSeat.row)
         .filter((seatViewSeat) =>
            direction === 'LEFT'
               ? getSeatCenterX(layout, seatViewSeat) < currentX
               : getSeatCenterX(layout, seatViewSeat) > currentX,
         );
      return pickNearestSeat(layout, sameRowSeats, currentX);
   }

   const step: number = direction === 'FRONT' ? -1 : 1;
   const rowIndexes: number[] = Array.from(
      new Set(selectableSeats.map((seatViewSeat) => getRowIndex(seatViewSeat.row))),
   )
      .filter((rowIndex) => (rowIndex - currentRowIndex) * step > 0)
      .sort((firstRowIndex, secondRowIndex) => (firstRowIndex - secondRowIndex) * step);
   if (rowIndexes.length === 0) {
      return null;
   }
   const targetRowIndex: number = rowIndexes[0];
   return pickNearestSeat(
      layout,
      selectableSeats.filter((seatViewSeat) => getRowIndex(seatViewSeat.row) === targetRowIndex),
      currentX,
   );
}

function pickNearestSeat(layout: SeatViewLayout, seats: SeatViewSeat[], targetX: number): SeatViewSeat | null {
   let nearestSeat: SeatViewSeat | null = null;
   let nearestDistance: number = Number.POSITIVE_INFINITY;
   for (const seatViewSeat of seats) {
      const distance: number = Math.abs(getSeatCenterX(layout, seatViewSeat) - targetX);
      if (distance < nearestDistance) {
         nearestDistance = distance;
         nearestSeat = seatViewSeat;
      }
   }
   return nearestSeat;
}
