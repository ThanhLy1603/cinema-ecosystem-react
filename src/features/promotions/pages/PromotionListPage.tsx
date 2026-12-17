import { TicketPercent } from 'lucide-react';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { getPublicPromotions } from '@/api/promotion/promotionApi';
import PageBanner from '@/components/common/PageBanner';
import PromotionCard from '@/components/common/PromotionCard';
import Reveal from '@/components/common/Reveal';
import Alert from '@/components/ui/Alert';
import { getErrorMessage } from '@/lib/common/apiError';
import { PUBLIC_PROMOTIONS_KEY } from '@/lib/promotion/promotionQueryKeys';
import type { PublicPromotion } from '@/types/promotion/promotion';

export function PromotionListPage(): ReactElement {
   const promotionsQuery: UseQueryResult<PublicPromotion[]> = useQuery<PublicPromotion[]>({
      queryKey: PUBLIC_PROMOTIONS_KEY,
      queryFn: getPublicPromotions,
   });
   const publicPromotions: PublicPromotion[] = promotionsQuery.data ?? [];

   return (
      <>
         <PageBanner
            eyebrow="Săn ưu đãi"
            title="Ưu đãi và khuyến mãi"
            icon={TicketPercent}
            description="Xem mức giảm, điều kiện và cụm rạp áp dụng trước khi đặt vé."
         />
         <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-12">
            {promotionsQuery.isPending && <p className="text-sm text-ink-500">Đang tải chương trình ưu đãi...</p>}
            {promotionsQuery.isError && <Alert variant="error">{getErrorMessage(promotionsQuery.error)}</Alert>}
            {promotionsQuery.isSuccess && publicPromotions.length === 0 && (
               <p className="rounded-2xl bg-white p-10 text-center text-sm text-ink-500 shadow-md">
                  Hiện chưa có chương trình khuyến mại nào đang diễn ra. Vui lòng quay lại sau.
               </p>
            )}
            {publicPromotions.length > 0 && (
               <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {publicPromotions.map((publicPromotion, promotionIndex) => (
                     <Reveal key={publicPromotion.id} delayMs={(promotionIndex % 3) * 90} className="h-full">
                        <PromotionCard publicPromotion={publicPromotion} />
                     </Reveal>
                  ))}
               </div>
            )}
         </div>
      </>
   );
}

export default PromotionListPage;
