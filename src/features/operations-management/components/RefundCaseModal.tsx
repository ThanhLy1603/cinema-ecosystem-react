import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import { useState, type FormEvent, type ReactElement } from 'react';
import { completeRefundCase } from '@/api/staff/operationsApi';
import Modal from '@/components/common/Modal';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import TextAreaField from '@/components/ui/TextAreaField';
import { getErrorMessage } from '@/lib/common/apiError';
import { formatVnd } from '@/lib/common/currencyFormat';
import { PAYMENT_METHOD_LABELS } from '@/lib/staff/operationsLabels';
import type { RefundCase } from '@/types/staff/operations';

interface RefundCaseModalProps {
   refundCase: RefundCase;
   onCompleted: (message: string) => void;
   onClose: () => void;
}

export function RefundCaseModal({ refundCase, onCompleted, onClose }: RefundCaseModalProps): ReactElement {
   const queryClient: QueryClient = useQueryClient();
   const [reason, setReason] = useState<string>('');
   const [reasonError, setReasonError] = useState<string | undefined>(undefined);
   const completeMutation: UseMutationResult<void, unknown, string> = useMutation<void, unknown, string>({
      mutationFn: (trimmedReason) => completeRefundCase(refundCase.paymentId, { reason: trimmedReason }),
      onSuccess(): void {
         onCompleted(`Đã ghi nhận hoàn ${formatVnd(refundCase.amount)} cho đơn ${refundCase.bookingCode}.`);
      },
      onSettled(): void {
         void queryClient.invalidateQueries({ queryKey: ['operations'] });
      },
   });

   function changeReason(nextReason: string): void {
      setReason(nextReason);
      setReasonError(undefined);
   }

   function handleSubmit(formEvent: FormEvent<HTMLFormElement>): void {
      formEvent.preventDefault();
      if (reason.trim() === '') {
         setReasonError('Vui lòng nhập ghi chú hoàn tiền');
         return;
      }
      completeMutation.mutate(reason.trim());
   }

   return (
      <Modal title="Ghi nhận đã hoàn tiền" onClose={onClose} isDismissDisabled={completeMutation.isPending}>
         <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <dl className="space-y-2 rounded-xl bg-ink-50 p-4 text-sm">
               <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <dt className="text-ink-600">Số tiền phải trả</dt>
                  <dd className="text-lg font-bold text-brand-700">{formatVnd(refundCase.amount)}</dd>
               </div>
               <div className="flex flex-wrap justify-between gap-2">
                  <dt className="text-ink-600">Mã đơn</dt>
                  <dd className="font-mono font-bold text-ink-900">{refundCase.bookingCode}</dd>
               </div>
               <div className="flex flex-wrap justify-between gap-2">
                  <dt className="text-ink-600">Phương thức</dt>
                  <dd className="font-semibold text-ink-900">{PAYMENT_METHOD_LABELS[refundCase.paymentMethod]}</dd>
               </div>
               <div className="space-y-0.5">
                  <dt className="text-ink-600">Mã giao dịch</dt>
                  <dd className="break-all font-mono text-xs text-ink-900">{refundCase.transactionRef}</dd>
               </div>
            </dl>
            <p className="text-xs text-ink-600">
               Hệ thống chỉ ghi nhận. Hãy hoàn tiền cho khách trên cổng thanh toán trước khi xác nhận. Thao tác này
               không hoàn tác được.
            </p>
            <TextAreaField
               id="refund-case-reason"
               label="Ghi chú, ví dụ mã giao dịch hoàn tiền"
               value={reason}
               onChange={changeReason}
               error={reasonError}
               rows={2}
               maxLength={500}
            />
            {completeMutation.isError && <Alert variant="error">{getErrorMessage(completeMutation.error)}</Alert>}
            <div className="flex flex-wrap justify-end gap-3">
               <Button variant="secondary" disabled={completeMutation.isPending} onClick={onClose}>
                  Hủy
               </Button>
               <Button type="submit" isLoading={completeMutation.isPending}>
                  Xác nhận đã hoàn
               </Button>
            </div>
         </form>
      </Modal>
   );
}

export default RefundCaseModal;
