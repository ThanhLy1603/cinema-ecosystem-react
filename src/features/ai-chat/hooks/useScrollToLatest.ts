import { useEffect, type RefObject } from 'react';

export function useScrollToLatest(
   listRef: RefObject<HTMLDivElement | null>,
   itemCount: number,
   isSending: boolean,
): void {
   useEffect((): void => {
      const htmlDivElement: HTMLDivElement | null = listRef.current;
      if (htmlDivElement) {
         htmlDivElement.scrollTop = htmlDivElement.scrollHeight;
      }
   }, [listRef, itemCount, isSending]);
}
