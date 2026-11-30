import type { ReactElement } from 'react';
import Modal from '@/components/common/Modal';
import Button from '@/components/ui/Button';

interface DiscardDraftsModalProps {
   draftCount: number;
   onConfirm: () => void;
   onClose: () => void;
}

export function DiscardDraftsModal({ draftCount, onConfirm, onClose }: DiscardDraftsModalProps): ReactElement {
   return (
      <Modal title="Bỏ các suất nháp" onClose={onClose}>
         <div className="space-y-5">
            <p className="text-sm text-ink-700">
               Còn <strong>{draftCount} suất nháp</strong> chưa lưu. Nếu bỏ đi thì không khôi phục được.
            </p>
            <div className="flex flex-wrap justify-end gap-3">
               <Button variant="secondary" onClick={onClose}>
                  Giữ lại
               </Button>
               <Button variant="destructive" onClick={onConfirm}>
                  Bỏ nháp
               </Button>
            </div>
         </div>
      </Modal>
   );
}

export default DiscardDraftsModal;
