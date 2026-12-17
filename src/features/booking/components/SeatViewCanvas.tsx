import { Move, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { createSeatViewScene, type SeatViewController } from '@/lib/booking/seatViewScene';
import type { SeatViewLayout, SeatViewSeat } from '@/lib/booking/seatViewGeometry';
import { cn } from '@/lib/common/utils';
import { toTrailerSource, type TrailerSource } from '@/lib/movie/trailer';
import type { ScreenType } from '@/types/cinema/cinema';

interface SeatViewCanvasProps {
   layout: SeatViewLayout;
   seats: SeatViewSeat[];
   screenType: ScreenType;
   posterUrl: string | null;
   trailerUrl: string | null;
   movieTitle: string;
   viewSeat: SeatViewSeat;
   selectedSeatIds: ReadonlySet<number>;
}

interface LatestSceneInput {
   seats: SeatViewSeat[];
   selectedSeatIds: ReadonlySet<number>;
   viewSeat: SeatViewSeat;
}

function detectWebGlSupport(): boolean {
   try {
      const probeCanvas: HTMLCanvasElement = document.createElement('canvas');
      const webGlContext: WebGLRenderingContext | null =
         probeCanvas.getContext('webgl2') ?? probeCanvas.getContext('webgl');
      webGlContext?.getExtension('WEBGL_lose_context')?.loseContext();
      return webGlContext !== null;
   } catch {
      return false;
   }
}

export function SeatViewCanvas({
   layout,
   seats,
   screenType,
   posterUrl,
   trailerUrl,
   movieTitle,
   viewSeat,
   selectedSeatIds,
}: SeatViewCanvasProps): ReactElement {
   const containerRef = useRef<HTMLDivElement>(null);
   const controllerRef = useRef<SeatViewController | null>(null);
   const latestInputRef = useRef<LatestSceneInput>({ seats, selectedSeatIds, viewSeat });
   const appliedViewSeatIdRef = useRef<number>(viewSeat.id);
   const [isWebGlSupported] = useState<boolean>(detectWebGlSupport);
   const [hasInteracted, setHasInteracted] = useState<boolean>(false);
   const [isTrailerMuted, setIsTrailerMuted] = useState<boolean>(true);
   const trailerSource: TrailerSource | null = useMemo(
      () => (trailerUrl === null ? null : toTrailerSource(trailerUrl, false)),
      [trailerUrl],
   );

   useEffect((): void => {
      latestInputRef.current = { seats, selectedSeatIds, viewSeat };
   });

   useEffect((): (() => void) | undefined => {
      const containerElement: HTMLDivElement | null = containerRef.current;
      if (!containerElement || !isWebGlSupported) {
         return undefined;
      }
      const latestInput: LatestSceneInput = latestInputRef.current;
      appliedViewSeatIdRef.current = latestInput.viewSeat.id;
      const seatViewController: SeatViewController = createSeatViewScene({
         container: containerElement,
         layout,
         seats: latestInput.seats,
         screenType,
         posterUrl,
         trailerSource,
         movieTitle,
         viewSeat: latestInput.viewSeat,
         selectedSeatIds: latestInput.selectedSeatIds,
      });
      controllerRef.current = seatViewController;
      return (): void => {
         seatViewController.dispose();
         controllerRef.current = null;
      };
   }, [layout, screenType, posterUrl, trailerSource, movieTitle, isWebGlSupported]);

   useEffect((): void => {
      controllerRef.current?.updateSeats(seats, selectedSeatIds);
   }, [seats, selectedSeatIds]);

   useEffect((): void => {
      if (appliedViewSeatIdRef.current === viewSeat.id) {
         return;
      }
      appliedViewSeatIdRef.current = viewSeat.id;
      controllerRef.current?.setViewSeat(latestInputRef.current.viewSeat);
   }, [viewSeat.id]);

   function handlePointerDown(): void {
      setHasInteracted(true);
   }

   function handleToggleTrailerSound(): void {
      const nextIsTrailerMuted: boolean = !isTrailerMuted;
      setIsTrailerMuted(nextIsTrailerMuted);
      controllerRef.current?.setTrailerMuted(nextIsTrailerMuted);
   }

   function handleReset(): void {
      controllerRef.current?.resetView();
   }

   if (!isWebGlSupported) {
      return (
         <div className="grid size-full place-items-center bg-ink-900 p-6 text-center text-sm text-ink-300">
            Trình duyệt này không hỗ trợ xem 3D. Bạn vẫn có thể chọn ghế trên sơ đồ.
         </div>
      );
   }

   return (
      <div className="relative size-full overflow-hidden bg-[#07050f]" onPointerDown={handlePointerDown}>
         <div
            ref={containerRef}
            className="size-full"
            aria-label={`Góc nhìn từ ghế ${viewSeat.row}${viewSeat.number}`}
         />
         <span
            className={cn(
               'pointer-events-none absolute left-4 top-16 inline-flex items-center sm:left-1/2 sm:top-4 sm:-translate-x-1/2 gap-2 rounded-full bg-black/55 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition-opacity duration-500',
               hasInteracted ? 'opacity-0' : 'opacity-100',
            )}
         >
            <Move className="size-3.5" aria-hidden="true" />
            Kéo để xoay 360°
         </span>
         {trailerSource !== null && (
            <button
               type="button"
               onClick={handleToggleTrailerSound}
               className="absolute right-4 top-16 inline-flex items-center gap-2 rounded-full bg-black/55 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition-colors hover:bg-black/75 focus-visible:outline-2 focus-visible:outline-white lg:top-4 lg:right-16"
            >
               {isTrailerMuted ? (
                  <VolumeX className="size-3.5" aria-hidden="true" />
               ) : (
                  <Volume2 className="size-3.5" aria-hidden="true" />
               )}
               {isTrailerMuted ? 'Bật tiếng trailer' : 'Tắt tiếng trailer'}
            </button>
         )}
         <button
            type="button"
            onClick={handleReset}
            className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-full bg-black/55 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition-colors hover:bg-black/75 focus-visible:outline-2 focus-visible:outline-white"
         >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            Nhìn về màn hình
         </button>
      </div>
   );
}

export default SeatViewCanvas;
