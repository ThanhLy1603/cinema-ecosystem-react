import { emptyToNull, validateRequiredSelection, validateRequiredText } from '@/lib/common/formValidation';
import { parseValidMoneyInput, validateMoneyInput } from '@/lib/common/moneyInput';
import { isValidDate, toVietnamDate, todayInVietnam } from '@/lib/common/vietnamTime';
import type { MembershipTier } from '@/types/auth/auth';
import type {
   AdminPromotion,
   DiscountType,
   PromotionApplicationMode,
   PromotionDay,
   PromotionRequest,
   PromotionScope,
   PromotionVisibility,
} from '@/types/promotion/promotion';

export interface PromotionFormValues {
   code: string;
   title: string;
   discountType: string;
   discountValue: string;
   maxDiscountAmount: string;
   minOrderAmount: string;
   applyScope: string;
   applicationMode: string;
   visibility: string;
   fromDate: string;
   toDate: string;
   usageLimit: string;
   minTickets: string;
   maxUsesPerUser: string;
   applicableDays: PromotionDay[];
   targetTiers: MembershipTier[];
   allowedCinemaIds: number[];
}

export type PromotionFormErrors = Partial<Record<keyof PromotionFormValues, string>>;

const CODE_PATTERN: RegExp = /^[A-Za-z0-9_-]{3,50}$/;
const INTEGER_PATTERN: RegExp = /^\d+$/;
const MAX_TITLE_LENGTH: number = 255;
const MAX_PERCENT: number = 100;
const MAX_USAGE_LIMIT: number = 1000000;
const MAX_MIN_TICKETS: number = 8;
const MAX_USES_PER_USER: number = 1000;

function toOptionalText(value: number | null): string {
   return value === null || value === 0 ? '' : String(Number(value));
}

export function buildPromotionFormValues(adminPromotion: AdminPromotion | null): PromotionFormValues {
   if (!adminPromotion) {
      return {
         code: '',
         title: '',
         discountType: 'PERCENT',
         discountValue: '',
         maxDiscountAmount: '',
         minOrderAmount: '',
         applyScope: 'ORDER',
         applicationMode: 'CODE',
         visibility: 'PUBLIC',
         fromDate: todayInVietnam(),
         toDate: '',
         usageLimit: '',
         minTickets: '',
         maxUsesPerUser: '',
         applicableDays: [],
         targetTiers: [],
         allowedCinemaIds: [],
      };
   }
   return {
      code: adminPromotion.code,
      title: adminPromotion.title,
      discountType: adminPromotion.discountType,
      discountValue: String(Number(adminPromotion.discountValue)),
      maxDiscountAmount: toOptionalText(adminPromotion.maxDiscountAmount),
      minOrderAmount: toOptionalText(adminPromotion.minOrderAmount),
      applyScope: adminPromotion.applyScope,
      applicationMode: adminPromotion.applicationMode,
      visibility: adminPromotion.visibility,
      fromDate: toVietnamDate(adminPromotion.startDate),
      toDate: toVietnamDate(adminPromotion.endDate),
      usageLimit: toOptionalText(adminPromotion.usageLimit),
      minTickets: toOptionalText(adminPromotion.minTickets),
      maxUsesPerUser: toOptionalText(adminPromotion.maxUsesPerUser),
      applicableDays: adminPromotion.applicableDays,
      targetTiers: adminPromotion.targetTiers,
      allowedCinemaIds: adminPromotion.allowedCinemaIds,
   };
}

function validateOptionalCount(value: string, maximum: number): string | undefined {
   const trimmedValue: string = value.trim();
   if (trimmedValue.length === 0) {
      return undefined;
   }
   if (!INTEGER_PATTERN.test(trimmedValue) || Number(trimmedValue) < 1) {
      return 'Nhập số nguyên từ 1';
   }
   return Number(trimmedValue) > maximum ? `Tối đa ${maximum.toLocaleString('vi-VN')}` : undefined;
}

function validateCode(code: string): string | undefined {
   if (code.trim().length === 0) {
      return 'Vui lòng nhập mã giảm giá';
   }
   return CODE_PATTERN.test(code.trim()) ? undefined : 'Mã từ 3 đến 50 ký tự, gồm chữ không dấu, số, - và _';
}

function validateDiscountValue(promotionFormValues: PromotionFormValues): string | undefined {
   if (promotionFormValues.discountType !== 'PERCENT') {
      const moneyError: string | undefined = validateMoneyInput(
         promotionFormValues.discountValue,
         'Vui lòng nhập số tiền giảm',
         'Số tiền giảm',
      );
      return moneyError ?? (parseValidMoneyInput(promotionFormValues.discountValue) ? undefined : 'Phải lớn hơn 0');
   }
   const percentText: string = promotionFormValues.discountValue.trim();
   if (percentText.length === 0) {
      return 'Vui lòng nhập phần trăm giảm';
   }
   const isValidPercent: boolean =
      INTEGER_PATTERN.test(percentText) && Number(percentText) >= 1 && Number(percentText) <= MAX_PERCENT;
   return isValidPercent ? undefined : 'Nhập số nguyên từ 1 đến 100';
}

function validateOptionalMoney(value: string, label: string): string | undefined {
   return value.trim().length === 0 ? undefined : validateMoneyInput(value, '', label);
}

function validateToDate(promotionFormValues: PromotionFormValues, isCreating: boolean): string | undefined {
   if (!isValidDate(promotionFormValues.toDate)) {
      return 'Vui lòng chọn ngày kết thúc';
   }
   if (promotionFormValues.toDate < promotionFormValues.fromDate) {
      return 'Ngày kết thúc phải sau hoặc bằng ngày bắt đầu';
   }
   return isCreating && promotionFormValues.toDate < todayInVietnam() ? 'Ngày kết thúc đã qua' : undefined;
}

export function validatePromotionForm(
   promotionFormValues: PromotionFormValues,
   isCreating: boolean,
): PromotionFormErrors {
   return {
      code: validateCode(promotionFormValues.code),
      title: validateRequiredText(promotionFormValues.title, 'Vui lòng nhập tên chương trình', MAX_TITLE_LENGTH),
      discountType: validateRequiredSelection(promotionFormValues.discountType, 'Vui lòng chọn loại giảm giá'),
      discountValue: validateDiscountValue(promotionFormValues),
      maxDiscountAmount:
         promotionFormValues.discountType === 'PERCENT'
            ? validateOptionalMoney(promotionFormValues.maxDiscountAmount, 'Mức giảm tối đa')
            : undefined,
      minOrderAmount: validateOptionalMoney(promotionFormValues.minOrderAmount, 'Đơn tối thiểu'),
      applyScope: validateRequiredSelection(promotionFormValues.applyScope, 'Vui lòng chọn phần tiền được giảm'),
      applicationMode: validateRequiredSelection(promotionFormValues.applicationMode, 'Vui lòng chọn cách áp dụng'),
      visibility: validateRequiredSelection(promotionFormValues.visibility, 'Vui lòng chọn quyền hiển thị'),
      fromDate: isValidDate(promotionFormValues.fromDate) ? undefined : 'Vui lòng chọn ngày bắt đầu',
      toDate: validateToDate(promotionFormValues, isCreating),
      usageLimit: validateOptionalCount(promotionFormValues.usageLimit, MAX_USAGE_LIMIT),
      minTickets: validateOptionalCount(promotionFormValues.minTickets, MAX_MIN_TICKETS),
      maxUsesPerUser: validateOptionalCount(promotionFormValues.maxUsesPerUser, MAX_USES_PER_USER),
   };
}

function parseOptionalCount(value: string): number | null {
   return value.trim().length === 0 ? null : Number(value.trim());
}

function parseOptionalMoney(value: string): number | null {
   const amount: number | null = value.trim().length === 0 ? null : parseValidMoneyInput(value);
   return amount === 0 ? null : amount;
}

function toPeriodInstant(date: string, timeOfDay: string, originalInstant: string | undefined): string {
   return originalInstant && toVietnamDate(originalInstant) === date ? originalInstant : `${date}T${timeOfDay}+07:00`;
}

export function buildPromotionRequest(
   promotionFormValues: PromotionFormValues,
   adminPromotion: AdminPromotion | null,
   thumbnailUrl: string,
): PromotionRequest {
   const isPercent: boolean = promotionFormValues.discountType === 'PERCENT';
   return {
      code: promotionFormValues.code.trim(),
      title: promotionFormValues.title.trim(),
      discountType: promotionFormValues.discountType as DiscountType,
      discountValue: isPercent
         ? Number(promotionFormValues.discountValue.trim())
         : (parseValidMoneyInput(promotionFormValues.discountValue) ?? 0),
      maxDiscountAmount: isPercent ? parseOptionalMoney(promotionFormValues.maxDiscountAmount) : null,
      minOrderAmount: parseOptionalMoney(promotionFormValues.minOrderAmount),
      applyScope: promotionFormValues.applyScope as PromotionScope,
      applicationMode: promotionFormValues.applicationMode as PromotionApplicationMode,
      visibility: promotionFormValues.visibility as PromotionVisibility,
      startDate: toPeriodInstant(promotionFormValues.fromDate, '00:00:00', adminPromotion?.startDate),
      endDate: toPeriodInstant(promotionFormValues.toDate, '23:59:59', adminPromotion?.endDate),
      usageLimit: parseOptionalCount(promotionFormValues.usageLimit),
      minTickets: parseOptionalCount(promotionFormValues.minTickets),
      maxUsesPerUser: parseOptionalCount(promotionFormValues.maxUsesPerUser),
      applicableDays: promotionFormValues.applicableDays,
      targetTiers: promotionFormValues.targetTiers,
      allowedCinemaIds: promotionFormValues.allowedCinemaIds,
      thumbnailUrl: emptyToNull(thumbnailUrl),
   };
}
