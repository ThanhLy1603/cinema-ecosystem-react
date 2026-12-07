import type { BookingDetail, BookingStatus } from '@/types/booking/bookingDetail';
import type { CheckInResultCode, TicketScanAction } from '@/types/staff/checkIn';
import type { Shift } from '@/types/staff/shift';
import type { ReceiptPaymentMethod } from '@/types/staff/ticketSales';

export type AuditAction =
  | 'UNDO_CHECK_IN'
  | 'REFUND_BOOKING'
  | 'REFUND_TRANSACTION'
  | 'REISSUE_TICKET'
  | 'COUNTER_TICKET_SALE'
  | 'COUNTER_FNB_SALE'
  | 'SHIFT_OPENED'
  | 'SHIFT_CLOSED'
  | 'SCAN_RATE_LIMITED'
  | 'FNB_ITEM_PRICE_CHANGED'
  | 'FNB_COMBO_PRICE_CHANGED'
  | 'SHOWTIME_PRICE_CHANGED'
  | 'PRICE_RULE_CREATED'
  | 'PRICE_RULE_UPDATED'
  | 'PRICE_RULE_DELETED'
  | 'PRICE_RULE_RESTORED'
  | 'SEAT_SURCHARGE_CHANGED'
  | 'PROMOTION_CREATED'
  | 'PROMOTION_UPDATED'
  | 'PROMOTION_ACTIVATED'
  | 'PROMOTION_DEACTIVATED';

export type RevenueChannelCode = 'ONLINE' | 'COUNTER_TICKET' | 'COUNTER_FNB';

export interface OperationsScanLog {
  id: number;
  bookingCode: string | null;
  scannedCode: string;
  action: TicketScanAction;
  resultCode: CheckInResultCode;
  ticketCount: number;
  staffUserId: number;
  staffName: string;
  cinemaId: number;
  cinemaName: string;
  createdAt: string;
}

export interface OperationsFnbDelivery {
  id: number;
  bookingCode: string;
  productName: string;
  quantity: number;
  staffUserId: number;
  staffName: string;
  cinemaId: number;
  cinemaName: string;
  createdAt: string;
}

export interface OperationsAuditLog {
  id: number;
  action: AuditAction;
  actorName: string | null;
  cinemaId: number | null;
  cinemaName: string | null;
  targetType: string | null;
  targetCode: string | null;
  detail: string | null;
  createdAt: string;
}

export interface RevenueChannel {
  channel: RevenueChannelCode;
  orderCount: number;
  amount: number;
}

export interface StaffRevenue {
  staffUserId: number;
  staffName: string;
  orderCount: number;
  amount: number;
}

export interface RevenueReport {
  totalAmount: number;
  totalOrders: number;
  channels: RevenueChannel[];
  staff: StaffRevenue[];
  shifts: Shift[];
}

export interface StatisticsTotals {
  receivedAmount: number;
  refundedAmount: number;
  netAmount: number;
  ticketsSold: number;
  completedShowtimes: number;
  occupiedSeats: number;
  sellableSeats: number;
}

export interface DailySales {
  date: string;
  receivedAmount: number;
  refundedAmount: number;
  ticketsSold: number;
}

export interface CinemaStatistics {
  cinemaId: number;
  cinemaName: string;
  totals: StatisticsTotals;
}

export interface MovieStatistics {
  movieId: number;
  movieTitle: string;
  completedShowtimes: number;
  occupiedSeats: number;
  sellableSeats: number;
}

export interface StatisticsReport {
  previousFrom: string;
  previousTo: string;
  current: StatisticsTotals;
  previous: StatisticsTotals;
  daily: DailySales[];
  cinemas: CinemaStatistics[];
  movies: MovieStatistics[];
}

export interface BookingException {
  booking: BookingDetail;
  salesChannel: 'ONLINE' | 'COUNTER';
  paymentMethod: ReceiptPaymentMethod | null;
  checkedInTicketCount: number;
  canRefund: boolean;
  refundBlockedReason: string | null;
  canReissue: boolean;
  reissueBlockedReason: string | null;
  refundedAmount: number | null;
  refundReason: string | null;
  refundedAt: string | null;
}

export interface RefundCase {
  paymentId: number;
  bookingCode: string;
  bookingStatus: BookingStatus;
  cinemaName: string;
  customerName: string | null;
  customerEmail: string | null;
  paymentMethod: ReceiptPaymentMethod;
  transactionRef: string;
  gatewayTransactionNo: string | null;
  amount: number;
  paidAt: string | null;
  refundedAt: string | null;
  refundedByName: string | null;
  refundReason: string | null;
}

export interface RefundCaseFilter {
  resolved: boolean;
  cinemaId?: number;
  keyword?: string;
  page: number;
  size: number;
}

export interface BookingExceptionActionRequest {
  reason: string;
}

export interface OperationsFilter {
  cinemaId?: number;
  staffUserId?: number;
  from?: string;
  to?: string;
  page: number;
  size: number;
}
