import type { BookingStatus } from '@/types/booking/bookingDetail';

export const REFUND_CAUSE_LABELS: Record<BookingStatus, string> = {
   REFUND_REQUIRED: 'Đã trả tiền nhưng chưa được phát vé',
   PAID: 'Đơn đã có vé từ giao dịch khác',
   REFUNDED: 'Trả thêm sau khi đơn đã hoàn tiền',
   PENDING: 'Giao dịch không còn khớp với đơn',
   CANCELLED: 'Giao dịch không còn khớp với đơn',
   EXPIRED: 'Giao dịch không còn khớp với đơn',
};
