import { CircleCheck } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import type { Facility } from '@/types/cinema/cinema';

interface FacilityChipsProps {
   facilities: Facility[];
}

interface FacilityChipProps {
   facility: Facility;
}

function FacilityChip({ facility }: FacilityChipProps): ReactElement {
   const [hasIconError, setHasIconError] = useState<boolean>(false);
   const canShowIcon: boolean = facility.iconUrl !== null && facility.iconUrl !== '' && !hasIconError;

   return (
      <li className="inline-flex items-center gap-1.5 rounded-full bg-accent-50 px-3 py-1 text-xs font-semibold text-ink-800 ring-1 ring-accent-200">
         {canShowIcon ? (
            <img
               src={facility.iconUrl ?? undefined}
               alt=""
               className="size-4 object-contain"
               onError={() => setHasIconError(true)}
            />
         ) : (
            <CircleCheck className="size-3.5 text-brand-600" aria-hidden="true" />
         )}
         {facility.name}
      </li>
   );
}

export function FacilityChips({ facilities }: FacilityChipsProps): ReactElement | null {
   if (facilities.length === 0) {
      return null;
   }
   return (
      <ul className="flex flex-wrap gap-2">
         {facilities.map((facility) => (
            <FacilityChip key={facility.id} facility={facility} />
         ))}
      </ul>
   );
}

export default FacilityChips;
