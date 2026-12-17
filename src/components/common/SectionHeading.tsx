import type { LucideIcon } from 'lucide-react';
import type { ReactElement } from 'react';
import { cn } from '@/lib/common/utils';
import Reveal from './Reveal';

interface SectionHeadingProps {
   title: string;
   headingId?: string;
   isCentered?: boolean;
   icon?: LucideIcon;
   className?: string;
}

export function SectionHeading({
   title,
   headingId,
   isCentered = true,
   icon: Icon,
   className,
}: SectionHeadingProps): ReactElement {
   return (
      <Reveal className={cn('flex flex-col gap-3', isCentered ? 'items-center text-center' : 'items-start', className)}>
         {Icon && (
            <span
               aria-hidden="true"
               className="grid size-11 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-glow"
            >
               <Icon className="size-5" />
            </span>
         )}
         <h2 id={headingId} className="text-2xl font-extrabold uppercase tracking-wide text-ink-900 sm:text-3xl">
            {title}
         </h2>
         <span aria-hidden="true" className="flex items-center gap-1.5">
            <span className="h-1 w-10 rounded-full bg-brand-600" />
            <span className="h-1 w-3 rounded-full bg-brand-400" />
            <span className="h-1 w-1.5 rounded-full bg-brand-200" />
         </span>
      </Reveal>
   );
}

export default SectionHeading;
