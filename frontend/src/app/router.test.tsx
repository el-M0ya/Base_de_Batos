/**
 * Pruebas de navegación y enrutado (`src/app/router.tsx`).
 *
 * @remarks
 * Comprueba que `RouteGuard` bloquea el contenido cuando no hay sesión
 * autenticada y que los componentes de las rutas del shell se renderizan
 * correctamente. Los clics en enlaces (`<a>`) no se prueban aquí porque jsdom
 * no implementa la navegación a otro documento.
 */
import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest';
import { render, cleanup, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '../shared/auth/AuthContext';
import { authApi } from '../shared/auth/authApi';
import { useAuth } from '../shared/auth/useAuth';
import { DashboardView } from './DashboardView';
import { ComingSoonView } from './ComingSoonView';
import { NotFoundView } from './NotFoundView';
import { RouteGuard } from './RouteGuard';
import { routes } from './routes';
import type { AuthenticatedUser, UserRole, UserCapabilities } from '../shared/types/roles';

beforeEach(() => {
  sessionStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function SessionReady() {
  const { isLoading, user } = useAuth();
  return <span>{isLoading ? 'Restaurando sesión' : user?.id}</span>;
}

function renderRegisteredRoutineRoute(path: string, user: AuthenticatedUser) {
  sessionStorage.setItem('forjafit:token', 'test-session');
  sessionStorage.setItem('forjafit:user', JSON.stringify(user));
  vi.spyOn(authApi, 'me').mockResolvedValue(user);
  const routineRoutes = routes.filter(
    (route) => route.path.startsWith('/routines') || route.path === '/my-routine',
  );

  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <SessionReady />
        <Routes>
          {routineRoutes.map((route) => (
            <Route
              key={route.path}
              path={route.path}
              element={
                <RouteGuard
                  roles={route.roles}
                  capabilities={route.capabilities}
                  element={
                    <p>
                      {route.path === '/routines'
                        ? 'Listado autorizado'
                        : route.path === '/my-routine'
                          ? 'Rutina asignada autorizada'
                          : 'Detalle autorizado'}
                    </p>
                  }
                />
              }
            />
          ))}
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

function renderRoute(element: React.ReactNode, roles?: string[], capabilities?: string[]) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route
            path="*"
            element={
              <RouteGuard
                roles={roles as unknown as UserRole[]}
                capabilities={capabilities as unknown as (keyof UserCapabilities)[]}
                element={element}
              />
            }
          />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

describe('Router - RouteGuard protege las rutas', () => {
  it('no muestra el contenido sin sesión autenticada', () => {
    renderRoute(<DashboardView />);

    expect(screen.queryByText(/Bienvenido/)).not.toBeInTheDocument();
  });

  it('allows a trainer with only can_validate to open the routine list', async () => {
    const trainer: AuthenticatedUser = {
      id: 'trainer-1',
      email: 'trainer@example.test',
      role: 'trainer',
      capabilities: { can_generate: false, can_validate: true },
    };

    renderRegisteredRoutineRoute('/routines', trainer);

    expect(await screen.findByText(trainer.id)).toBeInTheDocument();
    expect(screen.getByText('Listado autorizado')).toBeInTheDocument();
  });

  it('blocks a trainer with only can_validate from opening routine details', async () => {
    const trainer: AuthenticatedUser = {
      id: 'validator-1',
      email: 'validator@example.test',
      role: 'trainer',
      capabilities: { can_generate: false, can_validate: true },
    };

    renderRegisteredRoutineRoute('/routines/41', trainer);

    expect(await screen.findByText(trainer.id)).toBeInTheDocument();
    expect(screen.queryByText('Detalle autorizado')).not.toBeInTheDocument();
  });

  it('allows a trainer with can_generate to open routine details', async () => {
    const trainer: AuthenticatedUser = {
      id: 'generator-1',
      email: 'generator@example.test',
      role: 'trainer',
      capabilities: { can_generate: true, can_validate: false },
    };

    renderRegisteredRoutineRoute('/routines/41', trainer);

    expect(await screen.findByText(trainer.id)).toBeInTheDocument();
    expect(screen.getByText('Detalle autorizado')).toBeInTheDocument();
  });

  it('blocks non-trainers even when a global routine capability is true', async () => {
    const administrator: AuthenticatedUser = {
      id: 'admin-1',
      email: 'admin@example.test',
      role: 'administrator',
      capabilities: { can_generate: true, can_validate: true },
    };

    renderRegisteredRoutineRoute('/routines', administrator);

    expect(await screen.findByText(administrator.id)).toBeInTheDocument();
    expect(screen.queryByText('Listado autorizado')).not.toBeInTheDocument();
  });

  it('allows an authenticated client to open the active routine route', async () => {
    const client: AuthenticatedUser = {
      id: 'client-401',
      email: 'client@example.test',
      role: 'client',
      capabilities: { can_generate: false, can_validate: false },
    };

    renderRegisteredRoutineRoute('/my-routine', client);

    expect(await screen.findByText(client.id)).toBeInTheDocument();
    expect(screen.getByText('Rutina asignada autorizada')).toBeInTheDocument();
  });

  it.each(['trainer', 'administrator'] as const)(
    'blocks a %s from opening the client active routine route',
    async (role) => {
      const user: AuthenticatedUser = {
        id: `${role}-401`,
        email: `${role}@example.test`,
        role,
        capabilities: { can_generate: true, can_validate: true },
      };

      renderRegisteredRoutineRoute('/my-routine', user);

      expect(await screen.findByText(user.id)).toBeInTheDocument();
      expect(screen.queryByText('Rutina asignada autorizada')).not.toBeInTheDocument();
    },
  );
});

describe('Componentes de ruta', () => {
  it('muestra el dashboard', () => {
    render(<DashboardView />);

    expect(screen.getByText(/Bienvenido al sistema de generación automática/)).toBeInTheDocument();
  });

  it('muestra ComingSoonView con la sección indicada', () => {
    render(<ComingSoonView section="Ejercicios" />);

    expect(screen.getByText('Próximamente: Ejercicios')).toBeInTheDocument();
  });
});

describe('NotFoundView', () => {
  it('muestra la página de no encontrado', () => {
    render(<NotFoundView />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Página no encontrada' }),
    ).toBeInTheDocument();
    expect(screen.getByText('La ruta solicitada no existe.')).toBeInTheDocument();
  });

  it('resolves unmatched paths through the central wildcard route', () => {
    render(
      <MemoryRouter initialEntries={['/unregistered-page']}>
        <Routes>
          {routes.map(({ path, element: Element }) => (
            <Route key={path} path={path} element={<Element />} />
          ))}
        </Routes>
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('heading', { level: 1, name: 'Página no encontrada' }),
    ).toBeInTheDocument();
  });
});
