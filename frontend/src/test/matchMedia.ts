/**
 * Pretends every media query matches (or not), for screens with a phone layout.
 *
 * @remarks
 * jsdom has no `window.matchMedia`, so `useMediaQuery` answers `false` and
 * screens render their desktop layout. Call this before rendering to get the
 * phone layout instead, and the returned function afterwards to undo it.
 *
 * @param matches - Value every query reports.
 * @returns A function that removes the fake again.
 */
export function stubMatchMedia(matches: boolean): () => void {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (media: string) => ({
      matches,
      media,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }),
  });
  return () => {
    Reflect.deleteProperty(window, 'matchMedia');
  };
}
