/**
 * Display preferences of this browser (Configuración › Idioma and
 * Accesibilidad).
 *
 * @remarks
 * Pure helpers: parse, read and write the stored preferences, and apply them
 * to `<html>` as data attributes that `global.css` reacts to. They live in
 * `localStorage` so they survive closing the browser; unlike the session token
 * (see `sessionStore`), they are harmless if someone else reads them.
 * Storage can be blocked (private mode, disabled site data), so every access
 * is wrapped in try/catch and falls back to the defaults.
 *
 * Reduced motion has no switch of its own: the system setting
 * (`prefers-reduced-motion`) already turns the app's few animations off.
 */

/** Size of the app text: the browser's default, or one step bigger. */
export type TextSize = 'normal' | 'large';

/** Language of the interface: Spanish (the default) or English. */
export type Language = 'es' | 'en';

/** Display preferences stored per browser. */
export interface Preferences {
  /** Root font size; every size in the app is in `rem`, so it all scales. */
  textSize: TextSize;
  /** Language of every text; read once at startup (see `shared/i18n/locale`). */
  language: Language;
}

/** Preferences of a browser that has never changed them. */
export const DEFAULT_PREFERENCES: Preferences = { textSize: 'normal', language: 'es' };

/** `localStorage` key, with the same prefix as the session keys. */
const STORAGE_KEY = 'forjafit:preferences';

/**
 * Reads stored preferences, field by field, ignoring anything unexpected.
 *
 * @param raw - Stored JSON, or `null` when nothing was stored.
 * @returns The preferences, with defaults for missing or invalid fields.
 */
export function parsePreferences(raw: string | null): Preferences {
  if (raw === null) return DEFAULT_PREFERENCES;
  let stored: unknown;
  try {
    stored = JSON.parse(raw);
  } catch {
    return DEFAULT_PREFERENCES;
  }
  if (typeof stored !== 'object' || stored === null) return DEFAULT_PREFERENCES;
  const fields = stored as Partial<Record<keyof Preferences, unknown>>;
  return {
    textSize: fields.textSize === 'large' ? 'large' : 'normal',
    language: fields.language === 'en' ? 'en' : 'es',
  };
}

/**
 * Returns the preferences stored in this browser.
 *
 * @returns The stored preferences, or the defaults when storage is empty or blocked.
 */
export function readPreferences(): Preferences {
  try {
    return parsePreferences(localStorage.getItem(STORAGE_KEY));
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

/**
 * Stores the preferences in this browser.
 *
 * @remarks
 * When storage is blocked the change still applies to the open page; it is
 * just not remembered after a reload.
 *
 * @param preferences - Preferences to store.
 */
export function writePreferences(preferences: Preferences): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  } catch {
    // Nothing to do: the preference lasts until the page is reloaded.
  }
}

/**
 * Applies the preferences to the root element as data attributes.
 *
 * @remarks
 * `data-text-size="large"` makes `global.css` raise the root font size;
 * `lang` tells the browser and screen readers which language the page is in.
 *
 * @param preferences - Preferences to apply.
 * @param root - Element to mark; `<html>` by default.
 */
export function applyPreferences(
  preferences: Preferences,
  root: HTMLElement = document.documentElement,
): void {
  if (preferences.textSize === 'large') {
    root.setAttribute('data-text-size', 'large');
  } else {
    root.removeAttribute('data-text-size');
  }
  root.setAttribute('lang', preferences.language);
}
