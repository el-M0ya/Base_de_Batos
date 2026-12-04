import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useMediaQuery } from './useMediaQuery';

/** Fake `matchMedia` whose result the test can change, notifying listeners. */
function installMatchMedia(initial: boolean) {
  let matches = initial;
  const listeners = new Set<() => void>();
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (media: string) => ({
      get matches() {
        return matches;
      },
      media,
      addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
    }),
  });
  return {
    change(next: boolean) {
      matches = next;
      listeners.forEach((listener) => listener());
    },
  };
}

afterEach(() => {
  Reflect.deleteProperty(window, 'matchMedia');
});

describe('useMediaQuery', () => {
  it('answers false where matchMedia does not exist', () => {
    const { result } = renderHook(() => useMediaQuery('(max-width: 40rem)'));

    expect(result.current).toBe(false);
  });

  it('follows the query as the window changes', () => {
    const media = installMatchMedia(true);
    const { result } = renderHook(() => useMediaQuery('(max-width: 40rem)'));
    expect(result.current).toBe(true);

    act(() => media.change(false));

    expect(result.current).toBe(false);
  });
});
