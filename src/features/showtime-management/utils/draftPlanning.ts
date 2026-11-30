import { MINUTES_PER_DAY } from '@/lib/common/vietnamTime';
import { CLEANING_MINUTES } from './labels';
import { CLICK_SNAP_MINUTES } from './timeline';

export interface BusyInterval {
   startMinutes: number;
   occupiedUntilMinutes: number;
}

const SNAP_DISTANCE_MINUTES: number = 15;
const ESCAPE_DISTANCE_MINUTES: number = 30;
const DEFAULT_FIRST_START_MINUTES: number = 9 * 60;
const APPEND_LEAD_MINUTES: number = 5;
const LAST_START_MINUTES: number = MINUTES_PER_DAY - CLICK_SNAP_MINUTES;

function roundUpToStep(minutes: number): number {
   return Math.ceil(minutes / CLICK_SNAP_MINUTES) * CLICK_SNAP_MINUTES;
}

function roundDownToStep(minutes: number): number {
   return Math.floor(minutes / CLICK_SNAP_MINUTES) * CLICK_SNAP_MINUTES;
}

function clampStartMinutes(minutes: number): number {
   return Math.min(Math.max(minutes, 0), LAST_START_MINUTES);
}

export function toBusyInterval(startMinutes: number, durationMinutes: number): BusyInterval {
   return { startMinutes, occupiedUntilMinutes: startMinutes + durationMinutes + CLEANING_MINUTES };
}

export function overlapsAny(busyInterval: BusyInterval, otherBusyIntervals: BusyInterval[]): boolean {
   return otherBusyIntervals.some(
      (otherBusyInterval) =>
         busyInterval.startMinutes < otherBusyInterval.occupiedUntilMinutes &&
         otherBusyInterval.startMinutes < busyInterval.occupiedUntilMinutes,
   );
}

export function snapStartMinutes(rawMinutes: number, durationMinutes: number, busyIntervals: BusyInterval[]): number {
   const roundedMinutes: number = clampStartMinutes(Math.round(rawMinutes / CLICK_SNAP_MINUTES) * CLICK_SNAP_MINUTES);
   const edgeMinutes: number[] = busyIntervals
      .flatMap((busyInterval) => [
         roundUpToStep(busyInterval.occupiedUntilMinutes),
         roundDownToStep(busyInterval.startMinutes - durationMinutes - CLEANING_MINUTES),
      ])
      .filter(
         (minutes) =>
            minutes >= 0 &&
            minutes <= LAST_START_MINUTES &&
            !overlapsAny(toBusyInterval(minutes, durationMinutes), busyIntervals),
      )
      .sort(
         (firstMinutes, secondMinutes) => Math.abs(firstMinutes - rawMinutes) - Math.abs(secondMinutes - rawMinutes),
      );
   const maximumDistance: number = overlapsAny(toBusyInterval(roundedMinutes, durationMinutes), busyIntervals)
      ? ESCAPE_DISTANCE_MINUTES
      : SNAP_DISTANCE_MINUTES;
   return edgeMinutes.length > 0 && Math.abs(edgeMinutes[0] - rawMinutes) <= maximumDistance
      ? edgeMinutes[0]
      : roundedMinutes;
}

export function findAppendStartMinutes(busyIntervals: BusyInterval[], nowMinutes: number): number | null {
   const latestOccupiedMinutes: number = Math.max(
      0,
      ...busyIntervals.map((busyInterval) => busyInterval.occupiedUntilMinutes),
   );
   const hasStartOnThisDay: boolean = busyIntervals.some((busyInterval) => busyInterval.startMinutes >= 0);
   const followingMinutes: number = hasStartOnThisDay
      ? roundUpToStep(latestOccupiedMinutes)
      : Math.max(DEFAULT_FIRST_START_MINUTES, roundUpToStep(latestOccupiedMinutes));
   const startMinutes: number =
      followingMinutes > nowMinutes ? followingMinutes : roundUpToStep(nowMinutes + APPEND_LEAD_MINUTES);
   return startMinutes <= LAST_START_MINUTES ? startMinutes : null;
}

export function formatMinutesAsTime(minutes: number): string {
   const minutesOfDay: number = Math.round(minutes) % MINUTES_PER_DAY;
   const hours: string = String(Math.floor(minutesOfDay / 60)).padStart(2, '0');
   return `${hours}:${String(minutesOfDay % 60).padStart(2, '0')}`;
}

export function parseTimeAsMinutes(timeOfDay: string): number {
   const [hours, minutes]: number[] = timeOfDay.split(':').map(Number);
   return hours * 60 + minutes;
}
