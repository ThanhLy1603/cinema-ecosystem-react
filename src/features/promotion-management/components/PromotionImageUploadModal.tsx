import { Upload, X } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { getUploadErrorMessage, uploadPendingMedia } from '@/api/media/mediaApi';
import { updatePromotionThumbnail } from '@/api/promotion/promotionApi';
import FileDropZone from '@/components/common/FileDropZone';
import Modal from '@/components/common/Modal';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import SelectField, { type SelectOption } from '@/components/ui/SelectField';
import { cn } from '@/lib/common/utils';
import type { AdminPromotion } from '@/types/promotion/promotion';
import { PROMOTION_IMAGE_ACCEPT, matchPromotionImage } from '../utils/imageMatching';

interface PromotionImageUploadModalProps {
   adminPromotions: AdminPromotion[];
   onUploaded: () => void;
   onClose: () => void;
}

type ImageRowStatus = 'WAITING' | 'UPLOADING' | 'DONE' | 'FAILED';

interface ImageRow {
   rowId: number;
   file: File;
   promotionId: string;
   imageRowStatus: ImageRowStatus;
   errorMessage: string | null;
}

const STATUS_LABELS: Record<ImageRowStatus, string> = {
   WAITING: 'Chờ tải',
   UPLOADING: 'Đang tải',
   DONE: 'Đã gắn',
   FAILED: 'Lỗi',
};

const STATUS_CLASSES: Record<ImageRowStatus, string> = {
   WAITING: 'bg-ink-100 text-ink-600',
   UPLOADING: 'bg-sky-50 text-sky-700',
   DONE: 'bg-brand-50 text-brand-700',
   FAILED: 'bg-danger-50 text-danger-700',
};

export function PromotionImageUploadModal({
   adminPromotions,
   onUploaded,
   onClose,
}: PromotionImageUploadModalProps): ReactElement {
   const [imageRows, setImageRows] = useState<ImageRow[]>([]);
   const [isUploading, setIsUploading] = useState<boolean>(false);
   const promotionIdByCode: ReadonlyMap<string, number> = new Map(
      adminPromotions.map((adminPromotion) => [adminPromotion.code.toUpperCase(), adminPromotion.id]),
   );
   const promotionOptions: SelectOption[] = adminPromotions.map((adminPromotion) => ({
      value: String(adminPromotion.id),
      label: `${adminPromotion.code} · ${adminPromotion.title}`,
   }));
   const waitingImageRows: ImageRow[] = imageRows.filter(
      (imageRow) => imageRow.promotionId !== '' && imageRow.imageRowStatus !== 'DONE',
   );
   const unmatchedCount: number = imageRows.filter((imageRow) => imageRow.promotionId === '').length;
   const hasSharedTarget: boolean =
      new Set(waitingImageRows.map((imageRow) => imageRow.promotionId)).size !== waitingImageRows.length;

   function addFiles(files: File[]): void {
      setImageRows((previousImageRows) => {
         const firstRowId: number = previousImageRows.reduce(
            (highestRowId, imageRow) => Math.max(highestRowId, imageRow.rowId + 1),
            0,
         );
         const addedImageRows: ImageRow[] = files.map((file, fileIndex) => ({
            rowId: firstRowId + fileIndex,
            file,
            promotionId: matchPromotionImage(file.name, promotionIdByCode),
            imageRowStatus: 'WAITING',
            errorMessage: null,
         }));
         return [...previousImageRows, ...addedImageRows];
      });
   }

   function updateImageRow(rowId: number, changes: Partial<ImageRow>): void {
      setImageRows((previousImageRows) =>
         previousImageRows.map((imageRow) => (imageRow.rowId === rowId ? { ...imageRow, ...changes } : imageRow)),
      );
   }

   function removeImageRow(rowId: number): void {
      setImageRows((previousImageRows) => previousImageRows.filter((imageRow) => imageRow.rowId !== rowId));
   }

   async function uploadImageRow(imageRow: ImageRow): Promise<boolean> {
      updateImageRow(imageRow.rowId, { imageRowStatus: 'UPLOADING', errorMessage: null });
      try {
         const thumbnailUrl: string = await uploadPendingMedia(
            { url: '', file: imageRow.file },
            'PROMOTION_THUMBNAIL',
            () => undefined,
         );
         await updatePromotionThumbnail(Number(imageRow.promotionId), thumbnailUrl);
         updateImageRow(imageRow.rowId, { imageRowStatus: 'DONE' });
         return true;
      } catch (error: unknown) {
         updateImageRow(imageRow.rowId, { imageRowStatus: 'FAILED', errorMessage: getUploadErrorMessage(error) });
         return false;
      }
   }

   async function uploadAll(): Promise<void> {
      setIsUploading(true);
      let uploadedCount: number = 0;
      for (const imageRow of waitingImageRows) {
         const isUploaded: boolean = await uploadImageRow(imageRow);
         uploadedCount += isUploaded ? 1 : 0;
      }
      setIsUploading(false);
      if (uploadedCount > 0) {
         onUploaded();
      }
   }

   function renderImageRow(imageRow: ImageRow): ReactElement {
      const targetAdminPromotion: AdminPromotion | undefined = adminPromotions.find(
         (adminPromotion) => String(adminPromotion.id) === imageRow.promotionId,
      );
      const isReplacing: boolean = imageRow.imageRowStatus !== 'DONE' && Boolean(targetAdminPromotion?.thumbnailUrl);
      return (
         <li key={imageRow.rowId} className="space-y-2 rounded-xl p-3 ring-1 ring-ink-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
               <p className="min-w-0 break-all text-sm font-semibold text-ink-900">{imageRow.file.name}</p>
               <div className="flex items-center gap-2">
                  <span
                     className={cn('rounded-full px-3 py-1 text-xs font-bold', STATUS_CLASSES[imageRow.imageRowStatus])}
                  >
                     {STATUS_LABELS[imageRow.imageRowStatus]}
                  </span>
                  <Button
                     variant="ghost"
                     size="sm"
                     aria-label={`Bỏ tệp ${imageRow.file.name}`}
                     disabled={isUploading}
                     icon={<X className="size-4" aria-hidden="true" />}
                     onClick={() => removeImageRow(imageRow.rowId)}
                  />
               </div>
            </div>
            <SelectField
               id={`promotion-image-target-${imageRow.rowId}`}
               label="Gắn vào mã"
               hideLabel
               value={imageRow.promotionId}
               onChange={(promotionId) => updateImageRow(imageRow.rowId, { promotionId, imageRowStatus: 'WAITING' })}
               options={promotionOptions}
               placeholder="Chưa khớp mã nào, chọn mã"
               disabled={isUploading}
            />
            {isReplacing && <p className="text-xs text-amber-700">Mã này đã có ảnh, ảnh mới sẽ thay thế.</p>}
            {imageRow.errorMessage && <p className="text-xs font-semibold text-danger-700">{imageRow.errorMessage}</p>}
         </li>
      );
   }

   return (
      <Modal title="Tải ảnh đại diện hàng loạt" onClose={onClose} size="lg" isFlush isDismissDisabled={isUploading}>
         <div className="relative min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
            <FileDropZone
               title="Kéo thả nhiều ảnh vào đây"
               hint="Đặt tên tệp trùng mã giảm giá, ví dụ THUBA10.png. Ảnh 16:9, tối đa 3 MB mỗi tệp."
               accept={PROMOTION_IMAGE_ACCEPT}
               buttonLabel="Chọn ảnh từ máy"
               multiple
               disabled={isUploading}
               onFilesSelected={addFiles}
            />
            {unmatchedCount > 0 && (
               <Alert variant="info">{unmatchedCount} tệp chưa khớp mã nào và sẽ không được tải lên.</Alert>
            )}
            {hasSharedTarget && (
               <Alert variant="error">Có nhiều tệp cùng gắn vào một mã. Hãy bỏ bớt hoặc chọn mã khác.</Alert>
            )}
            <ul className="space-y-3">{imageRows.map(renderImageRow)}</ul>
         </div>
         <footer className="flex flex-wrap items-center justify-end gap-3 border-t border-ink-100 px-5 py-4">
            <Button variant="secondary" onClick={onClose} disabled={isUploading}>
               Đóng
            </Button>
            <Button
               isLoading={isUploading}
               disabled={waitingImageRows.length === 0 || hasSharedTarget}
               icon={<Upload className="size-4" aria-hidden="true" />}
               onClick={() => void uploadAll()}
            >
               Tải lên {waitingImageRows.length} ảnh
            </Button>
         </footer>
      </Modal>
   );
}

export default PromotionImageUploadModal;
