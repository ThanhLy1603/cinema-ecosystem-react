import { ArrowRight } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link } from 'react-router-dom';

interface ViewAllLinkProps {
   to: string;
   label: string;
}

export function ViewAllLink({ to, label }: ViewAllLinkProps): ReactElement {
   return (
      <div className="mt-8 flex justify-center">
         <Link
            to={to}
            className="group inline-flex items-center gap-1.5 rounded-full border border-brand-600 bg-white px-8 py-2 text-xs font-bold uppercase tracking-wide text-brand-700 shadow-sm transition-colors hover:bg-brand-600 hover:text-white"
         >
            {label}
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
         </Link>
      </div>
   );
}

export default ViewAllLink;
