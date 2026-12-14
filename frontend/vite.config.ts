import { readFileSync } from 'node:fs';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

/** Version in package.json, shown in Configuración › Acerca de. */
const { version } = JSON.parse(
  readFileSync(new URL('./package.json', import.meta.url), 'utf-8'),
) as {
  version: string;
};

/**
 * Configuración de Vite.
 *
 * `VITE_BASE_PATH` permite publicar la aplicación bajo un subdirectorio
 * (por ejemplo `/Base_de_Batos/` en GitHub Pages, ver E3-10). En desarrollo
 * y en el contenedor se sirve desde la raíz.
 *
 * `__APP_VERSION__` is replaced at build time with the version of
 * `package.json`, so it is never written by hand in the code.
 */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');

  return {
    base: env.VITE_BASE_PATH || '/',
    plugins: [react()],
    define: {
      __APP_VERSION__: JSON.stringify(version),
    },
    css: {
      modules: {
        // Permite escribir `styles.primaryButton` para la clase `.primary-button`.
        localsConvention: 'camelCaseOnly',
      },
    },
    server: {
      port: 5173,
    },
  };
});
