import type { ReactElement } from 'react';
import { cn } from '@/lib/common/utils';

export interface CheckboxOption<TValue extends string | number> {
   value: TValue;
   label: string;
}

interface CheckboxGroupProps<TValue extends string | number> {
   legend: string;
   hint: string;
   options: CheckboxOption<TValue>[];
   selectedValues: TValue[];
   onChange: (selectedValues: TValue[]) => void;
}

export function CheckboxGroup<TValue extends string | number>({
   legend,
   hint,
   options,
   selectedValues,
   onChange,
}: CheckboxGroupProps<TValue>): ReactElement {
   function toggleValue(toggledValue: TValue): void {
      onChange(
         selectedValues.includes(toggledValue)
            ? selectedValues.filter((selectedValue) => selectedValue !== toggledValue)
            : [...selectedValues, toggledValue],
      );
   }

   return (
      <fieldset className="space-y-2">
         <legend className="text-sm font-semibold text-ink-800">{legend}</legend>
         <div className="flex flex-wrap gap-2">
            {options.map((checkboxOption) => (
               <label
                  key={checkboxOption.value}
                  className={cn(
                     'flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition-colors',
                     selectedValues.includes(checkboxOption.value)
                        ? 'border-brand-400 bg-brand-50 text-brand-800'
                        : 'border-ink-200 bg-white text-ink-700 hover:border-brand-300',
                  )}
               >
                  <input
                     type="checkbox"
                     checked={selectedValues.includes(checkboxOption.value)}
                     onChange={() => toggleValue(checkboxOption.value)}
                     className="size-4 accent-brand-600"
                  />
                  {checkboxOption.label}
               </label>
            ))}
         </div>
         <p className="text-xs text-ink-500">{hint}</p>
      </fieldset>
   );
}

export default CheckboxGroup;
