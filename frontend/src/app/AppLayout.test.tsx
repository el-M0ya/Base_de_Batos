/**
 * Pruebas del layout de la aplicación (`src/app/AppLayout.tsx`).
 *
 * @remarks
 * Verifica que la barra lateral filtra las entradas de navegación según el
 * rol y las capacidades de la sesión, and the app shell on desktop and phones.
 */
import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { render, cleanup, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '../shared/auth/AuthContext';
import { stubMatchMedia } from '../test/matchMedia';
import { AppLayout } from './AppLayout';

function renderLayout(ui: React.ReactNode, path = '/') {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="*" element={ui} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

beforeEach(() => {
  sessionStorage.clear();
});

afterEach(() => {
  cleanup();
});

async function waitForSession() {
  await new Promise((resolve) => setTimeout(resolve, 600));
}

function setTrainerSession() {
  sessionStorage.setItem('forjafit:token', 'demo:trainer@forjafit.demo');
  sessionStorage.setItem(
    'forjafit:user',
    JSON.stringify({
      id: 'user-trainer@forjafit.demo',
      email: 'trainer@forjafit.demo',
      role: 'trainer',
      capabilities: { can_generate: true, can_validate: false },
    }),
  );
}

function setClientSession() {
  sessionStorage.setItem('forjafit:token', 'demo:client@forjafit.demo');
  sessionStorage.setItem(
    'forjafit:user',
    JSON.stringify({
      id: 'user-client@forjafit.demo',
      email: 'client@forjafit.demo',
      role: 'client',
      capabilities: { can_generate: false, can_validate: false },
    }),
  );
}

/** Room chief demo user: a trainer who can generate and validate. */
function setChiefSession() {
  sessionStorage.setItem('forjafit:token', 'demo:chief@forjafit.demo');
  sessionStorage.setItem(
    'forjafit:user',
    JSON.stringify({
      id: 'user-chief@forjafit.demo',
      email: 'chief@forjafit.demo',
      role: 'trainer',
      capabilities: { can_generate: true, can_validate: true },
    }),
  );
}

function setAdminSession() {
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

describe('AppLayout - menú por rol', () => {
  it('entrenador ve Ejercicios, Rutinas e Informes, pero no administración', async () => {
    setTrainerSession();
    renderLayout(<AppLayout />);
    await waitForSession();

    expect(screen.getByText('Ejercicios')).toBeInTheDocument();
    expect(screen.getByText('Rutinas')).toBeInTheDocument();
    expect(screen.getByText('Informes')).toBeInTheDocument();
    expect(screen.queryByText('Usuarios')).not.toBeInTheDocument();
    expect(screen.queryByText('Sedes')).not.toBeInTheDocument();
  });

  it('cliente solo ve Inicio e Informes', async () => {
    setClientSession();
    renderLayout(<AppLayout />);
    await waitForSession();

    // "Inicio" is also in the breadcrumb, so look inside the menu.
    const menu = screen.getByRole('navigation', { name: 'Navegación principal' });
    expect(within(menu).getByText('Inicio')).toBeInTheDocument();
    expect(within(menu).getByText('Informes')).toBeInTheDocument();
    expect(within(menu).queryByText('Ejercicios')).not.toBeInTheDocument();
    expect(within(menu).queryByText('Usuarios')).not.toBeInTheDocument();
  });

  it('administrador ve todas las entradas de administración', async () => {
    setAdminSession();
    renderLayout(<AppLayout />);
    await waitForSession();

    expect(screen.getByText('Usuarios')).toBeInTheDocument();
    expect(screen.getByText('Sedes')).toBeInTheDocument();
    expect(screen.getByText('Programas')).toBeInTheDocument();
    expect(screen.getByText('Grupos musculares')).toBeInTheDocument();
    expect(screen.getByText('Ejercicios')).toBeInTheDocument();
  });
});

describe('AppLayout - app shell', () => {
  it('groups the administrator menu under its headings', async () => {
    setAdminSession();
    renderLayout(<AppLayout />);
    await waitForSession();

    const management = screen.getByRole('list', { name: 'Gestión' });
    expect(
      within(management)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Usuarios', 'Sedes', 'Programas', 'Grupos musculares', 'Autorizaciones']);
    expect(screen.getByRole('list', { name: 'Análisis' })).toBeInTheDocument();
  });

  it('marks only the most specific entry as the current page', async () => {
    setChiefSession();
    renderLayout(<AppLayout />, '/routines/review');
    await waitForSession();

    const menu = screen.getByRole('navigation', { name: 'Navegación principal' });
    const current = within(menu)
      .getAllByRole('link')
      .filter((link) => link.getAttribute('aria-current') === 'page');
    expect(current.map((link) => link.textContent)).toEqual(['Revisión de rutinas']);
  });

  it('shows the breadcrumb of the current page in the top bar', async () => {
    setAdminSession();
    renderLayout(<AppLayout />, '/users');
    await waitForSession();

    const breadcrumb = screen.getByRole('navigation', { name: 'Ubicación' });
    expect(breadcrumb).toHaveTextContent('Gestión');
    expect(within(breadcrumb).getByText('Usuarios')).toHaveAttribute('aria-current', 'page');
  });

  it('shows the session email, role and a logout button in the user card', async () => {
    setAdminSession();
    renderLayout(<AppLayout />);
    await waitForSession();

    expect(screen.getByText('admin@forjafit.demo')).toBeInTheDocument();
    expect(screen.getByText('Administrador')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeInTheDocument();
  });

  it('names a trainer who can validate as room chief in the user card', async () => {
    setChiefSession();
    renderLayout(<AppLayout />);
    await waitForSession();

    expect(screen.getByText('Jefe de sala')).toBeInTheDocument();
  });

  it('has a settings gear in the top bar that links to Configuración', async () => {
    setClientSession();
    renderLayout(<AppLayout />);
    await waitForSession();

    const gear = screen.getByRole('link', { name: 'Configuración' });
    expect(gear).toHaveAttribute('href', '/settings');
    expect(gear).not.toHaveAttribute('aria-current');
  });

  it('highlights the gear and shows only the page name on Configuración', async () => {
    setClientSession();
    renderLayout(<AppLayout />, '/settings');
    await waitForSession();

    expect(screen.getByRole('link', { name: 'Configuración' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    const breadcrumb = screen.getByRole('navigation', { name: 'Ubicación' });
    expect(
      within(breadcrumb)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['Configuración']);
    // Not part of any menu group, so no menu entry is highlighted.
    const menu = screen.getByRole('navigation', { name: 'Navegación principal' });
    expect(
      within(menu)
        .getAllByRole('link')
        .filter((link) => link.getAttribute('aria-current') === 'page'),
    ).toEqual([]);
  });
});

describe('AppLayout - phone', () => {
  let restoreMatchMedia: () => void = () => undefined;

  beforeEach(() => {
    restoreMatchMedia = stubMatchMedia(true);
  });

  afterEach(() => {
    restoreMatchMedia();
  });

  it('shows the menu button and four tabs instead of the sidebar', async () => {
    setAdminSession();
    renderLayout(<AppLayout />, '/users');
    await waitForSession();

    expect(screen.getByRole('button', { name: 'Abrir menú' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(screen.queryByRole('navigation', { name: 'Ubicación' })).not.toBeInTheDocument();

    const tabs = within(screen.getByRole('navigation', { name: 'Accesos rápidos' })).getAllByRole(
      'link',
    );
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      'Inicio',
      'Usuarios',
      'Asignaciones',
      'Informes',
    ]);
    expect(tabs[1]).toHaveAttribute('aria-current', 'page');
  });

  it('opens the drawer with the full menu and the session card', async () => {
    setAdminSession();
    const user = userEvent.setup();
    renderLayout(<AppLayout />);
    await waitForSession();

    await user.click(screen.getByRole('button', { name: 'Abrir menú' }));

    const drawer = screen.getByRole('dialog', { name: 'Menú' });
    expect(within(drawer).getByRole('list', { name: 'Gestión' })).toBeInTheDocument();
    expect(within(drawer).getByText('Administrador')).toBeInTheDocument();
    expect(within(drawer).getByRole('button', { name: 'Cerrar sesión' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Abrir menú' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  it('closes the drawer with its close button', async () => {
    setAdminSession();
    const user = userEvent.setup();
    renderLayout(<AppLayout />);
    await waitForSession();

    await user.click(screen.getByRole('button', { name: 'Abrir menú' }));
    await user.click(screen.getByRole('button', { name: 'Cerrar menú' }));

    expect(screen.queryByRole('list', { name: 'Gestión' })).not.toBeInTheDocument();
  });

  it('has no gear on phones; Configuración is a drawer link that closes it', async () => {
    setClientSession();
    const user = userEvent.setup();
    renderLayout(<AppLayout />);
    await waitForSession();

    expect(screen.queryByRole('link', { name: 'Configuración' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Abrir menú' }));
    const link = within(screen.getByRole('dialog', { name: 'Menú' })).getByRole('link', {
      name: 'Configuración',
    });
    expect(link).toHaveAttribute('href', '/settings');

    await user.click(link);

    expect(screen.queryByRole('dialog', { name: 'Menú' })).not.toBeInTheDocument();
  });

  it('marks the drawer link as current on Configuración', async () => {
    setClientSession();
    const user = userEvent.setup();
    renderLayout(<AppLayout />, '/settings');
    await waitForSession();

    await user.click(screen.getByRole('button', { name: 'Abrir menú' }));

    expect(
      within(screen.getByRole('dialog', { name: 'Menú' })).getByRole('link', {
        name: 'Configuración',
      }),
    ).toHaveAttribute('aria-current', 'page');
  });

  it('closes the drawer after choosing a page', async () => {
    setAdminSession();
    const user = userEvent.setup();
    renderLayout(<AppLayout />);
    await waitForSession();

    await user.click(screen.getByRole('button', { name: 'Abrir menú' }));
    await user.click(
      within(screen.getByRole('list', { name: 'Gestión' })).getByRole('link', { name: 'Sedes' }),
    );

    expect(screen.queryByRole('list', { name: 'Gestión' })).not.toBeInTheDocument();
  });
});
