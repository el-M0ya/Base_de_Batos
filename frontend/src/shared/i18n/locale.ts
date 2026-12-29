import { readPreferences, type Language } from '../preferences/preferences';

/**
 * Language of the interface, read once when the app starts.
 *
 * @remarks
 * Every screen reads its texts from `messages` when its module loads, so the
 * language cannot change on an open page: Configuración stores the new choice
 * and reloads the page (see `changeLanguage`).
 */
export const language: Language = readPreferences().language;

/**
 * Locale for the `Intl` formatters (dates, numbers, plurals), matching the
 * interface language.
 */
export const intlLocale: string = language;
