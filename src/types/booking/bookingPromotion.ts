import type { PromotionApplicationMode } from '@/types/promotion/promotion';

export interface BookingPromotionRequest {
  code: string;
}

export interface BookingPromotion {
  code: string | null;
  title: string | null;
  applicationMode: PromotionApplicationMode | null;
  enteredCode: string | null;
  discountAmount: number;
  ineligibleReason: string | null;
  totalAmount: number;
  finalAmount: number;
  paymentLocked: boolean;
  pointsBalance: number;
  maxRedeemablePoints: number;
  requestedPoints: number;
  appliedPoints: number;
  pointsDiscountAmount: number;
}

export interface BookingPointsRequest {
  points: number;
}
