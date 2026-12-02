import { useMutation, useQuery, type UseMutationResult, type UseQueryResult } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { deletePriceRule, listPriceRules, restorePriceRule } from '@/api/showtime/pricingApi';
import RestoreButton from '@/components/common/RestoreButton';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import SelectField, { type SelectOption } from '@/components/ui/SelectField';
import { getErrorMessage } from '@/lib/common/apiError';
import { formatVnd } from '@/lib/common/currencyFormat';
import { PRICE_RULE_TYPE_DESCRIPTIONS, PRICE_RULE_TYPE_LABELS } from '@/lib/showtime/priceLabels';
import type { PriceRule, PriceRuleType } from '@/types/showtime/pricing';
import { describeCondition, describeValidity } from '../utils/describe';
import { adminPriceRuleListKey } from '../utils/queryKeys';

const DELETED_FILTER_OPTIONS: SelectOption[] = [
   { value: '', label: 'Chưa xóa' },
   { value: 'true', label: 'Đã xóa' },
];

interface PriceRuleSectionProps {
   ruleType: PriceRuleType;
   deletedFilter: string;
   canManage: boolean;
   onDeletedFilterChange: (deletedFilter: string) => void;
   onCreate: (ruleType: PriceRuleType) => void;
   onEdit: (priceRule: PriceRule) => void;
   onChanged: () => void;
}

interface PriceRuleRowProps {
   priceRule: PriceRule;
   canManage: boolean;
   onEdit: (priceRule: PriceRule) => void;
   onChanged: () => void;
}

function PriceRuleRow({ priceRule, canManage, onEdit, onChanged }: PriceRuleRowProps): ReactElement {
   const [isConfirmingDelete, setIsConfirmingDelete] = useState<boolean>(false);
   const validityLabel: string | null = describeValidity(priceRule);
   const deleteMutation: UseMutationResult<void, unknown, void> = useMutation<void, unknown, void>({
      mutationFn: () => deletePriceRule(priceRule.id),
      onSuccess: onChanged,
   });

   return (
      <tr className="hover:bg-ink-50/60">
         <th data-align="left" scope="row" className="px-4 py-3 font-semibold text-ink-900">
            {priceRule.ruleName}
         </th>
         <td data-align="left" className="px-4 py-3 text-ink-700">
            {describeCondition(priceRule)}
         </td>
         <td className="px-4 py-3 text-ink-700">{validityLabel ?? 'Không giới hạn'}</td>
         <td className="whitespace-nowrap px-4 py-3 font-bold text-brand-700">
            +{formatVnd(priceRule.surchargeAmount)}
         </td>
         {canManage && (
            <td className="px-4 py-3">
               <div className="flex flex-wrap items-center justify-center gap-2">
                  {priceRule.deleted && (
                     <RestoreButton restore={() => restorePriceRule(priceRule.id)} onRestored={onChanged} />
                  )}
                  {!priceRule.deleted && !isConfirmingDelete && (
                     <>
                        <Button
                           variant="edit"
                           className="h-9 px-3"
                           icon={<Pencil className="size-4" aria-hidden="true" />}
                           onClick={() => onEdit(priceRule)}
                        >
                           Sửa
                        </Button>
                        <Button
                           variant="remove"
                           className="h-9 px-3"
                           aria-label={`Xóa quy tắc ${priceRule.ruleName}`}
                           icon={<Trash2 className="size-4" aria-hidden="true" />}
                           onClick={() => setIsConfirmingDelete(true)}
                        />
                     </>
                  )}
                  {!priceRule.deleted && isConfirmingDelete && (
                     <>
                        <Button
                           variant="destructive"
                           className="h-9 px-3"
                           isLoading={deleteMutation.isPending}
                           onClick={() => deleteMutation.mutate()}
                        >
                           Xác nhận xóa
                        </Button>
                        <Button variant="ghost" className="h-9 px-3" onClick={() => setIsConfirmingDelete(false)}>
                           Hủy
                        </Button>
                     </>
                  )}
               </div>
               {deleteMutation.isError && <Alert variant="error">{getErrorMessage(deleteMutation.error)}</Alert>}
            </td>
         )}
      </tr>
   );
}

export function PriceRuleSection({
   ruleType,
   deletedFilter,
   canManage,
   onDeletedFilterChange,
   onCreate,
   onEdit,
   onChanged,
}: PriceRuleSectionProps): ReactElement {
   const isShowingDeleted: boolean = canManage && deletedFilter === 'true';
   const priceRulesQuery: UseQueryResult<PriceRule[]> = useQuery<PriceRule[]>({
      queryKey: adminPriceRuleListKey(isShowingDeleted),
      queryFn: () => listPriceRules(isShowingDeleted),
   });
   const priceRules: PriceRule[] =
      priceRulesQuery.data?.filter((priceRule) => priceRule.ruleType === ruleType) ?? [];
   const ruleTypeLabel: string = ruleType === 'DAY_TYPE' ? 'ngày chiếu' : PRICE_RULE_TYPE_LABELS[ruleType].toLowerCase();

   return (
      <section className="space-y-4 rounded-lg bg-white p-5 shadow-card ring-1 ring-ink-200/80">
         <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
               <h2 className="text-base font-bold text-ink-900">Phụ thu theo {ruleTypeLabel}</h2>
               <p className="mt-1 text-sm text-ink-500">{PRICE_RULE_TYPE_DESCRIPTIONS[ruleType]}</p>
            </div>
            {canManage && !isShowingDeleted && (
               <Button
                  icon={<Plus className="size-4" aria-hidden="true" />}
                  onClick={() => onCreate(ruleType)}
               >
                  Thêm quy tắc
               </Button>
            )}
         </div>
         {canManage && (
            <div className="max-w-xs">
               <SelectField
                  id="price-rule-deleted-filter"
                  label="Trạng thái quy tắc"
                  value={deletedFilter}
                  onChange={onDeletedFilterChange}
                  options={DELETED_FILTER_OPTIONS}
               />
            </div>
         )}
         {priceRulesQuery.isPending && <p className="text-sm text-ink-500">Đang tải quy tắc giá...</p>}
         {priceRulesQuery.isError && <Alert variant="error">{getErrorMessage(priceRulesQuery.error)}</Alert>}
         {priceRulesQuery.data && priceRules.length === 0 && (
            <p className="rounded-xl bg-ink-50 px-4 py-6 text-center text-sm text-ink-500">
               {isShowingDeleted ? 'Nhóm này chưa có quy tắc đã xóa.' : 'Nhóm này chưa có quy tắc phụ thu.'}
            </p>
         )}
         {priceRules.length > 0 && (
            <div className="overflow-x-auto rounded-xl ring-1 ring-ink-200">
               <table className="w-full min-w-[760px] table-fixed text-left text-sm">
                  <thead className="border-b border-ink-100 bg-ink-50/80 text-xs text-ink-500">
                     <tr>
                        <th data-align="left" scope="col" className="w-[24%] px-4 py-2.5 font-semibold">
                           Tên quy tắc
                        </th>
                        <th data-align="left" scope="col" className="px-4 py-2.5 font-semibold">
                           Điều kiện áp dụng
                        </th>
                        <th scope="col" className="w-[18%] px-4 py-2.5 font-semibold">
                           Hiệu lực
                        </th>
                        <th scope="col" className="w-[13%] px-4 py-2.5 font-semibold">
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
                     {priceRules.map((priceRule) => (
                        <PriceRuleRow
                           key={priceRule.id}
                           priceRule={priceRule}
                           canManage={canManage}
                           onEdit={onEdit}
                           onChanged={onChanged}
                        />
                     ))}
                  </tbody>
               </table>
            </div>
         )}
      </section>
   );
}

export default PriceRuleSection;
