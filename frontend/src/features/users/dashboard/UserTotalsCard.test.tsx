import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { renderWithQueryClient, screen, within } from '../../../test/test-utils';
import type { UserAccount } from '../../../shared/types/users';
import { usersApiMock } from '../api/usersApi.mock';
import { UserTotalsCard } from './UserTotalsCard';

const accounts: UserAccount[] = [
  {
    id: 1,
    name: 'Valeria Ortiz',
    email: 'admin@forjafit.cu',
    role: 'administrator',
    status: 'active',
  },
  { id: 2, name: 'Marcos García', email: 'marcos@forjafit.cu', role: 'trainer', status: 'active' },
  { id: 3, name: 'Ana Lorente', email: 'ana@forjafit.cu', role: 'client', status: 'active' },
  { id: 4, name: 'Rodrigo Ramos', email: 'rodrigo@forjafit.cu', role: 'client', status: 'active' },
  { id: 5, name: 'Sofía Herrera', email: 'baja@forjafit.cu', role: 'client', status: 'inactive' },
];

function renderCard() {
  return renderWithQueryClient(
    <MemoryRouter>
      <UserTotalsCard />
    </MemoryRouter>,
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('UserTotalsCard', () => {
  it('muestra las cuentas activas por rol y las desactivadas', async () => {
    vi.spyOn(usersApiMock, 'listUsers').mockResolvedValue({ ok: true, data: accounts });
    renderCard();

    expect(await screen.findByText('cuentas activas')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    const legend = within(screen.getByRole('list', { name: 'Cuentas activas por rol' }));
    expect(legend.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Administradores 1',
      'Entrenadores 1',
      'Clientes 2',
    ]);
    expect(screen.getByText('1 cuenta desactivada')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir a Usuarios' })).toHaveAttribute('href', '/users');
  });

  it('no menciona las desactivadas cuando no hay ninguna', async () => {
    vi.spyOn(usersApiMock, 'listUsers').mockResolvedValue({
      ok: true,
      data: accounts.filter((account) => account.status === 'active'),
    });
    renderCard();

    await screen.findByText('cuentas activas');
    expect(screen.queryByText(/desactivada/)).not.toBeInTheDocument();
  });

  it('muestra el error cuando la API responde con un fallo', async () => {
    vi.spyOn(usersApiMock, 'listUsers').mockResolvedValue({
      ok: false,
      error: { code: 'server', message: 'Error del servidor.' },
    });
    renderCard();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo cargar esta información.',
    );
  });
});
