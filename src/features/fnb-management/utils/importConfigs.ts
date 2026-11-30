import type { SheetImportConfig } from '@/components/common/SheetImportModal';
import { PUBLIC_FNB_KEY } from '@/lib/fnb/fnbQueryKeys';
import { ADMIN_FNB_KEY } from './queryKeys';

export const FNB_ITEM_IMPORT_CONFIG: SheetImportConfig = {
   title: 'Nhập món từ Excel',
   description: 'Mỗi dòng một món. Tên đã có chỉ được cập nhật khi bạn chọn.',
   itemName: 'món',
   nameHeader: 'Món',
   templateFilename: 'mau-nhap-mon.xlsx',
   basePath: '/admin/fnb/items/import',
   maxRows: 500,
   queryKeys: [ADMIN_FNB_KEY, PUBLIC_FNB_KEY],
};

export const FNB_COMBO_IMPORT_CONFIG: SheetImportConfig = {
   title: 'Nhập combo từ Excel',
   description: 'Mỗi dòng một combo, thành phần là các món đã có. Tên đã có chỉ được cập nhật khi bạn chọn.',
   itemName: 'combo',
   nameHeader: 'Combo',
   templateFilename: 'mau-nhap-combo.xlsx',
   basePath: '/admin/fnb/combos/import',
   maxRows: 500,
   queryKeys: [ADMIN_FNB_KEY, PUBLIC_FNB_KEY],
};
