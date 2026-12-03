import { StrictMode, type ReactElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, type RenderOptions } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider } from '../shared/auth/AuthContext';

/**
 * Envuelve el componente con los proveedores que necesita una pantalla.
 * Incluye `AuthProvider` (sesión de autenticación, E3-06).
 * A medida que existan, se añaden aquí: caché del servidor (E3-03),
 * sesión (E3-06) y enrutador (E3-05).
 */
function AllProviders({ children }: { children: ReactNode }) {
  return (
    <StrictMode>
      <AuthProvider>{children}</AuthProvider>
    </StrictMode>
  );
}

/**
 * Renderiza con los proveedores comunes y devuelve también un `user`
 * de `user-event` listo para simular interacciones.
 */
export function renderWithProviders(ui: ReactElement, options?: Omit<RenderOptions, 'wrapper'>) {
  return {
    user: userEvent.setup(),
    ...render(ui, { wrapper: AllProviders, ...options }),
  };
}

/**
 * Like `renderWithProviders`, plus a fresh TanStack Query client.
 *
 * @remarks
 * For screens that use their real query hooks (against the mock API) instead
 * of mocking them. Each call gets its own client, so cached data never leaks
 * between tests, and retries are off so errors show up immediately.
 */
export function renderWithQueryClient(ui: ReactElement, options?: Omit<RenderOptions, 'wrapper'>) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <AllProviders>{children}</AllProviders>
      </QueryClientProvider>
    );
  }
  return {
    queryClient,
    user: userEvent.setup(),
    ...render(ui, { wrapper: Wrapper, ...options }),
  };
}

export * from '@testing-library/react';
