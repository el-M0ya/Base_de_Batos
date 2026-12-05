import { useCallback, useSyncExternalStore } from 'react';

/**
 * Phone-sized screens: the same breakpoint the page styles use (`40rem`).
 *
 * @remarks
 * Screens with a separate mobile layout pass it to `useMediaQuery`, so the
 * layout switch and the CSS adjustments happen at the same width.
 */
export const PHONE_MEDIA_QUERY = '(max-width: 40rem)';

/**
 * Tells whether a CSS media query currently matches, and re-renders when it changes.
 *
 * @remarks
 * Built on `useSyncExternalStore`, React's way to read a value that lives
 * outside React (here, the browser window). Where `matchMedia` does not exist
 * (jsdom in the tests, server rendering) it answers `false`, so screens show
 * their desktop layout.
 *
 * @param query - Media query, e.g. `PHONE_MEDIA_QUERY`.
 * @returns Whether the query matches right now.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (typeof window.matchMedia !== 'function') return () => undefined;
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => typeof window.matchMedia === 'function' && window.matchMedia(query).matches,
    () => false,
  );
}
