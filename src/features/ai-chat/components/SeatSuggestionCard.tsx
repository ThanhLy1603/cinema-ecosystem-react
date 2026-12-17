import { Armchair } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { getSuggestedSeatSelectionPath } from '@/lib/booking/bookingPaths';
import { getSeatLabel, getSeatTypeStyle } from '@/lib/cinema/seatMap';
import { formatVnd } from '@/lib/common/currencyFormat';
import { formatDayMonth, toVietnamDate, toVietnamTimeOfDay } from '@/lib/common/vietnamTime';
import type { AiSeatSuggestionCard } from '@/types/ai/aiChat';
import type { SeatSuggestionOption } from '@/types/booking/seatSuggestion';

interface SeatSuggestionCardProps {
   aiSeatSuggestionCard: AiSeatSuggestionCard;
   onNavigate: () => void;
}

function describeSeatTypes(seatSuggestionOption: SeatSuggestionOption): string {
   const seatTypeCodes: string[] = [
      ...new Set<string>(seatSuggestionOption.seats.map((suggestedSeat) => suggestedSeat.type)),
   ];
   return seatTypeCodes.map((seatTypeCode) => getSeatTypeStyle(seatTypeCode).label).join(' và ');
}

export function SeatSuggestionCard({ aiSeatSuggestionCard, onNavigate }: SeatSuggestionCardProps): ReactElement {
   const { suggestion } = aiSeatSuggestionCard;
   const startDate: string = toVietnamDate(suggestion.startTime);

   return (
      <section className="w-full rounded-xl bg-white p-3 ring-1 ring-ink-200">
         <h3 className="flex items-center gap-1.5 text-xs font-semibold text-ink-500">
            <Armchair className="size-3.5" aria-hidden="true" />
            Gợi ý ghế · {suggestion.quantity} ghế
         </h3>
         <p className="mt-1 truncate text-sm font-bold text-ink-900">{suggestion.movieTitle}</p>
         <p className="truncate text-xs text-ink-500">
            {suggestion.cinemaName} · {suggestion.hallName} · {toVietnamTimeOfDay(suggestion.startTime)}{' '}
            {formatDayMonth(startDate)}
         </p>
         <ol className="mt-2.5 space-y-2">
            {suggestion.options.map((seatSuggestionOption, optionIndex) => {
               const seatLabels: string[] = seatSuggestionOption.seats.map((suggestedSeat) =>
                  getSeatLabel(suggestedSeat.row, suggestedSeat.number),
               );
               return (
                  <li key={seatLabels.join('-')}>
                     <Link
                        to={getSuggestedSeatSelectionPath(
                           suggestion.movieSlug,
                           suggestion.showtimeId,
                           seatSuggestionOption.seats.map((suggestedSeat) => suggestedSeat.id),
                        )}
                        onClick={onNavigate}
                        aria-label={`Mở sơ đồ ghế với phương án ${optionIndex + 1}: ghế ${seatLabels.join(', ')}`}
                        className="block rounded-lg bg-brand-50 px-2.5 py-2 ring-1 ring-brand-200 transition-colors hover:bg-brand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                     >
                        <span className="flex flex-wrap items-center gap-1">
                           <span className="mr-1 text-xs font-semibold text-ink-500">Phương án {optionIndex + 1}</span>
                           {seatLabels.map((seatLabel) => (
                              <span
                                 key={seatLabel}
                                 className="rounded-md bg-white px-1.5 py-0.5 text-xs font-bold text-brand-800 ring-1 ring-brand-200"
                              >
                                 {seatLabel}
                              </span>
                           ))}
                           {seatSuggestionOption.nearAisle && (
                              <span className="rounded-full bg-ink-100 px-2 py-0.5 text-xs font-medium text-ink-600">
                                 Cạnh lối đi
                              </span>
                           )}
                        </span>
                        <span className="mt-1 flex items-center justify-between gap-2 text-xs">
                           <span className="truncate text-ink-600">{describeSeatTypes(seatSuggestionOption)}</span>
                           <span className="shrink-0 font-bold text-ink-900">
                              {formatVnd(seatSuggestionOption.totalPrice)}
                           </span>
                        </span>
                     </Link>
                  </li>
               );
            })}
         </ol>
         <p className="mt-2.5 text-xs text-ink-500">
            Bấm một phương án để mở sơ đồ ghế, ghế gợi ý được đánh dấu sẵn để bạn xác nhận.
         </p>
      </section>
   );
}

export default SeatSuggestionCard;
