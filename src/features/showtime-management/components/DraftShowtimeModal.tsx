import { Check, Trash2 } from 'lucide-react';
import { useState, type FormEvent, type ReactElement } from 'react';
import Modal from '@/components/common/Modal';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import SelectField, { type SelectOption } from '@/components/ui/SelectField';
import TextField from '@/components/ui/TextField';
import { validateRequiredSelection } from '@/lib/common/formValidation';
import { validateMoneyInput } from '@/lib/common/moneyInput';
import { isValidTimeOfDay } from '@/lib/common/vietnamTime';
import type { Hall } from '@/types/cinema/cinema';
import { formatMinutesAsTime, parseTimeAsMinutes } from '../utils/draftPlanning';
import type { ShowtimeDraftView } from '../utils/draftViews';
import { CLEANING_MINUTES } from '../utils/labels';

interface DraftShowtimeModalProps {
   showtimeDraftView: ShowtimeDraftView;
   halls: Hall[];
   basePrice: string;
   onSubmit: (hallId: number, startMinutes: number, basePrice: string) => void;
   onRemove: () => void;
   onClose: () => void;
}

interface DraftFormErrors {
   hallId?: string;
   startTime?: string;
   basePrice?: string;
}

export function DraftShowtimeModal({
   showtimeDraftView,
   halls,
   basePrice,
   onSubmit,
   onRemove,
   onClose,
}: DraftShowtimeModalProps): ReactElement {
   const { showtimeDraft, movieInfo } = showtimeDraftView;
   const [hallId, setHallId] = useState<string>(String(showtimeDraft.hallId));
   const [startTime, setStartTime] = useState<string>(formatMinutesAsTime(showtimeDraft.startMinutes));
   const [draftBasePrice, setDraftBasePrice] = useState<string>(basePrice);
   const [draftFormErrors, setDraftFormErrors] = useState<DraftFormErrors>({});
   const hallOptions: SelectOption[] = halls
      .filter((hall) => hall.status === 'ACTIVE')
      .map((hall) => ({ value: String(hall.id), label: `${hall.name} · ${hall.screenType}` }));
   const endMinutes: number | null = isValidTimeOfDay(startTime)
      ? parseTimeAsMinutes(startTime) + movieInfo.durationMinutes
      : null;

   function handleSubmit(formEvent: FormEvent<HTMLFormElement>): void {
      formEvent.preventDefault();
      const nextDraftFormErrors: DraftFormErrors = {
         hallId: validateRequiredSelection(hallId, 'Vui lòng chọn phòng chiếu'),
         startTime: isValidTimeOfDay(startTime) ? undefined : 'Vui lòng nhập giờ bắt đầu',
         basePrice: validateMoneyInput(draftBasePrice, 'Vui lòng nhập giá vé gốc', 'Giá vé gốc'),
      };
      setDraftFormErrors(nextDraftFormErrors);
      if (Object.values(nextDraftFormErrors).every((errorMessage) => errorMessage === undefined)) {
         onSubmit(Number(hallId), parseTimeAsMinutes(startTime), draftBasePrice);
      }
   }

   return (
      <Modal title="Sửa suất nháp" onClose={onClose} size="xl" isFlush>
         <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
            <div className="relative min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
               <p className="text-sm font-bold text-ink-900">{movieInfo.title}</p>
               {showtimeDraft.failureReason && <Alert variant="error">{showtimeDraft.failureReason}</Alert>}
               <SelectField
                  id="draft-showtime-hall"
                  label="Phòng chiếu"
                  value={hallId}
                  onChange={setHallId}
                  options={hallOptions}
                  error={draftFormErrors.hallId}
                  placeholder="Chọn phòng chiếu"
               />
               <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <TextField
                     id="draft-showtime-start-time"
                     label="Giờ bắt đầu"
                     type="time"
                     value={startTime}
                     onChange={setStartTime}
                     error={draftFormErrors.startTime}
                  />
                  <TextField
                     id="draft-showtime-base-price"
                     label="Giá vé gốc"
                     value={draftBasePrice}
                     onChange={setDraftBasePrice}
                     error={draftFormErrors.basePrice}
                     hint="Dùng cho mọi suất nháp của phim này"
                     placeholder="90000"
                  />
               </div>
               {endMinutes !== null && (
                  <p className="rounded-xl bg-ink-50 px-4 py-3 text-sm text-ink-700 ring-1 ring-ink-100">
                     Kết thúc lúc <strong>{formatMinutesAsTime(endMinutes)}</strong>, phòng sẵn sàng từ{' '}
                     <strong>{formatMinutesAsTime(endMinutes + CLEANING_MINUTES)}</strong>.
                  </p>
               )}
            </div>
            <footer className="flex flex-wrap items-center justify-end gap-3 border-t border-ink-100 px-5 py-4">
               <Button
                  variant="remove"
                  className="mr-auto"
                  icon={<Trash2 className="size-4" aria-hidden="true" />}
                  onClick={onRemove}
               >
                  Xóa suất nháp
               </Button>
               <Button variant="secondary" onClick={onClose}>
                  Đóng
               </Button>
               <Button type="submit" icon={<Check className="size-4" aria-hidden="true" />}>
                  Cập nhật
               </Button>
            </footer>
         </form>
      </Modal>
   );
}

export default DraftShowtimeModal;
