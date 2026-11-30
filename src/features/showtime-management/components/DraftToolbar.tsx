import type { PointerEvent, ReactElement } from 'react';
import SelectField, { type SelectOption } from '@/components/ui/SelectField';
import TextField from '@/components/ui/TextField';
import { validateMoneyInput } from '@/lib/common/moneyInput';
import { cn } from '@/lib/common/utils';
import type { MovieInfo } from '@/types/showtime/showtime';
import { buildMovieLabel } from '../utils/labels';
import { getMovieSwatchClasses } from '../utils/timeline';

interface DraftToolbarProps {
   movieInfos: MovieInfo[];
   recentMovieInfos: MovieInfo[];
   activeMovieId: number | null;
   activeBasePrice: string;
   draftCountByMovieId: ReadonlyMap<number, number>;
   disabled: boolean;
   onSelectMovie: (movieId: number | null) => void;
   onChangeBasePrice: (basePrice: string) => void;
   onStartMovieDrag: (movieInfo: MovieInfo, pointerEvent: PointerEvent<HTMLElement>) => void;
   onClickMovie: (movieId: number) => void;
}

export function DraftToolbar({
   movieInfos,
   recentMovieInfos,
   activeMovieId,
   activeBasePrice,
   draftCountByMovieId,
   disabled,
   onSelectMovie,
   onChangeBasePrice,
   onStartMovieDrag,
   onClickMovie,
}: DraftToolbarProps): ReactElement {
   const movieOptions: SelectOption[] = movieInfos.map((movieInfo) => ({
      value: String(movieInfo.id),
      label: buildMovieLabel(movieInfo),
   }));
   const basePriceError: string | undefined =
      activeMovieId === null
         ? undefined
         : validateMoneyInput(activeBasePrice, 'Vui lòng nhập giá vé gốc', 'Giá vé gốc');

   return (
      <section
         aria-label="Chọn phim để xếp lịch"
         className="space-y-4 rounded-3xl bg-white p-5 shadow-card ring-1 ring-ink-200/80"
      >
         <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_16rem] md:items-start">
            <SelectField
               id="draft-movie"
               label="Phim đang xếp"
               value={activeMovieId === null ? '' : String(activeMovieId)}
               onChange={(movieId) => onSelectMovie(movieId === '' ? null : Number(movieId))}
               options={movieOptions}
               placeholder="Chọn phim"
               disabled={disabled}
            />
            <TextField
               id="draft-base-price"
               label="Giá vé gốc"
               value={activeBasePrice}
               onChange={onChangeBasePrice}
               error={basePriceError}
               hint="Dùng cho mọi suất nháp của phim này"
               placeholder="90000"
               disabled={disabled || activeMovieId === null}
            />
         </div>
         {recentMovieInfos.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
               <span className="text-xs font-bold text-ink-500">Vừa dùng</span>
               {recentMovieInfos.map((movieInfo) => (
                  <button
                     key={movieInfo.id}
                     type="button"
                     disabled={disabled}
                     aria-pressed={movieInfo.id === activeMovieId}
                     onPointerDown={(pointerEvent) => onStartMovieDrag(movieInfo, pointerEvent)}
                     onClick={() => onClickMovie(movieInfo.id)}
                     className={cn(
                        'inline-flex max-w-full cursor-grab touch-none items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-200 active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-60',
                        movieInfo.id === activeMovieId
                           ? 'border-brand-500 bg-brand-50 text-brand-800'
                           : 'border-ink-200 bg-white text-ink-700 hover:border-brand-300',
                     )}
                  >
                     <span
                        aria-hidden="true"
                        className={cn('size-3.5 shrink-0 rounded border-2', getMovieSwatchClasses(movieInfo.id))}
                     />
                     <span className="truncate">{movieInfo.title}</span>
                     {draftCountByMovieId.has(movieInfo.id) && (
                        <span className="rounded-full bg-ink-100 px-2 text-xs font-bold text-ink-700">
                           {draftCountByMovieId.get(movieInfo.id)} suất
                        </span>
                     )}
                  </button>
               ))}
            </div>
         )}
      </section>
   );
}

export default DraftToolbar;
