import type { ReactElement } from 'react';
import SheetImportModal, { type SheetImportConfig } from '@/components/common/SheetImportModal';
import { PUBLIC_MOVIES_KEY } from '@/lib/movie/movieQueryKeys';
import type { CatalogImportType } from '@/types/movie/movieImport';
import { ADMIN_GENRES_KEY, ADMIN_PERSONS_KEY, PERSON_OPTIONS_KEY } from '../utils/queryKeys';

interface CatalogImportModalProps {
   catalogImportType: CatalogImportType;
   onClose: () => void;
}

const CATALOG_IMPORT_CONFIGS: Record<CatalogImportType, SheetImportConfig> = {
   genres: {
      title: 'Nhập thể loại từ Excel',
      description: 'Mỗi dòng một thể loại. Tên đã có sẽ được bỏ qua.',
      itemName: 'thể loại',
      nameHeader: 'Thể loại',
      templateFilename: 'mau-nhap-the-loai.xlsx',
      basePath: '/admin/genres/import',
      maxRows: 500,
      queryKeys: [ADMIN_GENRES_KEY, PUBLIC_MOVIES_KEY],
   },
   persons: {
      title: 'Nhập nghệ sĩ từ Excel',
      description: 'Mỗi dòng một người, kèm ảnh đại diện và tiểu sử nếu có. Tên đã có chỉ được cập nhật khi bạn chọn.',
      itemName: 'nghệ sĩ',
      nameHeader: 'Nghệ sĩ',
      templateFilename: 'mau-nhap-nghe-si.xlsx',
      basePath: '/admin/persons/import',
      maxRows: 500,
      queryKeys: [ADMIN_PERSONS_KEY, PERSON_OPTIONS_KEY],
   },
};

export function CatalogImportModal({ catalogImportType, onClose }: CatalogImportModalProps): ReactElement {
   return <SheetImportModal sheetImportConfig={CATALOG_IMPORT_CONFIGS[catalogImportType]} onClose={onClose} />;
}

export default CatalogImportModal;
