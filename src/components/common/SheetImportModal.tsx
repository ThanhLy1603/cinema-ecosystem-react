import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { createImportActions } from '@/api/sheetImportApi';
import { cn } from '@/lib/common/utils';
import type { SheetImportReport } from '@/types/common/sheetImport';
import ExcelImportModal from './ExcelImportModal';
import ImportStatusBadge from './ImportStatusBadge';

export interface SheetImportConfig {
   title: string;
   description: string;
   itemName: string;
   nameHeader: string;
   templateFilename: string;
   basePath: string;
   maxRows: number;
   queryKeys: readonly (readonly (string | number)[])[];
}

interface SheetImportModalProps {
   sheetImportConfig: SheetImportConfig;
   onClose: () => void;
}

const CELL_CLASSES: string = 'px-4 py-3 align-top';

export function SheetImportModal({ sheetImportConfig, onClose }: SheetImportModalProps): ReactElement {
   const queryClient: QueryClient = useQueryClient();

   function refreshImportedData(): void {
      for (const queryKey of sheetImportConfig.queryKeys) {
         void queryClient.invalidateQueries({ queryKey });
      }
   }

   function renderRows(sheetImportReport: SheetImportReport): ReactElement {
      return (
         <div className="overflow-x-auto rounded-xl ring-1 ring-ink-200">
            <table className="w-full min-w-[560px] text-left text-sm">
               <thead className="bg-ink-50 text-xs text-ink-500">
                  <tr>
                     <th className={CELL_CLASSES}>Dòng</th>
                     <th className={CELL_CLASSES}>{sheetImportConfig.nameHeader}</th>
                     <th className={CELL_CLASSES}>Kết quả</th>
                     <th className={CELL_CLASSES}>Ghi chú</th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-ink-100">
                  {sheetImportReport.rows.map((sheetImportRow) => (
                     <tr key={sheetImportRow.rowNumber}>
                        <td className={cn(CELL_CLASSES, 'text-ink-500')}>{sheetImportRow.rowNumber}</td>
                        <td className={cn(CELL_CLASSES, 'max-w-sm')}>
                           <p className="break-words font-semibold text-ink-900">
                              {sheetImportRow.name || 'Chưa có tên'}
                           </p>
                           {sheetImportRow.detail && (
                              <p className="line-clamp-2 text-xs text-ink-500">{sheetImportRow.detail}</p>
                           )}
                        </td>
                        <td className={CELL_CLASSES}>
                           <ImportStatusBadge importRowStatus={sheetImportRow.rowStatus} />
                        </td>
                        <td className={cn(CELL_CLASSES, 'text-ink-700')}>
                           {sheetImportRow.errors.map((errorMessage) => (
                              <p key={errorMessage}>{errorMessage}</p>
                           ))}
                        </td>
                     </tr>
                  ))}
               </tbody>
            </table>
         </div>
      );
   }

   return (
      <ExcelImportModal<SheetImportReport>
         title={sheetImportConfig.title}
         description={sheetImportConfig.description}
         itemName={sheetImportConfig.itemName}
         maxRows={sheetImportConfig.maxRows}
         templateFilename={sheetImportConfig.templateFilename}
         importActions={createImportActions<SheetImportReport>(sheetImportConfig.basePath)}
         renderRows={renderRows}
         onImported={refreshImportedData}
         onClose={onClose}
      />
   );
}

export default SheetImportModal;
