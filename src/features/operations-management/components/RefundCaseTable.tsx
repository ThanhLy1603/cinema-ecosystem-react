import type { ReactElement } from 'react';
import Button from '@/components/ui/Button';
import { formatVnd } from '@/lib/common/currencyFormat';
import { formatDisplayDate, toVietnamDate, toVietnamTimeOfDay } from '@/lib/common/vietnamTime';
import { PAYMENT_METHOD_LABELS } from '@/lib/staff/operationsLabels';
import type { RefundCase } from '@/types/staff/operations';
import { REFUND_CAUSE_LABELS } from '../utils/refundCaseLabels';

interface RefundCaseTableProps {
   refundCases: RefundCase[];
   isResolved: boolean;
   onComplete: (refundCase: RefundCase) => void;
}

function formatInstant(isoInstant: string | null): string {
   return isoInstant === null
      ? ''
      : `${toVietnamTimeOfDay(isoInstant)} ${formatDisplayDate(toVietnamDate(isoInstant))}`;
}

export function RefundCaseTable({ refundCases, isResolved, onComplete }: RefundCaseTableProps): ReactElement {
   return (
      <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-ink-100">
         <table className="w-full text-sm">
            <thead className="bg-ink-50 text-xs text-ink-500">
               <tr>
                  <th className="px-4 py-2.5 font-semibold">Thời gian trả</th>
                  <th className="px-4 py-2.5 font-semibold">Mã đơn</th>
                  <th data-align="left" className="px-4 py-2.5 font-semibold">
                     Khách hàng
                  </th>
                  <th className="px-4 py-2.5 font-semibold">Số tiền</th>
                  <th data-align="left" className="px-4 py-2.5 font-semibold">
                     Giao dịch
                  </th>
                  <th data-align="left" className="px-4 py-2.5 font-semibold">
                     {isResolved ? 'Đã hoàn' : 'Nguyên nhân'}
                  </th>
                  {!isResolved && <th className="px-4 py-2.5" />}
               </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
               {refundCases.map((refundCase) => (
                  <tr key={refundCase.paymentId}>
                     <td className="whitespace-nowrap px-4 py-2.5">{formatInstant(refundCase.paidAt)}</td>
                     <td className="px-4 py-2.5">
                        <span className="block font-mono text-xs font-bold">{refundCase.bookingCode}</span>
                        <span className="block text-xs text-ink-500">{refundCase.cinemaName}</span>
                     </td>
                     <td data-align="left" className="px-4 py-2.5">
                        <span className="block font-semibold text-ink-900">{refundCase.customerName}</span>
                        <span className="block text-xs text-ink-500">{refundCase.customerEmail}</span>
                     </td>
                     <td className="whitespace-nowrap px-4 py-2.5 font-bold">{formatVnd(refundCase.amount)}</td>
                     <td data-align="left" className="max-w-64 px-4 py-2.5">
                        <span className="block font-semibold">{PAYMENT_METHOD_LABELS[refundCase.paymentMethod]}</span>
                        <span className="block break-all font-mono text-xs text-ink-500">
                           {refundCase.transactionRef}
                        </span>
                        {refundCase.gatewayTransactionNo && (
                           <span className="block break-all text-xs text-ink-500">
                              Mã cổng: {refundCase.gatewayTransactionNo}
                           </span>
                        )}
                     </td>
                     <td data-align="left" className="max-w-72 px-4 py-2.5">
                        {isResolved ? (
                           <>
                              <span className="block font-semibold">{formatInstant(refundCase.refundedAt)}</span>
                              <span className="block text-xs text-ink-500">{refundCase.refundedByName}</span>
                              <span className="block break-words text-xs text-ink-700">{refundCase.refundReason}</span>
                           </>
                        ) : (
                           REFUND_CAUSE_LABELS[refundCase.bookingStatus]
                        )}
                     </td>
                     {!isResolved && (
                        <td className="px-4 py-2.5">
                           <Button variant="secondary" size="sm" onClick={() => onComplete(refundCase)}>
                              Hoàn tiền
                           </Button>
                        </td>
                     )}
                  </tr>
               ))}
            </tbody>
         </table>
      </div>
   );
}

export default RefundCaseTable;
