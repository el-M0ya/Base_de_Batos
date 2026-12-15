import { useSyncExternalStore } from 'react';
import type { Preferences } from './preferences';
import { preferencesStore } from './preferencesStore';

/** Value returned by {@link usePreferences}. */
export interface UsePreferencesResult {
  /** Current display preferences of this browser. */
  preferences: Preferences;
  /** Changes some preferences; they are stored and applied at once. */
  updatePreferences: (changes: Partial<Preferences>) => void;
}

/**
 * Reads and changes the display preferences (text size).
 *
 * @remarks
 * Every component using it re-renders when a preference changes, wherever the
 * change came from.
 *
 * @returns The current preferences and a function to change them.
 */
export function usePreferences(): UsePreferencesResult {
  const preferences = useSyncExternalStore(preferencesStore.subscribe, preferencesStore.get);
  return { preferences, updatePreferences: preferencesStore.update };
}
