import { FileSpreadsheet } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import Button from '@/components/ui/Button';
import SheetImportModal, { type SheetImportConfig } from './SheetImportModal';

interface SheetImportButtonProps {
   label?: string;
   sheetImportConfig: SheetImportConfig;
}

export function SheetImportButton({
   label = 'Nhập từ Excel',
   sheetImportConfig,
}: SheetImportButtonProps): ReactElement {
   const [isOpen, setIsOpen] = useState<boolean>(false);

   return (
      <>
         <Button
            variant="secondary"
            icon={<FileSpreadsheet className="size-4" aria-hidden="true" />}
            onClick={() => setIsOpen(true)}
         >
            {label}
         </Button>
         {isOpen && <SheetImportModal sheetImportConfig={sheetImportConfig} onClose={() => setIsOpen(false)} />}
      </>
   );
}

export default SheetImportButton;
