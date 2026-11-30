import { useMutation, type UseMutationResult } from '@tanstack/react-query';
import { Download, FileSpreadsheet } from 'lucide-react';
import { useState, type ReactElement, type ReactNode } from 'react';
import Modal from '@/components/common/Modal';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import { getErrorMessage } from '@/lib/common/apiError';
import { downloadBlob } from '@/lib/common/downloadBlob';
import type { ImportActions, ImportReport, ImportRow } from '@/types/common/sheetImport';
import FileDropZone from './FileDropZone';

interface ExcelImportModalProps<TImportReport extends ImportReport> {
   title: string;
   description: string;
   itemName: string;
   maxRows: number;
   templateFilename: string;
   importActions: ImportActions<TImportReport>;
   renderRows: (importReport: TImportReport) => ReactNode;
   importedAction?: ReactNode;
   onImported: () => void;
   onClose: () => void;
}

interface ImportSubmission {
   file: File;
   updateExisting: boolean;
}

function describeImportAction(createCount: number, updateCount: number, itemName: string): string {
   if (updateCount === 0) {
      return `Tạo ${createCount} ${itemName} hợp lệ`;
   }
   return createCount === 0
      ? `Cập nhật ${updateCount} ${itemName}`
      : `Tạo ${createCount} và cập nhật ${updateCount} ${itemName}`;
}

function isRejectedRow(importRow: ImportRow): boolean {
   return importRow.rowStatus === 'DUPLICATE' || importRow.rowStatus === 'ERROR';
}

export function ExcelImportModal<TImportReport extends ImportReport>({
   title,
   description,
   itemName,
   maxRows,
   templateFilename,
   importActions,
   renderRows,
   importedAction,
   onImported,
   onClose,
}: ExcelImportModalProps<TImportReport>): ReactElement {
   const [selectedFile, setSelectedFile] = useState<File | null>(null);
   const [shouldUpdateExisting, setShouldUpdateExisting] = useState<boolean>(false);
   const templateMutation: UseMutationResult<Blob, unknown, void> = useMutation<Blob, unknown, void>({
      mutationFn: () => importActions.downloadTemplate(),
      onSuccess: (blob) => downloadBlob(blob, templateFilename),
   });
   const previewMutation: UseMutationResult<TImportReport, unknown, File> = useMutation<TImportReport, unknown, File>({
      mutationFn: (file) => importActions.previewImport(file),
   });
   const importMutation: UseMutationResult<TImportReport, unknown, ImportSubmission> = useMutation<
      TImportReport,
      unknown,
      ImportSubmission
   >({
      mutationFn: (importSubmission) =>
         importActions.importRows(importSubmission.file, importSubmission.updateExisting),
      onSuccess: onImported,
   });
   const exportMutation: UseMutationResult<Blob, unknown, number[]> = useMutation<Blob, unknown, number[]>({
      mutationFn: (rowNumbers) => importActions.exportRows(selectedFile as File, rowNumbers),
      onSuccess: (blob) => downloadBlob(blob, 'dong-can-sua.xlsx'),
   });
   const importReport: TImportReport | undefined = importMutation.data ?? previewMutation.data;
   const isImported: boolean = importMutation.data !== undefined;
   const rejectedRowNumbers: number[] = (importReport?.rows ?? [])
      .filter(isRejectedRow)
      .map((importRow) => importRow.rowNumber);
   const failedMutationError: unknown =
      templateMutation.error ?? previewMutation.error ?? importMutation.error ?? exportMutation.error;
   const isBusy: boolean = previewMutation.isPending || importMutation.isPending;
   const updatableRowCount: number = importReport?.updatableRows ?? 0;
   const createCount: number = importReport?.validRows ?? 0;
   const updateCount: number = shouldUpdateExisting ? updatableRowCount : 0;
   const savedRowCount: number = (importReport?.createdRows ?? 0) + (importReport?.updatedRows ?? 0);
   const updatedSummary: string = importReport?.updatedRows ? ` và cập nhật ${importReport.updatedRows}` : '';
   const updatableSummary: string = updatableRowCount > 0 ? ` có thể cập nhật ${updatableRowCount},` : '';

   function handleFilesSelected(files: File[]): void {
      const file: File = files[0];
      setSelectedFile(file);
      setShouldUpdateExisting(false);
      importMutation.reset();
      exportMutation.reset();
      previewMutation.reset();
      previewMutation.mutate(file);
   }

   return (
      <Modal title={title} size="wide" isFlush isDismissDisabled={isBusy} onClose={onClose}>
         <div className="relative min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
               <p className="text-sm text-ink-500">{description}</p>
               <Button
                  variant="secondary"
                  isLoading={templateMutation.isPending}
                  icon={<Download className="size-4" aria-hidden="true" />}
                  onClick={() => templateMutation.mutate()}
               >
                  Tải tệp mẫu
               </Button>
            </div>

            <FileDropZone
               title={selectedFile?.name ?? 'Kéo thả tệp Excel vào đây'}
               hint={`Định dạng .xlsx, tối đa 10 MB và ${maxRows} ${itemName}. Chưa có gì được tạo cho tới khi bạn xác nhận.`}
               accept=".xlsx"
               buttonLabel={selectedFile === null ? 'Chọn tệp từ máy' : 'Chọn tệp khác'}
               disabled={isBusy}
               onFilesSelected={handleFilesSelected}
            />

            {failedMutationError !== null && <Alert variant="error">{getErrorMessage(failedMutationError)}</Alert>}
            {previewMutation.isPending && <p className="text-sm text-ink-500">Đang kiểm tra tệp...</p>}
            {importMutation.data && (
               <Alert variant={savedRowCount > 0 ? 'success' : 'error'}>
                  Đã tạo {importMutation.data.createdRows}
                  {updatedSummary} trên {importMutation.data.totalRows} {itemName}.
               </Alert>
            )}

            {importReport && (
               <section className="space-y-3">
                  <div>
                     <h3 className="text-base font-bold text-ink-900">{isImported ? 'Kết quả nhập' : 'Xem trước'}</h3>
                     <p className="text-sm text-ink-500">
                        {isImported
                           ? `Đã tạo ${importReport.createdRows}${updatedSummary}, trùng ${importReport.duplicateRows}, lỗi ${importReport.errorRows}.`
                           : `Hợp lệ ${importReport.validRows},${updatableSummary} trùng ${importReport.duplicateRows}, lỗi ${importReport.errorRows}.`}
                     </p>
                  </div>
                  {renderRows(importReport)}
               </section>
            )}
         </div>

         {importReport && (
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-ink-100 px-5 py-3">
               {!isImported && updatableRowCount > 0 && (
                  <label className="mr-auto flex cursor-pointer items-center gap-2 text-sm font-semibold text-ink-800">
                     <input
                        type="checkbox"
                        checked={shouldUpdateExisting}
                        disabled={isBusy}
                        onChange={(changeEvent) => setShouldUpdateExisting(changeEvent.target.checked)}
                        className="size-4 accent-brand-600"
                     />
                     Cập nhật {updatableRowCount} {itemName} đã có theo tệp
                  </label>
               )}
               {rejectedRowNumbers.length > 0 && (
                  <Button
                     variant="secondary"
                     isLoading={exportMutation.isPending}
                     icon={<Download className="size-4" aria-hidden="true" />}
                     onClick={() => exportMutation.mutate(rejectedRowNumbers)}
                  >
                     Tải các dòng cần sửa
                  </Button>
               )}
               {isImported ? (
                  (importedAction ?? <Button onClick={onClose}>Xong</Button>)
               ) : (
                  <Button
                     disabled={createCount + updateCount === 0}
                     isLoading={importMutation.isPending}
                     icon={<FileSpreadsheet className="size-4" aria-hidden="true" />}
                     onClick={() =>
                        importMutation.mutate({ file: selectedFile as File, updateExisting: shouldUpdateExisting })
                     }
                  >
                     {describeImportAction(createCount, updateCount, itemName)}
                  </Button>
               )}
            </div>
         )}
      </Modal>
   );
}

export default ExcelImportModal;
