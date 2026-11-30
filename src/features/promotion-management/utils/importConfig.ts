import type { SheetImportConfig } from '@/components/common/SheetImportModal';
import { ADMIN_PROMOTIONS_KEY, PUBLIC_PROMOTIONS_KEY } from '@/lib/promotion/promotionQueryKeys';

export const PROMOTION_IMPORT_CONFIG: SheetImportConfig = {
   title: 'Nhập mã khuyến mãi từ Excel',
   description: 'Mỗi dòng một mã kèm điều kiện và ảnh đại diện nếu có. Mã đã có chỉ được cập nhật khi bạn chọn.',
   itemName: 'mã',
   nameHeader: 'Mã giảm giá',
   templateFilename: 'mau-nhap-ma-khuyen-mai.xlsx',
   basePath: '/admin/promotions/import',
   maxRows: 500,
   queryKeys: [ADMIN_PROMOTIONS_KEY, PUBLIC_PROMOTIONS_KEY],
};
