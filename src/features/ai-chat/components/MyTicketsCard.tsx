import { Clock, Ticket } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { getPaymentPath, getSeatSelectionPath, MY_TICKETS_PATH } from '@/lib/booking/bookingPaths';
import { formatVnd } from '@/lib/common/currencyFormat';
import { formatDayMonth, toVietnamDate, toVietnamTimeOfDay } from '@/lib/common/vietnamTime';
import type { AiMyTicketsCard, AiTicketSummary } from '@/types/ai/aiChat';
import ChatPoster from './ChatPoster';

interface MyTicketsCardProps {
   aiMyTicketsCard: AiMyTicketsCard;
   onNavigate: () => void;
}

interface TicketSummaryRowProps {
   aiTicketSummary: AiTicketSummary;
}

function formatShowtimeStart(startTime: string): string {
   return `${toVietnamTimeOfDay(startTime)} ${formatDayMonth(toVietnamDate(startTime))}`;
}

function getContinuePath(aiTicketSummary: AiTicketSummary): string {
   return aiTicketSummary.hasFnb
      ? getPaymentPath(aiTicketSummary.movieSlug, aiTicketSummary.showtimeId)
      : getSeatSelectionPath(aiTicketSummary.movieSlug, aiTicketSummary.showtimeId);
}

function TicketSummaryRow({ aiTicketSummary }: TicketSummaryRowProps): ReactElement {
   return (
      <span className="flex gap-2.5">
         <ChatPoster posterUrl={aiTicketSummary.posterUrl} title={aiTicketSummary.movieTitle} />
         <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-bold text-ink-900">{aiTicketSummary.movieTitle}</span>
            <span className="block truncate text-xs text-ink-500">
               {aiTicketSummary.cinemaName} · {aiTicketSummary.hallName}
            </span>
            <span className="block text-xs font-semibold text-ink-700">
               {formatShowtimeStart(aiTicketSummary.startTime)}
            </span>
            <span className="mt-1 flex flex-wrap items-center gap-1">
               {aiTicketSummary.seatLabels.map((seatLabel) => (
                  <span
                     key={seatLabel}
                     className="rounded-md bg-white px-1.5 py-0.5 text-xs font-bold text-brand-800 ring-1 ring-brand-200"
                  >
                     {seatLabel}
                  </span>
               ))}
               {aiTicketSummary.hasFnb && (
                  <span className="rounded-full bg-ink-100 px-2 py-0.5 text-xs font-medium text-ink-600">
                     Có bắp nước
                  </span>
               )}
            </span>
         </span>
      </span>
   );
}

export function MyTicketsCard({ aiMyTicketsCard, onNavigate }: MyTicketsCardProps): ReactElement {
   const { bookings, pendingBooking } = aiMyTicketsCard;

   return (
      <section className="w-full rounded-xl bg-white p-3 ring-1 ring-ink-200">
         <h3 className="flex items-center gap-1.5 text-xs font-semibold text-ink-500">
            <Ticket className="size-3.5" aria-hidden="true" />
            Vé của tôi
         </h3>
         {pendingBooking && (
            <Link
               to={getContinuePath(pendingBooking)}
               onClick={onNavigate}
               aria-label={`Tiếp tục thanh toán đơn ${pendingBooking.movieTitle}`}
               className="mt-2 block rounded-lg bg-amber-50 px-2.5 py-2 ring-1 ring-amber-200 transition-colors hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            >
               <span className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-800">
                     <Clock className="size-3.5" aria-hidden="true" />
                     Đang chờ thanh toán
                  </span>
                  <span className="font-bold text-ink-900">{formatVnd(pendingBooking.finalAmount)}</span>
               </span>
               <TicketSummaryRow aiTicketSummary={pendingBooking} />
               <span className="mt-1.5 block text-xs font-semibold text-brand-700">Bấm để tiếp tục đặt vé</span>
            </Link>
         )}
         {bookings.length > 0 && (
            <ul className="mt-2 space-y-2">
               {bookings.map((aiTicketSummary) => (
                  <li key={aiTicketSummary.bookingCode}>
                     <Link
                        to={MY_TICKETS_PATH}
                        onClick={onNavigate}
                        aria-label={`Xem vé ${aiTicketSummary.movieTitle} lúc ${formatShowtimeStart(aiTicketSummary.startTime)}`}
                        className="block rounded-lg bg-brand-50 px-2.5 py-2 ring-1 ring-brand-200 transition-colors hover:bg-brand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                     >
                        <TicketSummaryRow aiTicketSummary={aiTicketSummary} />
                        <span className="mt-1.5 flex items-center justify-between gap-2 text-xs">
                           <span className="text-ink-600">
                              {aiTicketSummary.checkedInCount > 0
                                 ? `Đã vào rạp ${aiTicketSummary.checkedInCount} trên ${aiTicketSummary.ticketCount} vé`
                                 : `${aiTicketSummary.ticketCount} vé · Mã đơn ${aiTicketSummary.bookingCode}`}
                           </span>
                           <span className="shrink-0 font-bold text-ink-900">
                              {formatVnd(aiTicketSummary.finalAmount)}
                           </span>
                        </span>
                     </Link>
                  </li>
               ))}
            </ul>
         )}
         <p className="mt-2.5 text-xs text-ink-500">
            Mã QR vào rạp nằm trong mục{' '}
            <Link to={MY_TICKETS_PATH} onClick={onNavigate} className="font-semibold text-brand-700 hover:underline">
               Vé của tôi
            </Link>
            .
         </p>
      </section>
   );
}

export default MyTicketsCard;
