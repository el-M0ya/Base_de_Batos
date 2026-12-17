import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders, screen, within } from '../../test/test-utils';
import type { UserAccount } from '../../shared/types/users';
import { UsersView, type UsersViewProps } from './UsersView';

const users: UserAccount[] = [
  { id: 1, name: 'Ana Lorente', email: 'ana@x.demo', role: 'trainer', status: 'active' },
  { id: 2, name: 'Luis Pardo', email: 'luis@x.demo', role: 'client', status: 'inactive' },
];

/** Renders the view with the two accounts and spies for the actions. */
function renderView(props: Partial<UsersViewProps> = {}) {
  const onEdit = vi.fn();
  const onResetPassword = vi.fn();
  const onDeactivate = vi.fn();
  const onReactivate = vi.fn();
  const onCreate = vi.fn();
  const result = renderWithProviders(
    <UsersView
      users={users}
      loading={false}
      error={null}
      notice={null}
      onDismissNotice={vi.fn()}
      onReload={vi.fn()}
      onEdit={onEdit}
      onResetPassword={onResetPassword}
      onDeactivate={onDeactivate}
      onReactivate={onReactivate}
      onCreate={onCreate}
      {...props}
    />,
  );
  return { onEdit, onResetPassword, onDeactivate, onReactivate, onCreate, ...result };
}

/** The card (list item) that shows the account with this name. */
function cardOf(name: string): HTMLElement {
  const card = screen.getByText(name).closest('li');
  if (!card) throw new Error(`No card for ${name}`);
  return card;
}

describe('UsersView: header', () => {
  it('shows the admin header and opens the create form from "Crear cuenta"', async () => {
    const { user, onCreate } = renderView();

    expect(screen.getByText('Administración')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Usuarios' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(onCreate).toHaveBeenCalledTimes(1);
  });
});

describe('UsersView: account cards', () => {
  it('shows one card per account, sorted by name, and never a table', () => {
    renderView();

    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    const list = screen.getByRole('list', { name: 'Cuentas' });
    const cards = within(list).getAllByRole('listitem');
    expect(cards).toHaveLength(2);
    expect(cards[0]).toHaveTextContent('Ana Lorente');
    expect(cards[0]).toHaveTextContent('ana@x.demo');
    expect(cards[0]).toHaveTextContent('Entrenador');
    expect(screen.getByText('2 cuentas')).toBeInTheDocument();
  });

  it('shows the name as the main text with the email under it', () => {
    renderView();

    const name = screen.getByText('Ana Lorente');
    expect(name).toHaveClass('title');
    expect(name.nextElementSibling).toHaveTextContent('ana@x.demo');
  });

  it('writes each role after its colored icon, like the dashboard', () => {
    renderView();

    const trainer = screen.getByText('Entrenador');
    expect(trainer).toHaveClass('role');
    expect(trainer.querySelector('svg')).toHaveClass('roleIcon', 'trainer');
    expect(trainer.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('Cliente').querySelector('svg')).toHaveClass('client');
  });

  it('marks only deactivated accounts with an "Inactiva" badge', () => {
    renderView();

    const cards = within(screen.getByRole('list', { name: 'Cuentas' })).getAllByRole('listitem');
    expect(cards[0]).not.toHaveTextContent('Inactiva');
    expect(cards[1]).toHaveTextContent('Inactiva');
  });

  it('shows a spinner on the first load and a message when there are no accounts', () => {
    const { rerender } = renderView({ users: [], loading: true });
    expect(screen.getByText('Cargando cuentas…')).toBeInTheDocument();

    rerender(
      <UsersView
        users={[]}
        loading={false}
        error={null}
        notice={null}
        onDismissNotice={vi.fn()}
        onReload={vi.fn()}
        onEdit={vi.fn()}
        onResetPassword={vi.fn()}
        onDeactivate={vi.fn()}
        onReactivate={vi.fn()}
        onCreate={vi.fn()}
      />,
    );
    expect(screen.getByText('Todavía no hay cuentas')).toBeInTheDocument();
  });
});

describe('UsersView: card actions', () => {
  it('puts the "⋯" menu of each account on its card', () => {
    renderView();

    expect(
      within(cardOf('Ana Lorente')).getByRole('button', { name: 'Acciones de Ana Lorente' }),
    ).toBeInTheDocument();
    expect(
      within(cardOf('Luis Pardo')).getByRole('button', { name: 'Acciones de Luis Pardo' }),
    ).toBeInTheDocument();
  });

  it('edits and deactivates an active account from its "⋯" menu', async () => {
    const { user, onEdit, onDeactivate } = renderView();

    await user.click(screen.getByRole('button', { name: 'Acciones de Ana Lorente' }));
    await user.click(screen.getByRole('menuitem', { name: 'Editar' }));
    expect(onEdit).toHaveBeenCalledWith(users[0]);

    await user.click(screen.getByRole('button', { name: 'Acciones de Ana Lorente' }));
    await user.click(screen.getByRole('menuitem', { name: 'Desactivar' }));
    expect(onDeactivate).toHaveBeenCalledWith(users[0]);
  });

  it('offers Editar and Reactivar for an inactive account', async () => {
    const { user, onEdit, onReactivate } = renderView();

    await user.click(screen.getByRole('button', { name: 'Acciones de Luis Pardo' }));

    expect(screen.queryByRole('menuitem', { name: 'Desactivar' })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('menuitem', { name: 'Restablecer contraseña' }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('menuitem', { name: 'Editar' }));
    expect(onEdit).toHaveBeenCalledWith(users[1]);

    await user.click(screen.getByRole('button', { name: 'Acciones de Luis Pardo' }));
    await user.click(screen.getByRole('menuitem', { name: 'Reactivar' }));
    expect(onReactivate).toHaveBeenCalledWith(users[1]);
  });

  it('does not offer Reactivar for an active account', async () => {
    const { user } = renderView();

    await user.click(screen.getByRole('button', { name: 'Acciones de Ana Lorente' }));

    expect(screen.queryByRole('menuitem', { name: 'Reactivar' })).not.toBeInTheDocument();
  });

  it('opens the password reset of an active account and shows its confirmation', async () => {
    const { user, onResetPassword } = renderView({ notice: 'Contraseña actualizada.' });

    await user.click(screen.getByRole('button', { name: 'Acciones de Ana Lorente' }));
    await user.click(screen.getByRole('menuitem', { name: 'Restablecer contraseña' }));

    expect(onResetPassword).toHaveBeenCalledWith(users[0]);
    expect(screen.getByRole('status')).toHaveTextContent('Contraseña actualizada.');
  });
});
