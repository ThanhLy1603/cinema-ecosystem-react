import { useMutation, type UseMutationResult } from '@tanstack/react-query';
import { Pencil, Power, PowerOff } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { changePromotionStatus } from '@/api/promotion/promotionApi';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import { getErrorMessage } from '@/lib/common/apiError';
import { formatVnd } from '@/lib/common/currencyFormat';
import { cn } from '@/lib/common/utils';
import { formatDisplayDate, toVietnamDate } from '@/lib/common/vietnamTime';
import { PROMOTION_SCOPE_LABELS } from '@/lib/promotion/promotionFormat';
import type { AdminPromotion, PromotionStatus } from '@/types/promotion/promotion';
import {
   PROMOTION_APPLICATION_MODE_LABELS,
   PROMOTION_STATE_CLASSES,
   PROMOTION_STATE_LABELS,
   PROMOTION_VISIBILITY_LABELS,
   describeConditions,
   describeDiscount,
} from '../utils/labels';

interface PromotionTableProps {
   adminPromotions: AdminPromotion[];
   cinemaNameById: ReadonlyMap<number, string>;
   canManage: boolean;
   onEdit: (adminPromotion: AdminPromotion) => void;
   onStatusChanged: (message: string) => void;
}

interface PromotionRowProps {
   adminPromotion: AdminPromotion;
   cinemaNameById: ReadonlyMap<number, string>;
   canManage: boolean;
   onEdit: (adminPromotion: AdminPromotion) => void;
   onStatusChanged: (message: string) => void;
}

function PromotionRow({
   adminPromotion,
   cinemaNameById,
   canManage,
   onEdit,
   onStatusChanged,
}: PromotionRowProps): ReactElement {
   const [isConfirmingDisable, setIsConfirmingDisable] = useState<boolean>(false);
   const conditions: string[] = describeConditions(adminPromotion, cinemaNameById);
   const isActive: boolean = adminPromotion.status === 'ACTIVE';
   const statusMutation: UseMutationResult<AdminPromotion, unknown, PromotionStatus> = useMutation<
      AdminPromotion,
      unknown,
      PromotionStatus
   >({
      mutationFn: (promotionStatus) => changePromotionStatus(adminPromotion.id, promotionStatus),
      onSuccess: (savedAdminPromotion) => {
         setIsConfirmingDisable(false);
         onStatusChanged(
            `${savedAdminPromotion.status === 'ACTIVE' ? 'Đã bật' : 'Đã tắt'} mã ${savedAdminPromotion.code}`,
         );
      },
   });

   return (
      <tr className="align-top hover:bg-ink-50/60">
         <th data-align="left" scope="row" className="px-4 py-3 font-normal">
            {adminPromotion.thumbnailUrl && (
               <img
                  src={adminPromotion.thumbnailUrl}
                  alt={`Ảnh đại diện mã ${adminPromotion.code}`}
                  loading="lazy"
                  className="mb-2 aspect-video w-full max-w-32 rounded-lg object-cover ring-1 ring-ink-200"
               />
            )}
            <span className="block break-all font-bold text-ink-900">{adminPromotion.code}</span>
            <span className="block text-sm text-ink-600">{adminPromotion.title}</span>
            <span className="mt-1 block text-xs text-ink-500">
               {PROMOTION_APPLICATION_MODE_LABELS[adminPromotion.applicationMode]} ·{' '}
               {PROMOTION_VISIBILITY_LABELS[adminPromotion.visibility]}
            </span>
         </th>
         <td className="px-4 py-3">
            <span className="block font-bold text-brand-700">{describeDiscount(adminPromotion)}</span>
            <span className="block text-xs text-ink-500">{PROMOTION_SCOPE_LABELS[adminPromotion.applyScope]}</span>
            {adminPromotion.maxDiscountAmount !== null && (
               <span className="block text-xs text-ink-500">Tối đa {formatVnd(adminPromotion.maxDiscountAmount)}</span>
            )}
         </td>
         <td data-align="left" className="px-4 py-3 text-ink-700">
            {conditions.length === 0 && !adminPromotion.hasUnsupportedCondition && 'Không có điều kiện'}
            <ul className="space-y-0.5">
               {conditions.map((condition) => (
                  <li key={condition}>{condition}</li>
               ))}
               {adminPromotion.hasUnsupportedCondition && (
                  <li className="font-semibold text-danger-700">Có điều kiện không đọc được</li>
               )}
            </ul>
         </td>
         <td className="px-4 py-3 text-ink-700">
            <span className="block">{formatDisplayDate(toVietnamDate(adminPromotion.startDate))}</span>
            <span className="block">{formatDisplayDate(toVietnamDate(adminPromotion.endDate))}</span>
         </td>
         <td className="px-4 py-3 text-ink-700">
            {adminPromotion.usedCount} / {adminPromotion.usageLimit ?? 'không giới hạn'}
         </td>
         <td className="px-4 py-3">
            <span
               className={cn(
                  'inline-block rounded-full px-3 py-1 text-xs font-bold ring-1',
                  PROMOTION_STATE_CLASSES[adminPromotion.state],
               )}
            >
               {PROMOTION_STATE_LABELS[adminPromotion.state]}
            </span>
         </td>
         {canManage && (
            <td className="px-4 py-3">
               <div className="flex flex-wrap items-center justify-center gap-2">
                  {!isConfirmingDisable && (
                     <>
                        <Button
                           variant="edit"
                           className="h-9 px-3"
                           aria-label={`Sửa mã ${adminPromotion.code}`}
                           icon={<Pencil className="size-4" aria-hidden="true" />}
                           onClick={() => onEdit(adminPromotion)}
                        >
                           Sửa
                        </Button>
                        <Button
                           variant={isActive ? 'remove' : 'restore'}
                           className="h-9 px-3"
                           aria-label={`${isActive ? 'Tắt' : 'Bật'} mã ${adminPromotion.code}`}
                           isLoading={statusMutation.isPending}
                           icon={
                              isActive ? (
                                 <PowerOff className="size-4" aria-hidden="true" />
                              ) : (
                                 <Power className="size-4" aria-hidden="true" />
                              )
                           }
                           onClick={() => (isActive ? setIsConfirmingDisable(true) : statusMutation.mutate('ACTIVE'))}
                        >
                           {isActive ? 'Tắt' : 'Bật'}
                        </Button>
                     </>
                  )}
                  {isConfirmingDisable && (
                     <>
                        <Button
                           variant="destructive"
                           className="h-9 px-3"
                           isLoading={statusMutation.isPending}
                           onClick={() => statusMutation.mutate('INACTIVE')}
                        >
                           Xác nhận tắt
                        </Button>
                        <Button variant="ghost" className="h-9 px-3" onClick={() => setIsConfirmingDisable(false)}>
                           Hủy
                        </Button>
                     </>
                  )}
               </div>
               {statusMutation.isError && <Alert variant="error">{getErrorMessage(statusMutation.error)}</Alert>}
            </td>
         )}
      </tr>
   );
}

export function PromotionTable({
   adminPromotions,
   cinemaNameById,
   canManage,
   onEdit,
   onStatusChanged,
}: PromotionTableProps): ReactElement {
   return (
      <div className="overflow-x-auto rounded-3xl bg-white shadow-card ring-1 ring-ink-200/80">
         <table className="w-full min-w-[960px] table-fixed text-left text-sm">
            <thead className="border-b border-ink-100 bg-ink-50/80 text-xs text-ink-500">
               <tr>
                  <th data-align="left" scope="col" className="w-[18%] px-4 py-3 font-semibold">
                     Mã và tên
                  </th>
                  <th scope="col" className="w-[11%] px-4 py-3 font-semibold">
                     Mức giảm
                  </th>
                  <th data-align="left" scope="col" className="px-4 py-3 font-semibold">
                     Điều kiện
                  </th>
                  <th scope="col" className="w-[12%] px-4 py-3 font-semibold">
                     Thời gian
                  </th>
                  <th scope="col" className="w-[10%] px-4 py-3 font-semibold">
                     Lượt dùng
                  </th>
                  <th scope="col" className="w-[11%] px-4 py-3 font-semibold">
                     Trạng thái
                  </th>
                  {canManage && (
                     <th scope="col" className="w-[17%] px-4 py-3 font-semibold">
                        Thao tác
                     </th>
                  )}
               </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
               {adminPromotions.map((adminPromotion) => (
                  <PromotionRow
                     key={adminPromotion.id}
                     adminPromotion={adminPromotion}
                     cinemaNameById={cinemaNameById}
                     canManage={canManage}
                     onEdit={onEdit}
                     onStatusChanged={onStatusChanged}
                  />
               ))}
            </tbody>
         </table>
      </div>
   );
}

export default PromotionTable;
