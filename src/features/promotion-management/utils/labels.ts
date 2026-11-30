import type { SelectOption } from '@/components/ui/SelectField';
import { formatVnd } from '@/lib/common/currencyFormat';
import type { MembershipTier } from '@/types/auth/auth';
import type { AdminPromotion, PromotionDay, PromotionScope, PromotionState } from '@/types/promotion/promotion';

export const PROMOTION_STATE_LABELS: Record<PromotionState, string> = {
   RUNNING: 'Đang chạy',
   SCHEDULED: 'Sắp diễn ra',
   EXHAUSTED: 'Hết lượt',
   ENDED: 'Đã kết thúc',
   DISABLED: 'Đã tắt',
};

export const PROMOTION_STATE_CLASSES: Record<PromotionState, string> = {
   RUNNING: 'bg-brand-50 text-brand-700 ring-brand-100',
   SCHEDULED: 'bg-sky-50 text-sky-700 ring-sky-200',
   EXHAUSTED: 'bg-amber-50 text-amber-700 ring-amber-200',
   ENDED: 'bg-ink-100 text-ink-600 ring-ink-200',
   DISABLED: 'bg-danger-50 text-danger-700 ring-danger-200',
};

export const PROMOTION_SCOPE_LABELS: Record<PromotionScope, string> = {
   ORDER: 'Cả đơn',
   TICKET: 'Tiền vé',
   FNB: 'Bắp nước',
};

export const PROMOTION_DAY_LABELS: Record<PromotionDay, string> = {
   MONDAY: 'Thứ 2',
   TUESDAY: 'Thứ 3',
   WEDNESDAY: 'Thứ 4',
   THURSDAY: 'Thứ 5',
   FRIDAY: 'Thứ 6',
   SATURDAY: 'Thứ 7',
   SUNDAY: 'Chủ nhật',
};

export const MEMBERSHIP_TIER_LABELS: Record<MembershipTier, string> = {
   STAR: 'Star',
   GOLD: 'Gold',
   DIAMOND: 'Diamond',
};

export const DISCOUNT_TYPE_OPTIONS: SelectOption[] = [
   { value: 'PERCENT', label: 'Theo phần trăm' },
   { value: 'FIXED_AMOUNT', label: 'Số tiền cố định' },
];

export const PROMOTION_SCOPE_OPTIONS: SelectOption[] = Object.entries(PROMOTION_SCOPE_LABELS).map(([value, label]) => ({
   value,
   label,
}));

export const PROMOTION_STATE_FILTER_OPTIONS: SelectOption[] = [
   { value: '', label: 'Tất cả trạng thái' },
   ...Object.entries(PROMOTION_STATE_LABELS).map(([value, label]) => ({ value, label })),
];

export function describeDiscount(adminPromotion: AdminPromotion): string {
   return adminPromotion.discountType === 'PERCENT'
      ? `${Number(adminPromotion.discountValue)}%`
      : formatVnd(adminPromotion.discountValue);
}

export function describeConditions(
   adminPromotion: AdminPromotion,
   cinemaNameById: ReadonlyMap<number, string>,
): string[] {
   const conditions: string[] = [];
   if (adminPromotion.minOrderAmount !== null && adminPromotion.minOrderAmount > 0) {
      conditions.push(`Đơn từ ${formatVnd(adminPromotion.minOrderAmount)}`);
   }
   if (adminPromotion.minTickets !== null) {
      conditions.push(`Từ ${adminPromotion.minTickets} vé`);
   }
   if (adminPromotion.applicableDays.length > 0) {
      const dayLabels: string[] = adminPromotion.applicableDays.map(
         (promotionDay) => PROMOTION_DAY_LABELS[promotionDay],
      );
      conditions.push(`Suất chiếu ${dayLabels.join(', ')}`);
   }
   if (adminPromotion.targetTiers.length > 0) {
      const tierLabels: string[] = adminPromotion.targetTiers.map(
         (membershipTier) => MEMBERSHIP_TIER_LABELS[membershipTier],
      );
      conditions.push(`Hạng ${tierLabels.join(', ')}`);
   }
   if (adminPromotion.allowedCinemaIds.length > 0) {
      const cinemaNames: string[] = adminPromotion.allowedCinemaIds.map(
         (cinemaId) => cinemaNameById.get(cinemaId) ?? `Rạp số ${cinemaId}`,
      );
      conditions.push(`Tại ${cinemaNames.join(', ')}`);
   }
   if (adminPromotion.maxUsesPerUser !== null) {
      conditions.push(`Mỗi khách ${adminPromotion.maxUsesPerUser} lượt`);
   }
   return conditions;
}
