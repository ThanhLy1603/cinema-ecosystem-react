export interface BookingPromotionRequest {
  code: string;
}

export interface BookingPromotion {
  code: string | null;
  title: string | null;
  discountAmount: number;
  ineligibleReason: string | null;
  totalAmount: number;
  finalAmount: number;
}
