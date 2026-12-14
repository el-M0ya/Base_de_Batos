/**
 * Facts about this build of the app, shown in Configuración › Acerca de.
 */

/** Version of `package.json`, injected at build time (`define` in `vite.config.ts`). */
export const APP_VERSION: string = __APP_VERSION__;

/**
 * Whether the app runs on the in-browser demo data. Like the API selectors,
 * anything other than `VITE_API_MODE=real` means mock.
 */
export const IS_DEMO_MODE: boolean = import.meta.env.VITE_API_MODE !== 'real';
