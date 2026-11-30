import { useQuery, useQueryClient, type QueryClient, type UseQueryResult } from '@tanstack/react-query';
import { Images, Plus } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { exportPromotions, listAdminPromotions } from '@/api/promotion/promotionApi';
import ExportExcelButton from '@/components/common/ExportExcelButton';
import SheetImportButton from '@/components/common/SheetImportButton';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import SelectField from '@/components/ui/SelectField';
import TextField from '@/components/ui/TextField';
import { useCinemaOptions } from '@/lib/cinema/useCinemaOptions';
import { getErrorMessage } from '@/lib/common/apiError';
import { normalizeSearchText } from '@/lib/common/searchText';
import { useModalParams, type ModalParams } from '@/lib/common/useModalParams';
import { ADMIN_PROMOTIONS_KEY, PUBLIC_PROMOTIONS_KEY } from '@/lib/promotion/promotionQueryKeys';
import { useAuthStore } from '@/stores/useAuthStore';
import type { CinemaOption } from '@/types/cinema/cinema';
import type { AdminPromotion } from '@/types/promotion/promotion';
import PromotionFormModal from '../components/PromotionFormModal';
import PromotionImageUploadModal from '../components/PromotionImageUploadModal';
import PromotionTable from '../components/PromotionTable';
import { PROMOTION_IMPORT_CONFIG } from '../utils/importConfig';
import { PROMOTION_STATE_FILTER_OPTIONS } from '../utils/labels';

const MODAL_PARAM: string = 'modal';
const PROMOTION_ID_PARAM: string = 'promotionId';
const CREATE_MODAL: string = 'create';
const IMAGES_MODAL: string = 'images';

export function PromotionManagementPage(): ReactElement {
   const [stateFilter, setStateFilter] = useState<string>('');
   const [searchText, setSearchText] = useState<string>('');
   const [successMessage, setSuccessMessage] = useState<string | null>(null);
   const isAdmin: boolean = useAuthStore((authState) => authState.hasRole('ROLE_ADMIN'));
   const queryClient: QueryClient = useQueryClient();
   const modalParams: ModalParams = useModalParams();
   const promotionsQuery: UseQueryResult<AdminPromotion[]> = useQuery<AdminPromotion[]>({
      queryKey: ADMIN_PROMOTIONS_KEY,
      queryFn: listAdminPromotions,
   });
   const cinemaOptionsQuery: UseQueryResult<CinemaOption[]> = useCinemaOptions();
   const adminPromotions: AdminPromotion[] = promotionsQuery.data ?? [];
   const cinemaOptions: CinemaOption[] = cinemaOptionsQuery.data ?? [];
   const cinemaNameById: ReadonlyMap<number, string> = new Map(
      cinemaOptions.map((cinemaOption) => [cinemaOption.id, cinemaOption.name]),
   );
   const normalizedSearchText: string = normalizeSearchText(searchText);
   const visibleAdminPromotions: AdminPromotion[] = adminPromotions.filter(
      (adminPromotion) =>
         (stateFilter === '' || adminPromotion.state === stateFilter) &&
         normalizeSearchText(`${adminPromotion.code} ${adminPromotion.title}`).includes(normalizedSearchText),
   );
   const editingPromotionId: number | null = modalParams.getId(PROMOTION_ID_PARAM);
   const editingAdminPromotion: AdminPromotion | null =
      adminPromotions.find((adminPromotion) => adminPromotion.id === editingPromotionId) ?? null;
   const isCreating: boolean = modalParams.getText(MODAL_PARAM) === CREATE_MODAL;
   const isFormOpen: boolean =
      isAdmin && cinemaOptionsQuery.isSuccess && (isCreating || editingAdminPromotion !== null);

   function refreshPromotions(): void {
      void queryClient.invalidateQueries({ queryKey: ADMIN_PROMOTIONS_KEY });
      void queryClient.invalidateQueries({ queryKey: PUBLIC_PROMOTIONS_KEY });
   }

   function handleCreate(): void {
      setSuccessMessage(null);
      modalParams.openModal(MODAL_PARAM, CREATE_MODAL);
   }

   function handleEdit(adminPromotion: AdminPromotion): void {
      setSuccessMessage(null);
      modalParams.openModal(PROMOTION_ID_PARAM, adminPromotion.id);
   }

   function handleCloseForm(): void {
      modalParams.closeModal(MODAL_PARAM, PROMOTION_ID_PARAM);
   }

   function handleSaved(message: string): void {
      handleCloseForm();
      setSuccessMessage(message);
      refreshPromotions();
   }

   function handleStatusChanged(message: string): void {
      setSuccessMessage(message);
      refreshPromotions();
   }

   return (
      <div className="w-full max-w-7xl space-y-6">
         <header className="flex flex-wrap items-center justify-between gap-4">
            <div>
               <h1 className="text-2xl font-bold text-ink-900">Quản lý khuyến mãi</h1>
               <p className="mt-1 text-sm text-ink-500">
                  Tạo mã giảm giá và đặt điều kiện áp dụng. Khách nhập mã ở bước thanh toán online.
               </p>
            </div>
            <div className="flex flex-wrap gap-3">
               <ExportExcelButton
                  filePrefix="danh-sach-ma-khuyen-mai"
                  exportFile={() => exportPromotions(searchText.trim(), stateFilter)}
               />
               {isAdmin && (
                  <>
                     <SheetImportButton sheetImportConfig={PROMOTION_IMPORT_CONFIG} />
                     <Button
                        variant="secondary"
                        disabled={adminPromotions.length === 0}
                        icon={<Images className="size-4" aria-hidden="true" />}
                        onClick={() => modalParams.openModal(MODAL_PARAM, IMAGES_MODAL)}
                     >
                        Tải ảnh hàng loạt
                     </Button>
                     <Button onClick={handleCreate} icon={<Plus className="size-4" aria-hidden="true" />}>
                        Tạo mã
                     </Button>
                  </>
               )}
            </div>
         </header>

         {!isAdmin && <Alert variant="info">Bạn chỉ có quyền xem. Quản trị viên mới được tạo và sửa mã.</Alert>}
         {successMessage && <Alert variant="success">{successMessage}</Alert>}
         {promotionsQuery.isError && <Alert variant="error">{getErrorMessage(promotionsQuery.error)}</Alert>}
         {cinemaOptionsQuery.isError && <Alert variant="error">{getErrorMessage(cinemaOptionsQuery.error)}</Alert>}

         <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_16rem]">
            <TextField
               id="promotion-search"
               label="Tìm kiếm"
               value={searchText}
               onChange={setSearchText}
               placeholder="Mã hoặc tên chương trình"
               clearable
            />
            <SelectField
               id="promotion-state-filter"
               label="Trạng thái"
               value={stateFilter}
               onChange={setStateFilter}
               options={PROMOTION_STATE_FILTER_OPTIONS}
            />
         </div>

         {promotionsQuery.isPending && <p className="text-sm text-ink-500">Đang tải mã giảm giá...</p>}
         {promotionsQuery.data && visibleAdminPromotions.length === 0 && (
            <p className="rounded-3xl bg-white p-8 text-center text-sm text-ink-500 shadow-card ring-1 ring-ink-200/80">
               {adminPromotions.length === 0 ? 'Chưa có mã giảm giá nào.' : 'Không có mã nào khớp bộ lọc.'}
            </p>
         )}
         {visibleAdminPromotions.length > 0 && (
            <PromotionTable
               adminPromotions={visibleAdminPromotions}
               cinemaNameById={cinemaNameById}
               canManage={isAdmin}
               onEdit={handleEdit}
               onStatusChanged={handleStatusChanged}
            />
         )}

         {isAdmin && modalParams.getText(MODAL_PARAM) === IMAGES_MODAL && promotionsQuery.isSuccess && (
            <PromotionImageUploadModal
               adminPromotions={adminPromotions}
               onUploaded={refreshPromotions}
               onClose={handleCloseForm}
            />
         )}

         {isFormOpen && (
            <PromotionFormModal
               key={editingAdminPromotion?.id ?? CREATE_MODAL}
               adminPromotion={editingAdminPromotion}
               cinemaOptions={cinemaOptions}
               onSaved={handleSaved}
               onClose={handleCloseForm}
            />
         )}
      </div>
   );
}

export default PromotionManagementPage;
