import { useMutation, type UseMutationResult } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { useState, type FormEvent, type ReactElement } from 'react';
import { updateSeatTypeSurcharge } from '@/api/cinema/cinemaApi';
import Modal from '@/components/common/Modal';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import TextField from '@/components/ui/TextField';
import { getErrorMessage, getFieldErrors } from '@/lib/common/apiError';
import { parseMoneyInput, validateMoneyInput } from '@/lib/common/moneyInput';
import type { SeatType } from '@/types/cinema/cinema';

interface SeatTypeSurchargeModalProps {
   seatType: SeatType;
   onSaved: (message: string) => void;
   onClose: () => void;
}

export function SeatTypeSurchargeModal({ seatType, onSaved, onClose }: SeatTypeSurchargeModalProps): ReactElement {
   const [surchargeText, setSurchargeText] = useState<string>(String(Math.round(seatType.defaultSurcharge)));
   const [surchargeError, setSurchargeError] = useState<string | undefined>(undefined);
   const saveMutation: UseMutationResult<SeatType, unknown, number> = useMutation<SeatType, unknown, number>({
      mutationFn: (defaultSurcharge) => updateSeatTypeSurcharge(seatType.id, { defaultSurcharge }),
      onSuccess: (savedSeatType) => onSaved(`Đã cập nhật phụ thu ${savedSeatType.name}`),
      onError: (error) => setSurchargeError(getFieldErrors(error).defaultSurcharge),
   });

   function changeSurchargeText(nextSurchargeText: string): void {
      setSurchargeText(nextSurchargeText);
      setSurchargeError(undefined);
   }

   function handleSubmit(formEvent: FormEvent<HTMLFormElement>): void {
      formEvent.preventDefault();
      const validationMessage: string | undefined = validateMoneyInput(
         surchargeText,
         'Vui lòng nhập mức phụ thu',
         'Mức phụ thu',
      );
      setSurchargeError(validationMessage);
      const defaultSurcharge: number | null = parseMoneyInput(surchargeText);
      if (validationMessage === undefined && defaultSurcharge !== null) {
         saveMutation.mutate(defaultSurcharge);
      }
   }

   return (
      <Modal title="Sửa phụ thu loại ghế" onClose={onClose} isDismissDisabled={saveMutation.isPending}>
         <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {saveMutation.isError && surchargeError === undefined && (
               <Alert variant="error">{getErrorMessage(saveMutation.error)}</Alert>
            )}
            <p className="text-sm text-ink-700">
               Loại ghế: <strong className="text-ink-900">{seatType.name}</strong>
            </p>
            <TextField
               id="seat-type-surcharge"
               label="Phụ thu mỗi vé"
               value={surchargeText}
               onChange={changeSurchargeText}
               error={surchargeError}
               hint="Đơn vị đồng. Nhập 0 nếu không phụ thu."
               placeholder="15000"
               autoFocus
            />
            <p className="rounded-xl bg-ink-50 px-4 py-3 text-sm text-ink-700 ring-1 ring-ink-100">
               Áp dụng cho mọi cụm rạp kể từ lúc lưu. Vé đã bán và ghế đang được giữ vẫn giữ giá cũ.
            </p>
            <div className="flex flex-wrap justify-end gap-3">
               <Button variant="secondary" onClick={onClose} disabled={saveMutation.isPending}>
                  Hủy
               </Button>
               <Button
                  type="submit"
                  isLoading={saveMutation.isPending}
                  icon={<Save className="size-4" aria-hidden="true" />}
               >
                  Lưu thay đổi
               </Button>
            </div>
         </form>
      </Modal>
   );
}

export default SeatTypeSurchargeModal;
