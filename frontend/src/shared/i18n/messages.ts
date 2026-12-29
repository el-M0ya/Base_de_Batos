import { language } from './locale';
import { en } from './messages.en';
import { es, type Messages } from './messages.es';

export type { Messages } from './messages.es';

/**
 * Every visible text of the interface, in the language chosen in
 * Configuración (Spanish by default).
 *
 * @remarks
 * Screens import this object and never the dictionaries themselves. Changing
 * the language reloads the page, so it is picked once here.
 */
export const messages: Messages = language === 'en' ? en : es;
