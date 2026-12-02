import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { Ticket } from 'lucide-react';
import type { ReactElement } from 'react';
import { getPublicPromotions } from '@/api/promotion/promotionApi';
import PromotionCard from '@/components/common/PromotionCard';
import Reveal from '@/components/common/Reveal';
import SectionBanner from '@/components/common/SectionBanner';
import Alert from '@/components/ui/Alert';
import { getErrorMessage } from '@/lib/common/apiError';
import { PUBLIC_PROMOTIONS_KEY } from '@/lib/promotion/promotionQueryKeys';
import type { PublicPromotion } from '@/types/promotion/promotion';
import ViewAllLink from './ViewAllLink';

const SKELETON_KEYS: string[] = ['skeleton-1', 'skeleton-2', 'skeleton-3'];
const MAX_HOME_PROMOTIONS: number = 3;

export function HomePromotions(): ReactElement {
   const promotionsQuery: UseQueryResult<PublicPromotion[]> = useQuery<PublicPromotion[]>({
      queryKey: PUBLIC_PROMOTIONS_KEY,
      queryFn: getPublicPromotions,
   });
   const publicPromotions: PublicPromotion[] = promotionsQuery.data ?? [];
   const visiblePublicPromotions: PublicPromotion[] = publicPromotions.slice(0, MAX_HOME_PROMOTIONS);

   return (
      <section
         id="promotion-section"
         aria-labelledby="home-promotions-heading"
         className="px-4 py-10 sm:px-6 sm:py-12 lg:px-12"
      >
         <div className="mx-auto max-w-6xl">
            <SectionBanner title="Ưu đãi đặc biệt" headingId="home-promotions-heading" icon={Ticket} />
            {promotionsQuery.isError && <Alert variant="error">{getErrorMessage(promotionsQuery.error)}</Alert>}
            {promotionsQuery.isPending && (
               <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
                  {SKELETON_KEYS.map((skeletonKey) => (
                     <div key={skeletonKey} className="aspect-[4/3] animate-pulse rounded-2xl bg-brand-100" />
                  ))}
               </div>
            )}
            {promotionsQuery.isSuccess && publicPromotions.length === 0 && (
               <p className="rounded-2xl bg-white py-12 text-center text-sm text-ink-500 shadow-md ring-1 ring-ink-100">
                  Hiện chưa có chương trình khuyến mại nào đang diễn ra. Vui lòng quay lại sau.
               </p>
            )}
            {visiblePublicPromotions.length > 0 && (
               <>
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                     {visiblePublicPromotions.map((publicPromotion, promotionIndex) => (
                        <Reveal key={publicPromotion.id} delayMs={promotionIndex * 90} className="h-full">
                           <PromotionCard publicPromotion={publicPromotion} />
                        </Reveal>
                     ))}
                  </div>
                  <ViewAllLink to="/promotions" label="Xem tất cả ưu đãi" />
               </>
            )}
         </div>
      </section>
   );
}

export default HomePromotions;
