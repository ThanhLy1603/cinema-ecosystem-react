import { formatVnd } from '@/lib/common/currencyFormat';
import { formatDisplayDate, toVietnamDate } from '@/lib/common/vietnamTime';
import type { MembershipTier } from '@/types/auth/auth';
import type { PromotionDay, PromotionScope, PublicPromotion } from '@/types/promotion/promotion';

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

export const PROMOTION_SCOPE_LABELS: Record<PromotionScope, string> = {
   ORDER: 'Cả đơn',
   TICKET: 'Tiền vé',
   FNB: 'Bắp nước',
};

export function formatDiscountValue(publicPromotion: PublicPromotion): string {
   return publicPromotion.discountType === 'PERCENT'
      ? `${Number(publicPromotion.discountValue)}%`
      : formatVnd(publicPromotion.discountValue);
}

export function describePromotion(publicPromotion: PublicPromotion): string[] {
   const scopeLabel: string | undefined = PROMOTION_SCOPE_LABELS[publicPromotion.applyScope];
   const discountParts: string[] = [`Giảm ${formatDiscountValue(publicPromotion)}`];
   if (scopeLabel) {
      discountParts.push(` trên ${scopeLabel.toLowerCase()}`);
   }
   if (publicPromotion.minOrderAmount != null && publicPromotion.minOrderAmount > 0) {
      discountParts.push(` cho đơn từ ${formatVnd(publicPromotion.minOrderAmount)}`);
   }
   if (publicPromotion.discountType === 'PERCENT' && publicPromotion.maxDiscountAmount != null) {
      discountParts.push(`, tối đa ${formatVnd(publicPromotion.maxDiscountAmount)}`);
   }
   const startDate: string = formatDisplayDate(toVietnamDate(publicPromotion.startDate));
   const endDate: string = formatDisplayDate(toVietnamDate(publicPromotion.endDate));
   const details: string[] = [`${discountParts.join('')}.`, `Áp dụng từ ${startDate} đến ${endDate}.`];
   if (publicPromotion.minTickets != null) {
      details.push(`Mua từ ${publicPromotion.minTickets} vé.`);
   }
   if (publicPromotion.applicableDays?.length > 0) {
      const dayLabels: string[] = publicPromotion.applicableDays.map(
         (promotionDay) => PROMOTION_DAY_LABELS[promotionDay],
      );
      details.push(`Áp dụng cho suất chiếu vào ${dayLabels.join(', ')}.`);
   }
   if (publicPromotion.allowedCinemaNames?.length > 0) {
      details.push(`Cụm rạp áp dụng: ${publicPromotion.allowedCinemaNames.join(', ')}.`);
   }
   if (publicPromotion.targetTiers?.length > 0) {
      const tierLabels: string[] = publicPromotion.targetTiers.map(
         (membershipTier) => MEMBERSHIP_TIER_LABELS[membershipTier],
      );
      details.push(`Dành cho thành viên hạng ${tierLabels.join(', ')}.`);
   }
   if (publicPromotion.maxUsesPerUser != null) {
      details.push(`Tối đa ${publicPromotion.maxUsesPerUser} lượt mỗi khách.`);
   }
   return details;
}

export function formatPromotionEndDate(publicPromotion: PublicPromotion): string {
   return `Hết hạn ${formatDisplayDate(toVietnamDate(publicPromotion.endDate))}`;
}
