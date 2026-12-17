import { Popcorn } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ReactElement } from 'react';
import SectionHeading from './SectionHeading';

interface SectionBannerProps {
   title: string;
   headingId?: string;
   icon?: LucideIcon;
}

export function SectionBanner({ title, headingId, icon = Popcorn }: SectionBannerProps): ReactElement {
   return <SectionHeading title={title} headingId={headingId} icon={icon} className="mb-8" />;
}

export default SectionBanner;
