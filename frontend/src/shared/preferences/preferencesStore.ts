/**
 * The current display preferences, shared by the startup code and the
 * Configuración page.
 *
 * @remarks
 * A tiny external store (read with `useSyncExternalStore` in
 * `usePreferences`): it keeps the preferences in memory, stores and applies
 * every change, and tells subscribers so the page re-renders. `start()` runs
 * once in `main.tsx`, before the first render.
 */
import {
  applyPreferences,
  readPreferences,
  writePreferences,
  type Preferences,
} from './preferences';

/** Preferences in memory; read from storage on first use. */
let current: Preferences | null = null;

/** Callbacks to run after each change. */
const listeners = new Set<() => void>();

/** Returns the current preferences, reading them from storage the first time. */
function getPreferences(): Preferences {
  current ??= readPreferences();
  return current;
}

/** Operations on the current display preferences. */
export const preferencesStore = {
  /** Applies the stored preferences to `<html>`. */
  start(): void {
    applyPreferences(getPreferences());
  },

  /** Returns the current preferences (the same object until they change). */
  get: getPreferences,

  /**
   * Changes some preferences: stores them, applies them and notifies subscribers.
   *
   * @param changes - Fields to change.
   */
  update(changes: Partial<Preferences>): void {
    current = { ...getPreferences(), ...changes };
    writePreferences(current);
    applyPreferences(current);
    listeners.forEach((listener) => listener());
  },

  /**
   * Runs `listener` after each change.
   *
   * @param listener - Callback to run.
   * @returns A function that removes it.
   */
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

/**
 * Forgets the preferences in memory, so the next read comes from storage again.
 *
 * @remarks
 * For tests, like the `reset*ApiMock()` helpers of the mock APIs.
 */
export function resetPreferencesStore(): void {
  current = null;
  listeners.clear();
}
