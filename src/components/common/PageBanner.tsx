import type { LucideIcon } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

interface PageBannerProps {
   title: string;
   description?: string;
   eyebrow?: string;
   icon?: LucideIcon;
   children?: ReactNode;
}

export function PageBanner({ title, description, eyebrow, icon: Icon, children }: PageBannerProps): ReactElement {
   return (
      <section className="relative overflow-hidden border-b border-brand-100 bg-gradient-to-br from-brand-50 via-white to-brand-100/70">
         <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-28 size-96 rounded-full bg-brand-200/60 blur-3xl"
         />
         <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-40 left-1/4 size-80 rounded-full bg-brand-100/80 blur-3xl"
         />
         <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 hidden w-1/2 bg-[radial-gradient(rgb(15_154_53/0.14)_1px,transparent_1px)] [background-size:20px_20px] [mask-image:linear-gradient(to_left,black,transparent)] lg:block"
         />
         <div className="relative mx-auto flex w-full max-w-6xl items-center justify-between gap-8 px-4 py-10 sm:px-6 lg:px-12 lg:py-14">
            <div className="min-w-0 space-y-6">
               <div className="space-y-3">
                  {eyebrow && (
                     <p className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-xs font-bold uppercase tracking-widest text-brand-700 shadow-sm ring-1 ring-brand-200">
                        <span className="size-1.5 rounded-full bg-brand-500" aria-hidden="true" />
                        {eyebrow}
                     </p>
                  )}
                  <h1 className="text-3xl font-extrabold tracking-tight text-ink-900 sm:text-4xl lg:text-5xl">
                     {title}
                  </h1>
                  {description && <p className="max-w-2xl text-sm text-ink-600 sm:text-base">{description}</p>}
               </div>
               {children}
            </div>
            {Icon && (
               <div
                  aria-hidden="true"
                  className="relative hidden size-36 shrink-0 rotate-6 place-items-center rounded-[2rem] bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-glow md:grid"
               >
                  <div className="absolute inset-2 rounded-[1.6rem] border border-white/25" />
                  <Icon className="size-16" strokeWidth={1.5} />
               </div>
            )}
         </div>
      </section>
   );
}

export default PageBanner;
