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
   bookingPromotion: BookingPromotion | null;
   onChanged: () => void;
}

export function PromotionCodeBox({ bookingPromotion, onChanged }: PromotionCodeBoxProps): ReactElement {
   const [code, setCode] = useState<string>('');
   const [codeError, setCodeError] = useState<string | undefined>(undefined);
   const queryClient: QueryClient = useQueryClient();
   const appliedCode: string | null = bookingPromotion?.code ?? null;

   function handleChanged(changedBookingPromotion: BookingPromotion): void {
      queryClient.setQueryData(pendingPromotionKey(), changedBookingPromotion);
      setCode('');
      setCodeError(undefined);
      onChanged();
   }

   const applyMutation: UseMutationResult<BookingPromotion, unknown, string> = useMutation<
      BookingPromotion,
      unknown,
      string
   >({
      mutationFn: (enteredCode) => applyPendingPromotion({ code: enteredCode }),
      onSuccess: handleChanged,
      onError: (error) => setCodeError(getErrorMessage(error)),
   });
   const removeMutation: UseMutationResult<BookingPromotion, unknown, void> = useMutation<
      BookingPromotion,
      unknown,
      void
   >({
      mutationFn: removePendingPromotion,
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
            Mã giảm giá
         </h2>
         {appliedCode === null ? (
            <form onSubmit={handleSubmit} noValidate className="flex items-start gap-3">
               <div className="min-w-0 flex-1">
                  <TextField
                     id="booking-promotion-code"
                     label="Mã giảm giá"
                     hideLabel
                     value={code}
                     onChange={changeCode}
                     error={codeError}
                     placeholder="Nhập mã giảm giá"
                     maxLength={50}
                     autoComplete="off"
                  />
               </div>
               <Button type="submit" variant="secondary" isLoading={applyMutation.isPending}>
                  Áp dụng
               </Button>
            </form>
         ) : (
            <div className="space-y-3">
               <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-dashed border-brand-400 bg-brand-50/40 p-4">
                  <div className="min-w-0">
                     <p className="break-all font-bold text-ink-900">{appliedCode}</p>
                     <p className="text-sm text-ink-600">{bookingPromotion?.title}</p>
                  </div>
                  <div className="flex items-center gap-3">
                     {bookingPromotion !== null && bookingPromotion.discountAmount > 0 && (
                        <span className="text-base font-extrabold text-brand-700">
                           -{formatVnd(bookingPromotion.discountAmount)}
                        </span>
                     )}
                     <Button
                        variant="remove"
                        size="sm"
                        isLoading={removeMutation.isPending}
                        icon={<X className="size-4" aria-hidden="true" />}
                        onClick={() => removeMutation.mutate()}
                     >
                        Gỡ mã
                     </Button>
                  </div>
               </div>
               {bookingPromotion?.ineligibleReason && (
                  <Alert variant="error">{bookingPromotion.ineligibleReason}. Hãy gỡ mã để tiếp tục thanh toán.</Alert>
               )}
               {removeMutation.isError && <Alert variant="error">{getErrorMessage(removeMutation.error)}</Alert>}
            </div>
         )}
      </div>
   );
}

export default PromotionCodeBox;
