import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import { Armchair, LogIn } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link, useNavigate, type NavigateFunction } from 'react-router-dom';
import { holdSeat } from '@/api/booking/bookingApi';
import Button from '@/components/ui/Button';
import LinkButton from '@/components/ui/LinkButton';
import { getSeatSelectionPath, getSuggestedSeatSelectionPath } from '@/lib/booking/bookingPaths';
import { mySeatHoldKey, pendingBookingKey, showtimeSeatMapKey } from '@/lib/booking/bookingQueryKeys';
import { getSeatLabel } from '@/lib/cinema/seatMap';
import { getErrorMessage } from '@/lib/common/apiError';
import { formatVnd } from '@/lib/common/currencyFormat';
import { formatDayMonth, toVietnamDate, toVietnamTimeOfDay } from '@/lib/common/vietnamTime';
import { useAuthStore } from '@/stores/useAuthStore';
import type { AiSeatHoldProposalCard } from '@/types/ai/aiChat';
import ChatPoster from './ChatPoster';

interface SeatHoldProposalCardProps {
   aiSeatHoldProposalCard: AiSeatHoldProposalCard;
   onNavigate: () => void;
}

export function SeatHoldProposalCard({ aiSeatHoldProposalCard, onNavigate }: SeatHoldProposalCardProps): ReactElement {
   const { proposal } = aiSeatHoldProposalCard;
   const navigate: NavigateFunction = useNavigate();
   const queryClient: QueryClient = useQueryClient();
   const isAuthenticated: boolean = useAuthStore((authState) => authState.isAuthenticated);
   const seatIds: number[] = proposal.seats.map((suggestedSeat) => suggestedSeat.id);
   const seatLabels: string[] = proposal.seats.map((suggestedSeat) =>
      getSeatLabel(suggestedSeat.row, suggestedSeat.number),
   );
   const suggestedSeatPath: string = getSuggestedSeatSelectionPath(proposal.movieSlug, proposal.showtimeId, seatIds);
   const confirmMutation: UseMutationResult<void, unknown, void> = useMutation<void, unknown, void>({
      async mutationFn(): Promise<void> {
         for (const seatId of seatIds) {
            await holdSeat(proposal.showtimeId, seatId);
         }
      },
      onSettled(): void {
         void queryClient.invalidateQueries({ queryKey: showtimeSeatMapKey(proposal.showtimeId) });
         void queryClient.invalidateQueries({ queryKey: mySeatHoldKey(proposal.showtimeId) });
         void queryClient.invalidateQueries({ queryKey: pendingBookingKey() });
      },
      onSuccess(): void {
         onNavigate();
         navigate(getSeatSelectionPath(proposal.movieSlug, proposal.showtimeId));
      },
   });

   return (
      <section className="w-full rounded-xl bg-white p-3 ring-1 ring-brand-200">
         <h3 className="flex items-center gap-1.5 text-xs font-semibold text-ink-500">
            <Armchair className="size-3.5" aria-hidden="true" />
            Đề xuất giữ ghế
         </h3>
         <div className="mt-2 flex gap-2.5">
            <ChatPoster posterUrl={proposal.posterUrl} title={proposal.movieTitle} />
            <div className="min-w-0 flex-1">
               <p className="truncate text-sm font-bold text-ink-900">{proposal.movieTitle}</p>
               <p className="truncate text-xs text-ink-500">
                  {proposal.cinemaName} · {proposal.hallName} · {proposal.screenType}
               </p>
               <p className="text-xs text-ink-500">
                  {toVietnamTimeOfDay(proposal.startTime)} {formatDayMonth(toVietnamDate(proposal.startTime))}
               </p>
               <div className="mt-1.5 flex flex-wrap items-center gap-1">
                  {seatLabels.map((seatLabel) => (
                     <span
                        key={seatLabel}
                        className="rounded-md bg-brand-50 px-1.5 py-0.5 text-xs font-bold text-brand-800 ring-1 ring-brand-200"
                     >
                        {seatLabel}
                     </span>
                  ))}
                  <span className="ml-auto text-sm font-bold text-ink-900">{formatVnd(proposal.totalPrice)}</span>
               </div>
            </div>
         </div>
         <div className="mt-3">
            {isAuthenticated ? (
               <Button
                  size="sm"
                  fullWidth
                  isLoading={confirmMutation.isPending}
                  onClick={() => confirmMutation.mutate()}
               >
                  Xác nhận giữ {seatLabels.length} ghế
               </Button>
            ) : (
               <LinkButton
                  to={suggestedSeatPath}
                  onClick={onNavigate}
                  size="sm"
                  fullWidth
                  icon={<LogIn className="size-4" aria-hidden="true" />}
               >
                  Đăng nhập để giữ ghế
               </LinkButton>
            )}
         </div>
         {confirmMutation.isError ? (
            <div role="alert" className="mt-2 space-y-1 text-xs">
               <p className="font-medium text-danger-700">{getErrorMessage(confirmMutation.error)}</p>
               <Link
                  to={suggestedSeatPath}
                  onClick={onNavigate}
                  className="font-semibold text-brand-700 hover:underline"
               >
                  Mở sơ đồ ghế để chọn lại
               </Link>
            </div>
         ) : (
            <p className="mt-2 text-xs text-ink-500">
               Ghế chỉ được giữ khi bạn bấm xác nhận, sau đó bạn có 10 phút để chọn bắp nước và thanh toán.
            </p>
         )}
      </section>
   );
}

export default SeatHoldProposalCard;
