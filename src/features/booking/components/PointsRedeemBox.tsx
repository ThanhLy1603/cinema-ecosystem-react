import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import { Coins, X } from 'lucide-react';
import { useState, type FormEvent, type ReactElement } from 'react';
import { applyPendingPoints, removePendingPoints } from '@/api/booking/bookingPromotionApi';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import TextField from '@/components/ui/TextField';
import { getErrorMessage } from '@/lib/common/apiError';
import { formatVnd } from '@/lib/common/currencyFormat';
import { pendingPromotionKey } from '@/lib/booking/bookingQueryKeys';
import type { BookingPromotion } from '@/types/booking/bookingPromotion';

const POINTS_STEP: number = 100;

interface PointsRedeemBoxProps {
   bookingId: number;
   bookingPromotion: BookingPromotion;
   disabled: boolean;
   onChanged: () => void;
}

export function PointsRedeemBox({
   bookingId,
   bookingPromotion,
   disabled,
   onChanged,
}: PointsRedeemBoxProps): ReactElement {
   const [pointsInput, setPointsInput] = useState<string>('');
   const [pointsError, setPointsError] = useState<string | undefined>(undefined);
   const queryClient: QueryClient = useQueryClient();
   const { appliedPoints, maxRedeemablePoints, requestedPoints, paymentLocked } = bookingPromotion;

   function handleChanged(changedBookingPromotion: BookingPromotion): void {
      void queryClient.cancelQueries({ queryKey: pendingPromotionKey(bookingId) });
      queryClient.setQueryData(pendingPromotionKey(bookingId), changedBookingPromotion);
      setPointsInput('');
      setPointsError(undefined);
      onChanged();
   }

   const applyMutation: UseMutationResult<BookingPromotion, unknown, number> = useMutation<
      BookingPromotion,
      unknown,
      number
   >({
      mutationKey: pendingPromotionKey(bookingId),
      mutationFn: (points) => applyPendingPoints(bookingId, { points }),
      onSuccess: handleChanged,
      onError: (error) => setPointsError(getErrorMessage(error)),
   });
   const removeMutation: UseMutationResult<BookingPromotion, unknown, void> = useMutation<
      BookingPromotion,
      unknown,
      void
   >({
      mutationKey: pendingPromotionKey(bookingId),
      mutationFn: () => removePendingPoints(bookingId),
      onSuccess: handleChanged,
   });
   const isBusy: boolean = applyMutation.isPending || removeMutation.isPending;

   function changePoints(nextPointsInput: string): void {
      setPointsInput(nextPointsInput.replace(/\D/g, ''));
      setPointsError(undefined);
   }

   function validatePoints(points: number): string | undefined {
      if (points < POINTS_STEP || points % POINTS_STEP !== 0) {
         return `Nhập số điểm là bội số của ${POINTS_STEP}`;
      }
      if (points > maxRedeemablePoints) {
         return `Đơn này chỉ đổi được tối đa ${maxRedeemablePoints.toLocaleString('vi-VN')} điểm`;
      }
      return undefined;
   }

   function handleSubmit(formEvent: FormEvent<HTMLFormElement>): void {
      formEvent.preventDefault();
      const points: number = Number(pointsInput);
      const nextPointsError: string | undefined = validatePoints(points);
      if (nextPointsError !== undefined) {
         setPointsError(nextPointsError);
         return;
      }
      applyMutation.mutate(points);
   }

   return (
      <div className="space-y-3 border-t border-ink-100 pt-5">
         <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-lg font-bold text-ink-900">
               <Coins className="size-5 text-brand-600" aria-hidden="true" />
               Điểm thưởng
            </h2>
            <span className="rounded-full bg-brand-50 px-3 py-1 text-sm font-bold text-brand-700">
               {bookingPromotion.pointsBalance.toLocaleString('vi-VN')} điểm
            </span>
         </div>
         {appliedPoints > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-300 bg-brand-50 p-4">
               <p className="font-bold text-ink-900">Đổi {appliedPoints.toLocaleString('vi-VN')} điểm</p>
               <span className="text-base font-extrabold text-brand-700">
                  -{formatVnd(bookingPromotion.pointsDiscountAmount)}
               </span>
            </div>
         )}
         {!paymentLocked && requestedPoints > appliedPoints && (
            <Alert variant="info">
               Bạn chọn {requestedPoints.toLocaleString('vi-VN')} điểm nhưng đơn hiện tại chỉ đổi được{' '}
               {appliedPoints.toLocaleString('vi-VN')} điểm.
            </Alert>
         )}
         {!paymentLocked && requestedPoints > 0 && (
            <Button
               variant="remove"
               size="sm"
               isLoading={removeMutation.isPending}
               disabled={disabled || isBusy}
               icon={<X className="size-4" aria-hidden="true" />}
               onClick={() => removeMutation.mutate()}
            >
               Bỏ đổi điểm
            </Button>
         )}
         {removeMutation.isError && <Alert variant="error">{getErrorMessage(removeMutation.error)}</Alert>}
         {!paymentLocked && maxRedeemablePoints === 0 && (
            <p className="text-sm text-ink-500">Cần ít nhất {POINTS_STEP} điểm để đổi.</p>
         )}
         {!paymentLocked && maxRedeemablePoints > 0 && (
            <>
               <form onSubmit={handleSubmit} noValidate className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                     <TextField
                        id="booking-redeem-points"
                        label="Số điểm muốn đổi"
                        hideLabel
                        value={pointsInput}
                        onChange={changePoints}
                        error={pointsError}
                        placeholder="Số điểm muốn đổi"
                        maxLength={7}
                        autoComplete="off"
                        disabled={disabled || isBusy}
                     />
                  </div>
                  <Button
                     type="submit"
                     variant="secondary"
                     isLoading={applyMutation.isPending}
                     disabled={disabled || removeMutation.isPending}
                  >
                     Đổi điểm
                  </Button>
               </form>
               <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-ink-600">
                  <p>100 điểm = 1.000đ, trả tối đa 50% giá trị đơn.</p>
                  <button
                     type="button"
                     disabled={disabled || isBusy}
                     onClick={() => applyMutation.mutate(maxRedeemablePoints)}
                     className="font-bold text-brand-700 hover:underline disabled:opacity-50"
                  >
                     Dùng tối đa {maxRedeemablePoints.toLocaleString('vi-VN')} điểm
                  </button>
               </div>
            </>
         )}
      </div>
   );
}

export default PointsRedeemBox;
