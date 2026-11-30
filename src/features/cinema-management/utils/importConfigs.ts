import type { SheetImportConfig } from '@/components/common/SheetImportModal';
import { CINEMA_OPTIONS_KEY, PUBLIC_CINEMAS_KEY } from '@/lib/cinema/cinemaQueryKeys';

const ADMIN_CINEMAS_ROOT_KEY: readonly string[] = ['admin-cinemas'];

export const CINEMA_IMPORT_CONFIG: SheetImportConfig = {
   title: 'Nhập cụm rạp từ Excel',
   description: 'Mỗi dòng một cụm rạp. Tên đã có chỉ được cập nhật khi bạn chọn. Phòng chiếu nhập ở tệp riêng.',
   itemName: 'cụm rạp',
   nameHeader: 'Cụm rạp',
   templateFilename: 'mau-nhap-cum-rap.xlsx',
   basePath: '/admin/cinemas/import',
   maxRows: 500,
   queryKeys: [ADMIN_CINEMAS_ROOT_KEY, CINEMA_OPTIONS_KEY, PUBLIC_CINEMAS_KEY],
};

export const HALL_IMPORT_CONFIG: SheetImportConfig = {
   title: 'Nhập phòng chiếu từ Excel',
   description:
      'Mỗi dòng một phòng của một cụm rạp. Phòng đã có chỉ được cập nhật khi bạn chọn. Phòng mới chưa có ghế.',
   itemName: 'phòng',
   nameHeader: 'Phòng chiếu',
   templateFilename: 'mau-nhap-phong-chieu.xlsx',
   basePath: '/admin/halls/import',
   maxRows: 500,
   queryKeys: [ADMIN_CINEMAS_ROOT_KEY, PUBLIC_CINEMAS_KEY],
};
