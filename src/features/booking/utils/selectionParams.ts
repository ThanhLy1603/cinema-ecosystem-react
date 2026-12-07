export function parsePositiveInteger(value: string | null): number | null {
   if (value === null) {
      return null;
   }
   const parsedNumber: number = Number(value);
   return Number.isInteger(parsedNumber) && parsedNumber > 0 ? parsedNumber : null;
}

export const MAX_MONTHS_AHEAD: number = 6;

export function parseSeatIdList(value: string | null, maxCount: number): number[] {
   if (value === null) {
      return [];
   }
   const seatIds: number[] = value
      .split(',')
      .map((seatIdText) => parsePositiveInteger(seatIdText.trim()))
      .filter((seatId): seatId is number => seatId !== null);
   return [...new Set<number>(seatIds)].slice(0, maxCount);
}
