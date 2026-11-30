import { Plus, X } from 'lucide-react';
import type { MouseEvent, PointerEvent, ReactElement } from 'react';
import { cn } from '@/lib/common/utils';
import type { MovieInfo } from '@/types/showtime/showtime';
import { formatMinutesAsTime } from '../utils/draftPlanning';
import { DRAFT_ISSUE_LABELS, type ShowtimeDraftView } from '../utils/draftViews';
import { CLEANING_MINUTES } from '../utils/labels';
import { CLEANING_BACKGROUND, PIXELS_PER_MINUTE, TIMELINE_WIDTH, getMovieColorClasses } from '../utils/timeline';

export interface DraftGhost {
   hallId: number;
   startMinutes: number;
   movieInfo: MovieInfo;
   hasProblem: boolean;
}

export interface TimelineDraftLayer {
   showtimeDraftViews: ShowtimeDraftView[];
   activeMovieInfo: MovieInfo | null;
   appendStartMinutesByHallId: ReadonlyMap<number, number>;
   draftGhost: DraftGhost | null;
   draggingDraftId: number | null;
   onPlace: (hallId: number, rawMinutes: number) => void;
   onAppend: (hallId: number) => void;
   onOpenDraft: (draftId: number) => void;
   onRemoveDraft: (draftId: number) => void;
   onStartDraftDrag: (showtimeDraftView: ShowtimeDraftView, pointerEvent: PointerEvent<HTMLElement>) => void;
}

interface TimelineDraftItemsProps {
   hallId: number;
   timelineDraftLayer: TimelineDraftLayer;
}

interface BlockPosition {
   left: number;
   width: number;
}

function toBlockPosition(startMinutes: number, durationMinutes: number): BlockPosition {
   const left: number = startMinutes * PIXELS_PER_MINUTE;
   return { left, width: Math.max(Math.min(durationMinutes * PIXELS_PER_MINUTE, TIMELINE_WIDTH - left), 2) };
}

function formatDraftRange(startMinutes: number, durationMinutes: number): string {
   return `${formatMinutesAsTime(startMinutes)} – ${formatMinutesAsTime(startMinutes + durationMinutes)}`;
}

export function TimelineDraftItems({ hallId, timelineDraftLayer }: TimelineDraftItemsProps): ReactElement {
   const hallShowtimeDraftViews: ShowtimeDraftView[] = timelineDraftLayer.showtimeDraftViews.filter(
      (showtimeDraftView) => showtimeDraftView.showtimeDraft.hallId === hallId,
   );
   const appendStartMinutes: number | undefined = timelineDraftLayer.appendStartMinutesByHallId.get(hallId);
   const draftGhost: DraftGhost | null =
      timelineDraftLayer.draftGhost?.hallId === hallId ? timelineDraftLayer.draftGhost : null;

   function handleDraftClick(draftId: number, mouseEvent: MouseEvent<HTMLButtonElement>): void {
      mouseEvent.stopPropagation();
      timelineDraftLayer.onOpenDraft(draftId);
   }

   function handleRemoveClick(draftId: number, mouseEvent: MouseEvent<HTMLButtonElement>): void {
      mouseEvent.stopPropagation();
      timelineDraftLayer.onRemoveDraft(draftId);
   }

   function handleAppendClick(mouseEvent: MouseEvent<HTMLButtonElement>): void {
      mouseEvent.stopPropagation();
      timelineDraftLayer.onAppend(hallId);
   }

   function renderDraftBlock(showtimeDraftView: ShowtimeDraftView): ReactElement {
      const { showtimeDraft, movieInfo, draftIssue } = showtimeDraftView;
      const blockPosition: BlockPosition = toBlockPosition(showtimeDraft.startMinutes, movieInfo.durationMinutes);
      const cleaningLeft: number = blockPosition.left + blockPosition.width;
      const draftRange: string = formatDraftRange(showtimeDraft.startMinutes, movieInfo.durationMinutes);
      const problemLabel: string | null = draftIssue
         ? DRAFT_ISSUE_LABELS[draftIssue]
         : showtimeDraft.failureReason
           ? 'Chưa lưu được'
           : null;
      const description: string = `Suất nháp ${movieInfo.title}, ${draftRange}${problemLabel ? `, ${problemLabel}` : ''}`;
      return (
         <div
            key={showtimeDraft.draftId}
            className={cn(timelineDraftLayer.draggingDraftId === showtimeDraft.draftId && 'opacity-40')}
         >
            <div
               aria-hidden="true"
               className="absolute top-3 bottom-3 rounded-r-lg"
               style={{
                  left: cleaningLeft,
                  width: Math.max(Math.min(CLEANING_MINUTES * PIXELS_PER_MINUTE, TIMELINE_WIDTH - cleaningLeft), 0),
                  backgroundImage: CLEANING_BACKGROUND,
               }}
            />
            <div className="absolute top-3 bottom-3 z-10 hover:z-20 focus-within:z-20" style={blockPosition}>
               <button
                  type="button"
                  onPointerDown={(pointerEvent) => timelineDraftLayer.onStartDraftDrag(showtimeDraftView, pointerEvent)}
                  onClick={(mouseEvent) => handleDraftClick(showtimeDraft.draftId, mouseEvent)}
                  aria-label={description}
                  title={showtimeDraft.failureReason ?? description}
                  className={cn(
                     'flex size-full cursor-grab touch-none flex-col justify-between overflow-hidden rounded-lg border-2 border-dashed px-2 py-1 text-left shadow-sm hover:shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-200 active:cursor-grabbing',
                     problemLabel
                        ? 'border-danger-500 bg-danger-100 text-danger-900'
                        : getMovieColorClasses(showtimeDraft.movieId),
                  )}
               >
                  <span className="block truncate pr-5 text-xs font-bold leading-tight">{movieInfo.title}</span>
                  <span className="block truncate text-xs font-semibold">{draftRange}</span>
                  {problemLabel && <span className="block truncate text-xs font-bold">{problemLabel}</span>}
               </button>
               <button
                  type="button"
                  onClick={(mouseEvent) => handleRemoveClick(showtimeDraft.draftId, mouseEvent)}
                  aria-label={`Xóa suất nháp ${movieInfo.title} lúc ${formatMinutesAsTime(showtimeDraft.startMinutes)}`}
                  className="absolute right-1 top-1 grid size-5 place-items-center rounded-md bg-white/80 text-ink-500 hover:bg-danger-600 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger-300"
               >
                  <X className="size-3.5" aria-hidden="true" />
               </button>
            </div>
         </div>
      );
   }

   return (
      <>
         {hallShowtimeDraftViews.map(renderDraftBlock)}
         {timelineDraftLayer.activeMovieInfo && appendStartMinutes !== undefined && (
            <button
               type="button"
               onClick={handleAppendClick}
               aria-label={`Nối tiếp ${timelineDraftLayer.activeMovieInfo.title} lúc ${formatMinutesAsTime(appendStartMinutes)}`}
               title={`Nối tiếp lúc ${formatMinutesAsTime(appendStartMinutes)}`}
               className="absolute top-1/2 z-10 grid size-8 -translate-y-1/2 place-items-center rounded-full border border-dashed border-brand-500 bg-white text-brand-700 shadow-sm hover:bg-brand-600 hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-200"
               style={{ left: appendStartMinutes * PIXELS_PER_MINUTE + 4 }}
            >
               <Plus className="size-4" aria-hidden="true" />
            </button>
         )}
         {draftGhost && (
            <div
               className={cn(
                  'pointer-events-none absolute top-1 bottom-1 z-30 overflow-hidden rounded-lg border-2 border-dashed px-2 py-1 text-xs font-bold',
                  draftGhost.hasProblem
                     ? 'border-danger-600 bg-danger-500/15 text-danger-700'
                     : 'border-brand-600 bg-brand-500/15 text-brand-800',
               )}
               style={toBlockPosition(draftGhost.startMinutes, draftGhost.movieInfo.durationMinutes)}
            >
               {formatDraftRange(draftGhost.startMinutes, draftGhost.movieInfo.durationMinutes)}
            </div>
         )}
      </>
   );
}

export default TimelineDraftItems;
