import type { SheetImportConfig } from '@/components/common/SheetImportModal';
import { PUBLIC_SHOWTIMES_KEY } from '@/lib/showtime/showtimeQueryKeys';
import { ADMIN_SHOWTIMES_KEY } from './queryKeys';

export const SHOWTIME_IMPORT_CONFIG: SheetImportConfig = {
   title: 'Nhập suất chiếu từ Excel',
   description:
      'Mỗi dòng một suất. Suất đã có chỉ được cập nhật giá vé khi bạn chọn, suất trùng giờ được báo trước khi tạo.',
   itemName: 'suất',
   nameHeader: 'Phim',
   templateFilename: 'mau-nhap-suat-chieu.xlsx',
   basePath: '/admin/showtimes/import',
   maxRows: 200,
   queryKeys: [ADMIN_SHOWTIMES_KEY, PUBLIC_SHOWTIMES_KEY],
};
