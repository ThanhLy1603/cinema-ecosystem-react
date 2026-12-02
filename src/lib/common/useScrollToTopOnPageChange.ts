import { useLayoutEffect, useRef, type RefObject } from 'react';
import { useLocation, useNavigationType, type Location, type NavigationType } from 'react-router-dom';

export function useScrollToTopOnPageChange(): void {
   const location: Location = useLocation();
   const navigationType: NavigationType = useNavigationType();
   const previousPathnameRef: RefObject<string> = useRef<string>(location.pathname);

   useLayoutEffect((): void => {
      const hasChangedPage: boolean = previousPathnameRef.current !== location.pathname;
      previousPathnameRef.current = location.pathname;
      if (hasChangedPage && navigationType !== 'POP') {
         window.scrollTo({ top: 0, behavior: 'instant' });
      }
   }, [location.pathname, navigationType]);
}
