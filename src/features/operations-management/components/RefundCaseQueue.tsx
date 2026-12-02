import { keepPreviousData, useQuery, type UseQueryResult } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { getRefundCases } from '@/api/staff/operationsApi';
import Pagination from '@/components/common/Pagination';
import Alert from '@/components/ui/Alert';
import SelectField, { type SelectOption } from '@/components/ui/SelectField';
import TextField from '@/components/ui/TextField';
import { useCinemaOptions } from '@/lib/cinema/useCinemaOptions';
import { getErrorMessage } from '@/lib/common/apiError';
import { useModalParams, type ModalParams } from '@/lib/common/useModalParams';
import type { PageResponse } from '@/types/common/api';
import type { RefundCase } from '@/types/staff/operations';
import RefundCaseModal from './RefundCaseModal';
import RefundCaseTable from './RefundCaseTable';

const PAGE_SIZE: number = 20;
const PAYMENT_ID_PARAM: string = 'paymentId';

interface RefundCaseQueueProps {
   isResolved: boolean;
}

export function RefundCaseQueue({ isResolved }: RefundCaseQueueProps): ReactElement {
   const [cinemaId, setCinemaId] = useState<string>('');
   const [keyword, setKeyword] = useState<string>('');
   const [page, setPage] = useState<number>(0);
   const [successMessage, setSuccessMessage] = useState<string | null>(null);
   const modalParams: ModalParams = useModalParams();
   const cinemaOptionsQuery = useCinemaOptions();
   const refundCasesQuery: UseQueryResult<PageResponse<RefundCase>> = useQuery<PageResponse<RefundCase>>({
      queryKey: ['operations', 'refunds', isResolved, cinemaId, keyword.trim(), page],
      queryFn: () =>
         getRefundCases({
            resolved: isResolved,
            cinemaId: cinemaId === '' ? undefined : Number(cinemaId),
            keyword: keyword.trim() || undefined,
            page,
            size: PAGE_SIZE,
         }),
      placeholderData: keepPreviousData,
   });
   const refundCases: RefundCase[] = refundCasesQuery.data?.content ?? [];
   const selectedPaymentId: number | null = modalParams.getId(PAYMENT_ID_PARAM);
   const selectedRefundCase: RefundCase | null = isResolved
      ? null
      : (refundCases.find((refundCase) => refundCase.paymentId === selectedPaymentId) ?? null);
   const cinemaSelectOptions: SelectOption[] = [
      { value: '', label: 'Tất cả chi nhánh' },
      ...(cinemaOptionsQuery.data ?? []).map((cinemaOption) => ({
         value: String(cinemaOption.id),
         label: cinemaOption.name,
      })),
   ];

   function changeCinema(nextCinemaId: string): void {
      setCinemaId(nextCinemaId);
      setPage(0);
   }

   function changeKeyword(nextKeyword: string): void {
      setKeyword(nextKeyword);
      setPage(0);
   }

   function closeModal(): void {
      modalParams.closeModal(PAYMENT_ID_PARAM);
   }

   function handleComplete(refundCase: RefundCase): void {
      setSuccessMessage(null);
      modalParams.openModal(PAYMENT_ID_PARAM, refundCase.paymentId);
   }

   function handleCompleted(message: string): void {
      closeModal();
      setSuccessMessage(message);
      setPage(0);
   }

   function renderEmptyMessage(): string {
      if (cinemaId !== '' || keyword.trim() !== '') {
         return 'Không có giao dịch nào khớp bộ lọc.';
      }
      return isResolved ? 'Chưa có giao dịch nào được ghi nhận hoàn.' : 'Không có giao dịch nào đang chờ hoàn tiền.';
   }

   return (
      <div className="space-y-4">
         <div className="grid grid-cols-1 gap-3 rounded-xl bg-white p-4 ring-1 ring-ink-100 sm:grid-cols-2">
            <TextField
               id="refund-case-search"
               label="Tìm kiếm"
               value={keyword}
               onChange={changeKeyword}
               icon={Search}
               placeholder="Mã đơn hoặc mã giao dịch"
               maxLength={100}
               clearable
            />
            <SelectField
               id="refund-case-cinema"
               label="Chi nhánh"
               value={cinemaId}
               onChange={changeCinema}
               options={cinemaSelectOptions}
               optional
            />
         </div>

         {successMessage && <Alert variant="success">{successMessage}</Alert>}
         {refundCasesQuery.isError && <Alert variant="error">{getErrorMessage(refundCasesQuery.error)}</Alert>}
         {refundCasesQuery.isPending && <p className="text-sm text-ink-500">Đang tải dữ liệu...</p>}
         {refundCasesQuery.data && refundCases.length === 0 && (
            <p className="rounded-xl bg-white p-6 text-center text-sm text-ink-500 ring-1 ring-ink-100">
               {renderEmptyMessage()}
            </p>
         )}
         {refundCases.length > 0 && (
            <RefundCaseTable refundCases={refundCases} isResolved={isResolved} onComplete={handleComplete} />
         )}
         {refundCasesQuery.data && (
            <Pagination
               page={refundCasesQuery.data.page}
               totalPages={refundCasesQuery.data.totalPages}
               totalElements={refundCasesQuery.data.totalElements}
               onPageChange={setPage}
            />
         )}

         {selectedRefundCase && (
            <RefundCaseModal
               key={selectedRefundCase.paymentId}
               refundCase={selectedRefundCase}
               onCompleted={handleCompleted}
               onClose={closeModal}
            />
         )}
      </div>
   );
}

export default RefundCaseQueue;
