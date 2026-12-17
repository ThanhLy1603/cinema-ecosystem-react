import type { ReviewSort } from '@/types/community/movieReview';

export const MIN_REVIEW_RATING: number = 1;
export const MAX_REVIEW_RATING: number = 10;

const RATING_LABELS: Record<number, string> = {
   1: 'Rất tệ',
   2: 'Tệ',
   3: 'Kém',
   4: 'Chưa hay',
   5: 'Tạm được',
   6: 'Khá',
   7: 'Hay',
   8: 'Rất hay',
   9: 'Xuất sắc',
   10: 'Kiệt tác',
};

export const REVIEW_SORT_LABELS: Record<ReviewSort, string> = {
   NEWEST: 'Mới nhất',
   HELPFUL: 'Hữu ích nhất',
   HIGHEST: 'Điểm cao',
   LOWEST: 'Điểm thấp',
};

export const REVIEW_SORTS: ReviewSort[] = ['NEWEST', 'HELPFUL', 'HIGHEST', 'LOWEST'];

export const REVIEW_QUICK_PHRASES: string[] = [
   'Kịch bản cuốn hút',
   'Diễn xuất tốt',
   'Hình ảnh đẹp',
   'Âm nhạc ấn tượng',
   'Kết thúc bất ngờ',
   'Hơi dài',
   'Đáng xem ngoài rạp',
];

export function getRatingLabel(rating: number): string {
   return RATING_LABELS[Math.floor(rating)] ?? '';
}

export function getRatingToneClassName(rating: number): string {
   if (rating >= 8) {
      return 'bg-emerald-50 text-emerald-800 ring-emerald-200';
   }
   if (rating >= 5) {
      return 'bg-amber-50 text-amber-900 ring-amber-200';
   }
   return 'bg-danger-50 text-danger-700 ring-danger-200';
}

export function formatAverageRating(averageRating: number): string {
   return averageRating.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export function parseReviewSort(value: string | null): ReviewSort {
   return REVIEW_SORTS.find((reviewSort) => reviewSort === value) ?? 'NEWEST';
}
