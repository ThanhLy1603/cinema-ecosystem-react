import { Check, Copy, Gift } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import FnbBadge from '@/components/common/FnbBadge';
import Button from '@/components/ui/Button';
import { describePromotion } from '@/lib/promotion/promotionFormat';
import type { PublicPromotion } from '@/types/promotion/promotion';

const COPIED_FEEDBACK_MILLISECONDS: number = 2000;

interface PromotionCardProps {
   publicPromotion: PublicPromotion;
}

export function PromotionCard({ publicPromotion }: PromotionCardProps): ReactElement {
   const [isCopied, setIsCopied] = useState<boolean>(false);
   const [discountSentence, ...detailSentences] = describePromotion(publicPromotion);

   function handleCopyCode(): void {
      if (publicPromotion.code === null) {
         return;
      }
      void navigator.clipboard?.writeText(publicPromotion.code);
      setIsCopied(true);
      window.setTimeout(() => setIsCopied(false), COPIED_FEEDBACK_MILLISECONDS);
   }

   return (
      <article className="group flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-md ring-1 ring-ink-100 transition-all hover:-translate-y-0.5 hover:shadow-lg">
         <div className="relative aspect-[4/3] w-full overflow-hidden bg-ink-100">
            {publicPromotion.thumbnailUrl ? (
               <img
                  src={publicPromotion.thumbnailUrl}
                  alt={`Ảnh chương trình ${publicPromotion.title}`}
                  loading="lazy"
                  className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
               />
            ) : (
               <div className="grid size-full place-items-center text-ink-300">
                  <Gift className="size-12" aria-hidden="true" />
               </div>
            )}
            <FnbBadge kind="PROMO" className="absolute left-3 top-3" />
         </div>
         <div className="flex flex-1 flex-col gap-3 p-4">
            <div className="space-y-1">
               <h3 className="text-base font-extrabold uppercase text-ink-900">{publicPromotion.title}</h3>
               <p className="text-sm font-bold text-brand-700">{discountSentence}</p>
            </div>
            <ul className="space-y-0.5 text-sm text-ink-700">
               {detailSentences.map((detailSentence) => (
                  <li key={detailSentence}>{detailSentence}</li>
               ))}
            </ul>
            {publicPromotion.applicationMode === 'AUTOMATIC' && (
               <p className="mt-auto pt-2 text-sm font-semibold text-brand-700">
                  Tự áp dụng khi đặt vé online và đủ điều kiện
               </p>
            )}
            {publicPromotion.code && (
               <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="min-w-0 space-y-1">
                     <p className="text-xs text-ink-500">Nhập mã khi thanh toán</p>
                     <p className="inline-block max-w-full break-all rounded bg-brand-100 px-2 py-0.5 text-xs font-bold text-brand-700">
                        {publicPromotion.code}
                     </p>
                  </div>
                  <Button
                     size="sm"
                     onClick={handleCopyCode}
                     aria-label={`Sao chép mã ${publicPromotion.code}`}
                     icon={
                        isCopied ? (
                           <Check className="size-3.5" aria-hidden="true" />
                        ) : (
                           <Copy className="size-3.5" aria-hidden="true" />
                        )
                     }
                     className="ml-auto shrink-0 rounded-full px-4 text-xs font-bold uppercase"
                  >
                     {isCopied ? 'Đã chép' : 'Sao chép'}
                  </Button>
               </div>
            )}
         </div>
      </article>
   );
}

export default PromotionCard;
