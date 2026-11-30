import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { HALL_LABEL_WIDTH, PIXELS_PER_MINUTE } from '../utils/timeline';

export interface DragSource {
   draftId: number | null;
   movieId: number;
}

export interface DragPreview {
   dragSource: DragSource;
   hallId: number;
   startMinutes: number;
}

export interface DragState {
   dragSource: DragSource;
   pointerX: number;
   pointerY: number;
   dragPreview: DragPreview | null;
}

interface DraftDragOptions {
   resolveStartMinutes: (dragSource: DragSource, hallId: number, rawMinutes: number) => number;
   onDrop: (dragPreview: DragPreview) => void;
}

export interface DraftDrag {
   dragState: DragState | null;
   startDrag: (dragSource: DragSource, pointerEvent: ReactPointerEvent<HTMLElement>) => void;
   isClickSuppressed: () => boolean;
}

const DRAG_THRESHOLD_PIXELS: number = 5;
const SCROLL_EDGE_PIXELS: number = 56;
const SCROLL_STEP_PIXELS: number = 14;

export function useDraftDrag({ resolveStartMinutes, onDrop }: DraftDragOptions): DraftDrag {
   const [dragState, setDragState] = useState<DragState | null>(null);
   const suppressClickRef = useRef<boolean>(false);
   const stopListeningRef = useRef<(() => void) | null>(null);

   useEffect((): (() => void) => {
      return (): void => stopListeningRef.current?.();
   }, []);

   function releaseClickSuppression(): void {
      window.setTimeout((): void => {
         suppressClickRef.current = false;
      }, 0);
   }

   function startDrag(dragSource: DragSource, pointerEvent: ReactPointerEvent<HTMLElement>): void {
      if (pointerEvent.button !== 0) {
         return;
      }
      const originX: number = pointerEvent.clientX;
      const originY: number = pointerEvent.clientY;
      const grabOffsetPixels: number =
         dragSource.draftId === null ? 0 : originX - pointerEvent.currentTarget.getBoundingClientRect().left;
      const previousUserSelect: string = document.body.style.userSelect;
      let pointerX: number = originX;
      let pointerY: number = originY;
      let isDragging: boolean = false;
      let currentDragPreview: DragPreview | null = null;
      let animationFrameId: number = 0;

      function readDragPreview(): DragPreview | null {
         const laneElement: HTMLElement | null =
            document.elementFromPoint(pointerX, pointerY)?.closest<HTMLElement>('[data-draft-hall-id]') ?? null;
         if (!laneElement) {
            return null;
         }
         const hallId: number = Number(laneElement.dataset.draftHallId);
         const rawMinutes: number =
            (pointerX - grabOffsetPixels - laneElement.getBoundingClientRect().left) / PIXELS_PER_MINUTE;
         return { dragSource, hallId, startMinutes: resolveStartMinutes(dragSource, hallId, rawMinutes) };
      }

      function refreshDragState(): void {
         currentDragPreview = readDragPreview();
         setDragState({ dragSource, pointerX, pointerY, dragPreview: currentDragPreview });
      }

      function scrollNearEdges(): void {
         const scrollElement: HTMLElement | null = document.querySelector<HTMLElement>('[data-timeline-scroll]');
         if (scrollElement) {
            const scrollBounds: DOMRect = scrollElement.getBoundingClientRect();
            const isLevelWithTimeline: boolean = pointerY >= scrollBounds.top && pointerY <= scrollBounds.bottom;
            const previousScrollLeft: number = scrollElement.scrollLeft;
            if (isLevelWithTimeline && pointerX > scrollBounds.right - SCROLL_EDGE_PIXELS) {
               scrollElement.scrollLeft += SCROLL_STEP_PIXELS;
            } else if (isLevelWithTimeline && pointerX < scrollBounds.left + HALL_LABEL_WIDTH + SCROLL_EDGE_PIXELS) {
               scrollElement.scrollLeft -= SCROLL_STEP_PIXELS;
            }
            if (scrollElement.scrollLeft !== previousScrollLeft) {
               refreshDragState();
            }
         }
         animationFrameId = window.requestAnimationFrame(scrollNearEdges);
      }

      function handlePointerMove(moveEvent: PointerEvent): void {
         pointerX = moveEvent.clientX;
         pointerY = moveEvent.clientY;
         if (!isDragging) {
            if (Math.hypot(pointerX - originX, pointerY - originY) < DRAG_THRESHOLD_PIXELS) {
               return;
            }
            isDragging = true;
            suppressClickRef.current = true;
            animationFrameId = window.requestAnimationFrame(scrollNearEdges);
         }
         refreshDragState();
      }

      function stopListening(): void {
         window.removeEventListener('pointermove', handlePointerMove);
         window.removeEventListener('pointerup', handlePointerUp);
         window.removeEventListener('pointercancel', handlePointerCancel);
         window.removeEventListener('keydown', handleKeyDown);
         window.cancelAnimationFrame(animationFrameId);
         document.body.style.userSelect = previousUserSelect;
         stopListeningRef.current = null;
      }

      function finishDrag(): void {
         stopListening();
         setDragState(null);
         if (isDragging) {
            releaseClickSuppression();
         }
      }

      function handlePointerUp(): void {
         const droppedDragPreview: DragPreview | null = isDragging ? currentDragPreview : null;
         finishDrag();
         if (droppedDragPreview) {
            onDrop(droppedDragPreview);
         }
      }

      function handlePointerCancel(): void {
         finishDrag();
      }

      function handleKeyDown(keyboardEvent: KeyboardEvent): void {
         if (keyboardEvent.key !== 'Escape') {
            return;
         }
         keyboardEvent.preventDefault();
         stopListening();
         setDragState(null);
         window.addEventListener('pointerup', releaseClickSuppression, { once: true });
      }

      stopListeningRef.current?.();
      document.body.style.userSelect = 'none';
      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerUp);
      window.addEventListener('pointercancel', handlePointerCancel);
      window.addEventListener('keydown', handleKeyDown);
      stopListeningRef.current = stopListening;
   }

   function isClickSuppressed(): boolean {
      return suppressClickRef.current;
   }

   return { dragState, startDrag, isClickSuppressed };
}
