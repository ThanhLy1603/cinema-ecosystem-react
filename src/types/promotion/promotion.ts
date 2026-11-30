import type { MembershipTier } from '@/types/auth/auth';

export type DiscountType = 'PERCENT' | 'FIXED_AMOUNT';

export interface PublicPromotion {
  id: number;
  code: string | null;
  title: string;
  discountType: DiscountType;
  discountValue: number;
  maxDiscountAmount: number | null;
  minOrderAmount: number | null;
  startDate: string;
  endDate: string;
  thumbnailUrl: string | null;
}

export type PromotionScope = 'TICKET' | 'FNB' | 'ORDER';

export type PromotionStatus = 'ACTIVE' | 'INACTIVE';

export type PromotionState = 'SCHEDULED' | 'RUNNING' | 'ENDED' | 'EXHAUSTED' | 'DISABLED';

export type PromotionDay = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';

export interface PromotionRequest {
  code: string;
  title: string;
  discountType: DiscountType;
  discountValue: number;
  maxDiscountAmount: number | null;
  minOrderAmount: number | null;
  applyScope: PromotionScope;
  startDate: string;
  endDate: string;
  usageLimit: number | null;
  minTickets: number | null;
  applicableDays: PromotionDay[];
  allowedCinemaIds: number[];
  targetTiers: MembershipTier[];
  maxUsesPerUser: number | null;
  thumbnailUrl: string | null;
}

export interface AdminPromotion extends PromotionRequest {
  id: number;
  usedCount: number;
  hasUnsupportedCondition: boolean;
  status: PromotionStatus;
  state: PromotionState;
}
