import { useMutation, type UseMutationResult } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { useState, type FormEvent, type ReactElement } from 'react';
import { createPromotion, updatePromotion } from '@/api/promotion/promotionApi';
import MediaUploadField from '@/components/common/MediaUploadField';
import Modal from '@/components/common/Modal';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import SelectField from '@/components/ui/SelectField';
import TextField from '@/components/ui/TextField';
import { getErrorCode, getErrorMessage, getFieldErrors } from '@/lib/common/apiError';
import { validateOptionalHttpsUrl } from '@/lib/common/formValidation';
import { createMediaFieldState, getMediaUrlToValidate } from '@/lib/media/mediaField';
import { useDeferredUpload, type DeferredUpload } from '@/lib/media/useDeferredUpload';
import { MEMBERSHIP_TIER_LABELS, PROMOTION_DAY_LABELS } from '@/lib/promotion/promotionFormat';
import type { MembershipTier } from '@/types/auth/auth';
import type { CinemaOption } from '@/types/cinema/cinema';
import type { MediaFieldState } from '@/types/media/media';
import type { AdminPromotion, PromotionDay, PromotionRequest } from '@/types/promotion/promotion';
import {
   DISCOUNT_TYPE_OPTIONS,
   PROMOTION_APPLICATION_MODE_OPTIONS,
   PROMOTION_SCOPE_OPTIONS,
   PROMOTION_VISIBILITY_OPTIONS,
} from '../utils/labels';
import {
   buildPromotionFormValues,
   buildPromotionRequest,
   validatePromotionForm,
   type PromotionFormErrors,
   type PromotionFormValues,
} from '../utils/validation';
import CheckboxGroup, { type CheckboxOption } from './CheckboxGroup';

interface PromotionFormModalProps {
   adminPromotion: AdminPromotion | null;
   cinemaOptions: CinemaOption[];
   onSaved: (message: string) => void;
   onClose: () => void;
}

const DAY_OPTIONS: CheckboxOption<PromotionDay>[] = (Object.keys(PROMOTION_DAY_LABELS) as PromotionDay[]).map(
   (promotionDay) => ({ value: promotionDay, label: PROMOTION_DAY_LABELS[promotionDay] }),
);
const TIER_OPTIONS: CheckboxOption<MembershipTier>[] = (Object.keys(MEMBERSHIP_TIER_LABELS) as MembershipTier[]).map(
   (membershipTier) => ({ value: membershipTier, label: MEMBERSHIP_TIER_LABELS[membershipTier] }),
);
const CODE_EXISTS_ERROR_CODE: string = 'PROMOTION_CODE_EXISTS';
const THUMBNAIL_URL_MAX_LENGTH: number = 500;

export function PromotionFormModal({
   adminPromotion,
   cinemaOptions,
   onSaved,
   onClose,
}: PromotionFormModalProps): ReactElement {
   const [promotionFormValues, setPromotionFormValues] = useState<PromotionFormValues>(() =>
      buildPromotionFormValues(adminPromotion),
   );
   const [promotionFormErrors, setPromotionFormErrors] = useState<PromotionFormErrors>({});
   const [thumbnailMedia, setThumbnailMedia] = useState<MediaFieldState>(
      createMediaFieldState(adminPromotion?.thumbnailUrl),
   );
   const [thumbnailError, setThumbnailError] = useState<string | undefined>(undefined);
   const deferredUpload: DeferredUpload = useDeferredUpload();
   const isPercent: boolean = promotionFormValues.discountType === 'PERCENT';
   const isCodeLocked: boolean = adminPromotion !== null && adminPromotion.usedCount > 0;
   const cinemaCheckboxOptions: CheckboxOption<number>[] = cinemaOptions.map((cinemaOption) => ({
      value: cinemaOption.id,
      label: cinemaOption.name,
   }));
   const hasFieldError: boolean = Object.values(promotionFormErrors).some((errorMessage) => errorMessage !== undefined);

   const saveMutation: UseMutationResult<AdminPromotion, unknown, PromotionRequest> = useMutation<
      AdminPromotion,
      unknown,
      PromotionRequest
   >({
      mutationFn: (promotionRequest) =>
         adminPromotion ? updatePromotion(adminPromotion.id, promotionRequest) : createPromotion(promotionRequest),
      onSuccess: (savedAdminPromotion) =>
         onSaved(`${adminPromotion ? 'Đã cập nhật' : 'Đã tạo'} mã ${savedAdminPromotion.code}`),
      onError: handleSaveError,
   });

   const isBusy: boolean = saveMutation.isPending || deferredUpload.isUploading;

   function handleSaveError(error: unknown): void {
      if (getErrorCode(error) === CODE_EXISTS_ERROR_CODE) {
         setPromotionFormErrors({ code: getErrorMessage(error) });
         return;
      }
      const fieldErrors: Record<string, string> = getFieldErrors(error);
      setThumbnailError(fieldErrors.thumbnailUrl);
      setPromotionFormErrors({
         ...fieldErrors,
         fromDate: fieldErrors.startDate,
         toDate: fieldErrors.endDate,
      } as PromotionFormErrors);
   }

   function updateField<TFieldName extends keyof PromotionFormValues>(
      fieldName: TFieldName,
      fieldValue: PromotionFormValues[TFieldName],
   ): void {
      setPromotionFormValues({ ...promotionFormValues, [fieldName]: fieldValue });
      setPromotionFormErrors({ ...promotionFormErrors, [fieldName]: undefined });
   }

   function changeThumbnail(nextThumbnailMedia: MediaFieldState): void {
      setThumbnailMedia(nextThumbnailMedia);
      setThumbnailError(undefined);
   }

   async function handleSubmit(formEvent: FormEvent<HTMLFormElement>): Promise<void> {
      formEvent.preventDefault();
      const nextPromotionFormErrors: PromotionFormErrors = validatePromotionForm(
         promotionFormValues,
         adminPromotion === null,
      );
      setPromotionFormErrors(nextPromotionFormErrors);
      const nextThumbnailError: string | undefined = validateOptionalHttpsUrl(
         getMediaUrlToValidate(thumbnailMedia),
         THUMBNAIL_URL_MAX_LENGTH,
      );
      setThumbnailError(nextThumbnailError);
      const hasFormError: boolean = Object.values(nextPromotionFormErrors).some(
         (errorMessage) => errorMessage !== undefined,
      );
      if (hasFormError || nextThumbnailError !== undefined) {
         return;
      }
      const resolvedUrls: string[] | null = await deferredUpload.uploadPendingFiles([
         {
            label: 'ảnh đại diện',
            mediaFieldState: thumbnailMedia,
            mediaPurpose: 'PROMOTION_THUMBNAIL',
            onUploaded: (uploadedUrl) => setThumbnailMedia(createMediaFieldState(uploadedUrl)),
         },
      ]);
      if (resolvedUrls !== null) {
         saveMutation.mutate(buildPromotionRequest(promotionFormValues, adminPromotion, resolvedUrls[0]));
      }
   }

   return (
      <Modal
         title={adminPromotion ? 'Sửa mã giảm giá' : 'Tạo mã giảm giá'}
         onClose={onClose}
         size="lg"
         isFlush
         isDismissDisabled={isBusy}
      >
         <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
            <div className="relative min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
               {saveMutation.isError && !hasFieldError && (
                  <Alert variant="error">{getErrorMessage(saveMutation.error)}</Alert>
               )}
               {adminPromotion?.hasUnsupportedCondition && (
                  <Alert variant="info">
                     Mã này có điều kiện cũ mà hệ thống không đọc được. Lưu lại sẽ bỏ điều kiện đó.
                  </Alert>
               )}
               <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                     <SelectField
                        id="promotion-application-mode"
                        label="Cách áp dụng"
                        value={promotionFormValues.applicationMode}
                        onChange={(applicationMode) => updateField('applicationMode', applicationMode)}
                        options={PROMOTION_APPLICATION_MODE_OPTIONS}
                        error={promotionFormErrors.applicationMode}
                        searchable={false}
                     />
                     {promotionFormValues.applicationMode === 'AUTOMATIC' && (
                        <p className="text-xs text-ink-500">
                           Ưu đãi được xét tự động khi đơn đặt vé online đủ điều kiện.
                        </p>
                     )}
                  </div>
                  <div className="space-y-1.5">
                     <SelectField
                        id="promotion-visibility"
                        label="Hiển thị"
                        value={promotionFormValues.visibility}
                        onChange={(visibility) => updateField('visibility', visibility)}
                        options={PROMOTION_VISIBILITY_OPTIONS}
                        error={promotionFormErrors.visibility}
                        searchable={false}
                     />
                     {promotionFormValues.visibility === 'PRIVATE' && (
                        <p className="text-xs text-ink-500">
                           Ẩn khỏi trang ưu đãi và trang chủ. Cách áp dụng vẫn theo lựa chọn bên cạnh.
                        </p>
                     )}
                  </div>
               </div>
               <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <TextField
                     id="promotion-code"
                     label="Mã giảm giá"
                     value={promotionFormValues.code}
                     onChange={(code) => updateField('code', code.toUpperCase())}
                     error={promotionFormErrors.code}
                     hint={
                        isCodeLocked
                           ? 'Mã đã có lượt dùng nên không đổi được'
                           : promotionFormValues.applicationMode === 'AUTOMATIC'
                             ? 'Mã dùng để quản lý chương trình'
                             : 'Khách nhập mã này khi thanh toán'
                     }
                     placeholder="THUBA10"
                     maxLength={50}
                     disabled={isCodeLocked}
                  />
                  <SelectField
                     id="promotion-scope"
                     label="Trừ vào"
                     value={promotionFormValues.applyScope}
                     onChange={(applyScope) => updateField('applyScope', applyScope)}
                     options={PROMOTION_SCOPE_OPTIONS}
                     error={promotionFormErrors.applyScope}
                     placeholder="Chọn phần được giảm"
                  />
               </div>
               <TextField
                  id="promotion-title"
                  expandable
                  label="Tên chương trình"
                  value={promotionFormValues.title}
                  onChange={(title) => updateField('title', title)}
                  error={promotionFormErrors.title}
                  placeholder="Thứ Ba vui vẻ"
                  maxLength={255}
               />
               {deferredUpload.uploadError && <Alert variant="error">{deferredUpload.uploadError}</Alert>}
               <MediaUploadField
                  id="promotion-thumbnail"
                  label="Ảnh đại diện"
                  value={thumbnailMedia}
                  onChange={changeThumbnail}
                  disabled={isBusy}
                  mediaPurpose="PROMOTION_THUMBNAIL"
                  accept="image/jpeg,image/png,image/webp"
                  placeholder="https://... hoặc tải ảnh tỉ lệ 16:9"
                  optional
                  error={thumbnailError}
               />
               <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <SelectField
                     id="promotion-discount-type"
                     label="Loại giảm giá"
                     value={promotionFormValues.discountType}
                     onChange={(discountType) => updateField('discountType', discountType)}
                     options={DISCOUNT_TYPE_OPTIONS}
                     error={promotionFormErrors.discountType}
                     placeholder="Chọn loại"
                  />
                  <TextField
                     id="promotion-discount-value"
                     label={isPercent ? 'Phần trăm giảm' : 'Số tiền giảm'}
                     value={promotionFormValues.discountValue}
                     onChange={(discountValue) => updateField('discountValue', discountValue)}
                     error={promotionFormErrors.discountValue}
                     placeholder={isPercent ? '10' : '30000'}
                  />
                  <TextField
                     id="promotion-max-discount"
                     label="Giảm tối đa"
                     value={isPercent ? promotionFormValues.maxDiscountAmount : ''}
                     onChange={(maxDiscountAmount) => updateField('maxDiscountAmount', maxDiscountAmount)}
                     error={promotionFormErrors.maxDiscountAmount}
                     placeholder={isPercent ? '50000' : 'Không dùng'}
                     disabled={!isPercent}
                     optional
                  />
               </div>
               <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <TextField
                     id="promotion-from-date"
                     label="Áp dụng từ ngày"
                     type="date"
                     value={promotionFormValues.fromDate}
                     onChange={(fromDate) => updateField('fromDate', fromDate)}
                     error={promotionFormErrors.fromDate}
                  />
                  <TextField
                     id="promotion-to-date"
                     label="Đến hết ngày"
                     type="date"
                     value={promotionFormValues.toDate}
                     onChange={(toDate) => updateField('toDate', toDate)}
                     error={promotionFormErrors.toDate}
                  />
                  <TextField
                     id="promotion-usage-limit"
                     label="Tổng lượt dùng"
                     value={promotionFormValues.usageLimit}
                     onChange={(usageLimit) => updateField('usageLimit', usageLimit)}
                     error={promotionFormErrors.usageLimit}
                     hint="Để trống nếu không giới hạn"
                     optional
                  />
                  <TextField
                     id="promotion-max-uses-per-user"
                     label="Lượt mỗi khách"
                     value={promotionFormValues.maxUsesPerUser}
                     onChange={(maxUsesPerUser) => updateField('maxUsesPerUser', maxUsesPerUser)}
                     error={promotionFormErrors.maxUsesPerUser}
                     hint="Để trống nếu không giới hạn"
                     optional
                  />
               </div>

               <div className="space-y-5 border-t border-ink-100 pt-5">
                  <h3 className="text-base font-bold text-ink-900">Điều kiện áp dụng</h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                     <TextField
                        id="promotion-min-order"
                        label="Đơn tối thiểu"
                        value={promotionFormValues.minOrderAmount}
                        onChange={(minOrderAmount) => updateField('minOrderAmount', minOrderAmount)}
                        error={promotionFormErrors.minOrderAmount}
                        hint="Tính trên cả vé và bắp nước"
                        placeholder="100000"
                        optional
                     />
                     <TextField
                        id="promotion-min-tickets"
                        label="Số vé tối thiểu"
                        value={promotionFormValues.minTickets}
                        onChange={(minTickets) => updateField('minTickets', minTickets)}
                        error={promotionFormErrors.minTickets}
                        placeholder="2"
                        optional
                     />
                  </div>
                  <CheckboxGroup
                     legend="Ngày chiếu trong tuần"
                     hint="Không chọn nghĩa là mọi ngày. Tính theo ngày của suất chiếu."
                     options={DAY_OPTIONS}
                     selectedValues={promotionFormValues.applicableDays}
                     onChange={(applicableDays) => updateField('applicableDays', applicableDays)}
                  />
                  <CheckboxGroup
                     legend="Hạng thành viên"
                     hint="Không chọn nghĩa là mọi khách."
                     options={TIER_OPTIONS}
                     selectedValues={promotionFormValues.targetTiers}
                     onChange={(targetTiers) => updateField('targetTiers', targetTiers)}
                  />
                  <CheckboxGroup
                     legend="Cụm rạp"
                     hint="Không chọn nghĩa là mọi cụm rạp."
                     options={cinemaCheckboxOptions}
                     selectedValues={promotionFormValues.allowedCinemaIds}
                     onChange={(allowedCinemaIds) => updateField('allowedCinemaIds', allowedCinemaIds)}
                  />
               </div>
            </div>

            <footer className="flex flex-wrap items-center justify-end gap-3 border-t border-ink-100 px-5 py-4">
               {deferredUpload.uploadMessage && (
                  <p className="mr-auto text-sm text-ink-500" aria-live="polite">
                     {deferredUpload.uploadMessage}
                  </p>
               )}
               <Button variant="secondary" onClick={onClose} disabled={isBusy}>
                  Hủy
               </Button>
               <Button type="submit" isLoading={isBusy} icon={<Save className="size-4" aria-hidden="true" />}>
                  {adminPromotion ? 'Lưu thay đổi' : 'Tạo mã'}
               </Button>
            </footer>
         </form>
      </Modal>
   );
}

export default PromotionFormModal;
