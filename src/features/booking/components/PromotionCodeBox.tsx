import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import { TicketPercent, X } from 'lucide-react';
import { useState, type FormEvent, type ReactElement } from 'react';
import { applyPendingPromotion, removePendingPromotion } from '@/api/booking/bookingPromotionApi';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import TextField from '@/components/ui/TextField';
import { pendingPromotionKey } from '@/lib/booking/bookingQueryKeys';
import { getErrorMessage } from '@/lib/common/apiError';
import { formatVnd } from '@/lib/common/currencyFormat';
import type { BookingPromotion } from '@/types/booking/bookingPromotion';

interface PromotionCodeBoxProps {
   bookingId: number;
   bookingPromotion: BookingPromotion | null;
   disabled: boolean;
   onChanged: () => void;
}

export function PromotionCodeBox({
   bookingId,
   bookingPromotion,
   disabled,
   onChanged,
}: PromotionCodeBoxProps): ReactElement {
   const [code, setCode] = useState<string>('');
   const [codeError, setCodeError] = useState<string | undefined>(undefined);
   const queryClient: QueryClient = useQueryClient();
   const enteredCode: string | null = bookingPromotion?.enteredCode ?? null;
   const isPaymentLocked: boolean = bookingPromotion?.paymentLocked ?? false;

   function handleChanged(changedBookingPromotion: BookingPromotion): void {
      void queryClient.cancelQueries({ queryKey: pendingPromotionKey(bookingId) });
      queryClient.setQueryData(pendingPromotionKey(bookingId), changedBookingPromotion);
      setCode('');
      setCodeError(undefined);
      onChanged();
   }

   const applyMutation: UseMutationResult<BookingPromotion, unknown, string> = useMutation<
      BookingPromotion,
      unknown,
      string
   >({
      mutationKey: pendingPromotionKey(bookingId),
      mutationFn: (nextCode) => applyPendingPromotion(bookingId, { code: nextCode }),
      onSuccess: handleChanged,
      onError: (error) => setCodeError(getErrorMessage(error)),
   });
   const removeMutation: UseMutationResult<BookingPromotion, unknown, void> = useMutation<
      BookingPromotion,
      unknown,
      void
   >({
      mutationKey: pendingPromotionKey(bookingId),
      mutationFn: () => removePendingPromotion(bookingId),
      onSuccess: handleChanged,
   });

   function changeCode(nextCode: string): void {
      setCode(nextCode.toUpperCase());
      setCodeError(undefined);
   }

   function handleSubmit(formEvent: FormEvent<HTMLFormElement>): void {
      formEvent.preventDefault();
      if (code.trim().length === 0) {
         setCodeError('Vui lòng nhập mã giảm giá');
         return;
      }
      applyMutation.mutate(code.trim());
   }

   return (
      <div className="space-y-3 border-t border-ink-100 pt-5">
         <h2 className="flex items-center gap-2 text-lg font-bold text-ink-900">
            <TicketPercent className="size-5 text-brand-600" aria-hidden="true" />
            Ưu đãi
         </h2>
         {bookingPromotion?.title && bookingPromotion.discountAmount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-300 bg-brand-50 p-4">
               <div className="min-w-0">
                  <p className="font-bold text-ink-900">{bookingPromotion.title}</p>
                  <p className="text-sm text-ink-600">
                     {bookingPromotion.code ? `Đã áp dụng mã ${bookingPromotion.code}` : 'Đã áp dụng tự động'}
                  </p>
               </div>
               <span className="text-base font-extrabold text-brand-700">
                  -{formatVnd(bookingPromotion.discountAmount)}
               </span>
            </div>
         )}
         {enteredCode && !isPaymentLocked && (
            <div className="flex flex-wrap items-center justify-between gap-2">
               <p className="min-w-0 break-all text-sm text-ink-700">
                  Mã đã nhập <strong>{enteredCode}</strong>
                  {bookingPromotion?.title && !bookingPromotion.code && !bookingPromotion.ineligibleReason &&
                     ' · Đơn đang hưởng ưu đãi có mức giảm cao hơn'}
               </p>
               <Button
                  variant="remove"
                  size="sm"
                  isLoading={removeMutation.isPending}
                  disabled={disabled || applyMutation.isPending}
                  icon={<X className="size-4" aria-hidden="true" />}
                  onClick={() => removeMutation.mutate()}
               >
                  Gỡ mã
               </Button>
            </div>
         )}
         {bookingPromotion?.ineligibleReason && (
            <Alert variant="info">{bookingPromotion.ineligibleReason}. Bạn vẫn có thể tiếp tục thanh toán.</Alert>
         )}
         {removeMutation.isError && <Alert variant="error">{getErrorMessage(removeMutation.error)}</Alert>}
         {!isPaymentLocked && (
            <form onSubmit={handleSubmit} noValidate className="flex items-start gap-3">
               <div className="min-w-0 flex-1">
                  <TextField
                     id="booking-promotion-code"
                     label="Mã giảm giá"
                     hideLabel
                     value={code}
                     onChange={changeCode}
                     error={codeError}
                     placeholder={enteredCode ? 'Thử mã khác' : 'Nhập mã giảm giá'}
                     maxLength={50}
                     autoComplete="off"
                     disabled={disabled || removeMutation.isPending}
                  />
               </div>
               <Button
                  type="submit"
                  variant="secondary"
                  isLoading={applyMutation.isPending}
                  disabled={disabled || removeMutation.isPending}
               >
                  Áp dụng
               </Button>
            </form>
         )}
      </div>
   );
}

export default PromotionCodeBox;
