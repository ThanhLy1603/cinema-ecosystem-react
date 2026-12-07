import { CalendarDays } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { getSeatSelectionPath } from '@/lib/booking/bookingPaths';
import { formatVnd } from '@/lib/common/currencyFormat';
import { formatDisplayDate, getWeekdayLabel, toVietnamTimeOfDay } from '@/lib/common/vietnamTime';
import { AGE_RATING_DESCRIPTIONS } from '@/lib/movie/movieLabels';
import { formatDuration } from '@/lib/movie/movieFormat';
import type { AiShowtimeListCard } from '@/types/ai/aiChat';
import ChatPoster from './ChatPoster';

interface ShowtimeListCardProps {
   aiShowtimeListCard: AiShowtimeListCard;
   onNavigate: () => void;
}

export function ShowtimeListCard({ aiShowtimeListCard, onNavigate }: ShowtimeListCardProps): ReactElement {
   return (
      <section className="w-full rounded-xl bg-white p-3 ring-1 ring-ink-200">
         <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-ink-500">
            <CalendarDays className="size-3.5" aria-hidden="true" />
            Lịch chiếu {getWeekdayLabel(aiShowtimeListCard.date)} · {formatDisplayDate(aiShowtimeListCard.date)}
         </h3>
         <ul className="space-y-3">
            {aiShowtimeListCard.groups.map((aiShowtimeGroup) => (
               <li key={`${aiShowtimeGroup.cinemaId}-${aiShowtimeGroup.movieId}`} className="flex gap-2.5">
                  <ChatPoster posterUrl={aiShowtimeGroup.posterUrl} title={aiShowtimeGroup.movieTitle} />
                  <div className="min-w-0 flex-1">
                     <p className="truncate text-sm font-bold text-ink-900">{aiShowtimeGroup.movieTitle}</p>
                     <p className="truncate text-xs text-ink-500">{aiShowtimeGroup.cinemaName}</p>
                     <p className="truncate text-xs text-ink-500">
                        {AGE_RATING_DESCRIPTIONS[aiShowtimeGroup.rated]} ·{' '}
                        {formatDuration(aiShowtimeGroup.durationMinutes)}
                     </p>
                     <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {aiShowtimeGroup.showtimes.map((publicShowtime) => (
                           <Link
                              key={publicShowtime.id}
                              to={getSeatSelectionPath(aiShowtimeGroup.movieSlug, publicShowtime.id)}
                              onClick={onNavigate}
                              title={`${publicShowtime.hallName} · giá từ ${formatVnd(publicShowtime.basePrice)}`}
                              aria-label={`Chọn ghế suất ${toVietnamTimeOfDay(publicShowtime.startTime)} ${publicShowtime.screenType}, ${publicShowtime.hallName}`}
                              className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2 py-1 text-xs font-bold text-brand-800 ring-1 ring-brand-200 transition-colors hover:bg-brand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                           >
                              {toVietnamTimeOfDay(publicShowtime.startTime)}
                              <span className="font-semibold text-brand-600">{publicShowtime.screenType}</span>
                           </Link>
                        ))}
                     </div>
                  </div>
               </li>
            ))}
         </ul>
         <p className="mt-2.5 text-xs text-ink-500">Bấm vào giờ chiếu để chọn ghế.</p>
      </section>
   );
}

export default ShowtimeListCard;
