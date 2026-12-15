import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from './shared/auth/AuthContext';
import { authApi } from './shared/auth/authApi';
import { useAuth } from './shared/auth/useAuth';
import { queryClient } from './shared/api/queryClient';
import type { AuthenticatedUser } from './shared/types/roles';
import { renderWithProviders } from './test/test-utils';
import { App } from './App';

function SessionProbe() {
  const { isLoading, user, logout } = useAuth();
  return (
    <>
      <div>{isLoading ? 'Restaurando sesión' : user?.id}</div>
      <button onClick={() => void logout()}>Cerrar sesión</button>
    </>
  );
}

/** Stores an administrator session, as the login would after a successful sign-in. */
function signInAsAdmin() {
  sessionStorage.setItem('forjafit:token', 'demo:admin@forjafit.demo');
  sessionStorage.setItem(
    'forjafit:user',
    JSON.stringify({
      id: 'user-admin@forjafit.demo',
      email: 'admin@forjafit.demo',
      role: 'administrator',
      capabilities: { can_generate: false, can_validate: false },
    }),
  );
}

afterEach(() => {
  vi.restoreAllMocks();
  queryClient.clear();
  sessionStorage.clear();
  window.history.pushState({}, '', '/');
});

describe('App', () => {
  // Regression: the shell (menu and "Cerrar sesión") used to render for visitors
  // without a session before the guard sent them to the login page.
  it('sin sesión muestra la página pública de inicio y no el application shell', async () => {
    const { user } = renderWithProviders(<App />);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Tu rutina, forjada con precisión.' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cerrar sesión' })).not.toBeInTheDocument();

    const [headerSignIn] = screen.getAllByRole('link', { name: 'Iniciar sesión' });
    if (headerSignIn === undefined) throw new Error('Missing sign-in link');
    await user.click(headerSignIn);

    expect(await screen.findByRole('heading', { name: 'Inicia sesión' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/login');
  });

  it('sin sesión una ruta protegida lleva al login', async () => {
    window.history.pushState({}, '', '/exercises');
    renderWithProviders(<App />);

    expect(await screen.findByRole('heading', { name: 'Inicia sesión' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/login');
    expect(screen.queryByRole('button', { name: 'Cerrar sesión' })).not.toBeInTheDocument();
  });

  // Regression: "Volver a inicio" was a `href="#"` placeholder that stayed on the login page.
  it('desde el login, "Volver a inicio" abre la página pública de inicio', async () => {
    window.history.pushState({}, '', '/login');
    const { user } = renderWithProviders(<App />);

    await user.click(await screen.findByRole('link', { name: 'Volver a inicio' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Tu rutina, forjada con precisión.' }),
    ).toBeInTheDocument();
    expect(window.location.pathname).toBe('/');
  });

  it('con sesión muestra el application shell y la página de inicio', async () => {
    signInAsAdmin();

    renderWithProviders(<App />);

    expect(
      await screen.findByRole(
        'heading',
        { level: 1, name: /^Buen(os días|as tardes|as noches)$/ },
        { timeout: 3000 },
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Navegación principal' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeInTheDocument();
  });

  it('tras iniciar sesión sale de /login y abre la página de inicio', async () => {
    window.history.pushState({}, '', '/login');
    const { user } = renderWithProviders(<App />);

    await user.type(screen.getByLabelText('Correo electrónico'), 'admin@forjafit.demo');
    await user.type(screen.getByLabelText('Contraseña'), 'admin2026');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(
      await screen.findByRole(
        'heading',
        { level: 1, name: /^Buen(os días|as tardes|as noches)$/ },
        { timeout: 3000 },
      ),
    ).toBeInTheDocument();
    expect(window.location.pathname).toBe('/');
  });

  it('al cerrar sesión en una página protegida vuelve al login', async () => {
    signInAsAdmin();
    window.history.pushState({}, '', '/exercises');
    const { user } = renderWithProviders(<App />);

    await user.click(
      await screen.findByRole('button', { name: 'Cerrar sesión' }, { timeout: 3000 }),
    );

    expect(
      await screen.findByRole('heading', { name: 'Inicia sesión' }, { timeout: 3000 }),
    ).toBeInTheDocument();
    expect(window.location.pathname).toBe('/login');
  });

  // Regression: pages that use TanStack Query need the global QueryClientProvider.
  // Without it, /exercises threw "No QueryClient set" and the whole app went blank.
  it('muestra la página de ejercicios gracias al proveedor global de datos', async () => {
    signInAsAdmin();
    window.history.pushState({}, '', '/exercises');

    renderWithProviders(<App />);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Ejercicios' }, { timeout: 3000 }),
    ).toBeInTheDocument();
  });

  it('clears cached routine data when restoring a different user session', async () => {
    const previousUser: AuthenticatedUser = {
      id: 'trainer-previous',
      email: 'previous@example.test',
      role: 'trainer',
      capabilities: { can_generate: true, can_validate: false },
    };
    const currentUser: AuthenticatedUser = {
      id: 'trainer-current',
      email: 'current@example.test',
      role: 'trainer',
      capabilities: { can_generate: true, can_validate: false },
    };
    sessionStorage.setItem('forjafit:token', 'previous-token');
    sessionStorage.setItem('forjafit:user', JSON.stringify(previousUser));
    const detailKey = ['routines', 'detail', '41'];
    queryClient.setQueryData(detailKey, { routineId: '41', trainerCreatorId: '7' });
    vi.spyOn(authApi, 'me').mockResolvedValue(currentUser);

    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <SessionProbe />
        </AuthProvider>
      </QueryClientProvider>,
    );

    expect(await screen.findByText(currentUser.id)).toBeInTheDocument();
    expect(queryClient.getQueryData(detailKey)).toBeUndefined();
  });

  it('clears cached routine data when the authenticated user logs out', async () => {
    const user: AuthenticatedUser = {
      id: 'trainer-current',
      email: 'current@example.test',
      role: 'trainer',
      capabilities: { can_generate: true, can_validate: false },
    };
    sessionStorage.setItem('forjafit:token', 'current-token');
    sessionStorage.setItem('forjafit:user', JSON.stringify(user));
    vi.spyOn(authApi, 'me').mockResolvedValue(user);
    vi.spyOn(authApi, 'logout').mockResolvedValue();
    const detailKey = ['routines', 'detail', '41'];
    const currentUser = userEvent.setup();

    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <SessionProbe />
        </AuthProvider>
      </QueryClientProvider>,
    );

    expect(await screen.findByText(user.id)).toBeInTheDocument();
    queryClient.setQueryData(detailKey, { routineId: '41', trainerCreatorId: '7' });

    await currentUser.click(screen.getByRole('button', { name: 'Cerrar sesión' }));

    await waitFor(() => expect(queryClient.getQueryData(detailKey)).toBeUndefined());
  });

  // Regression: a failed login used to unmount the login page (the router showed
  // "Cargando…" while logging in), so the error message was lost.
  it('mantiene la pantalla de login y muestra el error si las credenciales fallan', async () => {
    window.history.pushState({}, '', '/login');
    const { user } = renderWithProviders(<App />);

    await user.type(screen.getByLabelText('Correo electrónico'), 'trainer@forjafit.demo');
    await user.type(screen.getByLabelText('Contraseña'), 'incorrecta');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(
      await screen.findByText('Correo o contraseña incorrectos. Verifica tus credenciales.'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Correo electrónico')).toHaveValue('trainer@forjafit.demo');
  });
});
