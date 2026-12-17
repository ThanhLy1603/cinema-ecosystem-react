import { MessagesSquare } from 'lucide-react';
import type { ReactElement } from 'react';
import { NavLink } from 'react-router-dom';
import PageBanner from '@/components/common/PageBanner';
import { cn } from '@/lib/common/utils';

function tabClassName({ isActive }: { isActive: boolean }): string {
   return cn(
      'border-b-2 px-1 pb-2 text-sm font-bold transition-colors',
      isActive ? 'border-brand-600 text-brand-700' : 'border-transparent text-ink-600 hover:text-brand-700',
   );
}

export default function CommunityHeader(): ReactElement {
   return (
      <PageBanner
         eyebrow="Góc người yêu phim"
         title="Cộng đồng điện ảnh"
         icon={MessagesSquare}
         description="Chia sẻ cảm nhận và khám phá góc nhìn của những người yêu phim."
      >
         <nav aria-label="Chuyên mục cộng đồng" className="flex gap-6">
            <NavLink to="/community" end className={tabClassName}>
               Đánh giá phim
            </NavLink>
            <NavLink to="/community/blog" className={tabClassName}>
               Blog điện ảnh
            </NavLink>
         </nav>
      </PageBanner>
   );
}
