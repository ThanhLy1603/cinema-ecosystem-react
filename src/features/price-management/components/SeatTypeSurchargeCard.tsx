import type { UseQueryResult } from '@tanstack/react-query';
import { Pencil } from 'lucide-react';
import type { ReactElement } from 'react';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import { getErrorMessage } from '@/lib/common/apiError';
import { formatVnd } from '@/lib/common/currencyFormat';
import { useSeatTypes } from '@/lib/cinema/useSeatTypes';
import type { SeatType } from '@/types/cinema/cinema';

interface SeatTypeSurchargeCardProps {
   canManage: boolean;
   onEdit: (seatType: SeatType) => void;
}

export function SeatTypeSurchargeCard({ canManage, onEdit }: SeatTypeSurchargeCardProps): ReactElement {
   const seatTypesQuery: UseQueryResult<SeatType[]> = useSeatTypes();
   const seatTypes: SeatType[] = seatTypesQuery.data ?? [];

   return (
      <section className="space-y-4 rounded-lg bg-white p-5 shadow-card ring-1 ring-ink-200/80">
         <div>
            <h2 className="text-base font-bold text-ink-900">Phụ thu theo loại ghế</h2>
            <p className="mt-1 text-sm text-ink-500">
               Mức phụ thu gắn với từng loại ghế, luôn được cộng vào giá vé của ghế đó.
            </p>
         </div>
         {seatTypesQuery.isPending && <p className="text-sm text-ink-500">Đang tải...</p>}
         {seatTypesQuery.isError && <Alert variant="error">{getErrorMessage(seatTypesQuery.error)}</Alert>}
         {seatTypes.length > 0 && (
            <div className="overflow-x-auto rounded-xl ring-1 ring-ink-200">
               <table className="w-full min-w-[400px] table-fixed text-left text-sm">
                  <thead className="border-b border-ink-100 bg-ink-50/80 text-xs text-ink-500">
                     <tr>
                        <th data-align="left" scope="col" className="px-4 py-2.5 font-semibold">
                           Loại ghế
                        </th>
                        <th scope="col" className="px-4 py-2.5 font-semibold">
                           Phụ thu
                        </th>
                        {canManage && (
                           <th scope="col" className="w-[20%] px-4 py-2.5 font-semibold">
                              Thao tác
                           </th>
                        )}
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-ink-100">
                     {seatTypes.map((seatType) => (
                        <tr key={seatType.id} className="hover:bg-ink-50/60">
                           <th data-align="left" scope="row" className="px-4 py-3 font-semibold text-ink-900">
                              {seatType.name}
                           </th>
                           <td className="px-4 py-3 font-bold text-brand-700">
                              {seatType.defaultSurcharge > 0
                                 ? `+${formatVnd(seatType.defaultSurcharge)}`
                                 : 'Không phụ thu'}
                           </td>
                           {canManage && (
                              <td className="px-4 py-3">
                                 <div className="flex justify-center">
                                    <Button
                                       variant="edit"
                                       className="h-9 px-3"
                                       aria-label={`Sửa phụ thu ${seatType.name}`}
                                       icon={<Pencil className="size-4" aria-hidden="true" />}
                                       onClick={() => onEdit(seatType)}
                                    >
                                       Sửa
                                    </Button>
                                 </div>
                              </td>
                           )}
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>
         )}
      </section>
   );
}

export default SeatTypeSurchargeCard;
