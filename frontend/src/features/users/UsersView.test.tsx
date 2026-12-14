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
      onCreate={onCreate}
      {...props}
    />,
  );
  return { onEdit, onResetPassword, onDeactivate, onCreate, ...result };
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

describe('UsersView: row actions', () => {
  it('lists each account once, with its actions inside the table', () => {
    renderView();

    expect(screen.getAllByText('Ana Lorente')).toHaveLength(1);
    const table = screen.getByRole('table');
    expect(
      within(table).getByRole('button', { name: 'Acciones de Ana Lorente' }),
    ).toBeInTheDocument();
    expect(
      within(table).getByRole('button', { name: 'Acciones de Luis Pardo' }),
    ).toBeInTheDocument();
  });

  it('edits and deactivates an active account from its "⋯" menu', async () => {
    const { user, onEdit, onDeactivate } = renderView();

    await user.click(screen.getByRole('button', { name: 'Acciones de Ana Lorente' }));
    await user.click(screen.getByRole('menuitem', { name: 'Editar' }));
    expect(onEdit).toHaveBeenCalledWith(users[0]);

    await user.click(screen.getByRole('button', { name: 'Acciones de Ana Lorente' }));
    await user.click(screen.getByRole('menuitem', { name: 'Desactivar' }));
    expect(onDeactivate).toHaveBeenCalledWith(1);
  });

  it('only offers Editar for an inactive account', async () => {
    const { user } = renderView();

    await user.click(screen.getByRole('button', { name: 'Acciones de Luis Pardo' }));

    expect(screen.getByRole('menuitem', { name: 'Editar' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Desactivar' })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('menuitem', { name: 'Restablecer contraseña' }),
    ).not.toBeInTheDocument();
  });

  it('opens the password reset of an active account and shows its confirmation', async () => {
    const { user, onResetPassword } = renderView({ notice: 'Contraseña actualizada.' });

    await user.click(screen.getByRole('button', { name: 'Acciones de Ana Lorente' }));
    await user.click(screen.getByRole('menuitem', { name: 'Restablecer contraseña' }));

    expect(onResetPassword).toHaveBeenCalledWith(users[0]);
    expect(screen.getByRole('status')).toHaveTextContent('Contraseña actualizada.');
  });
});

describe('UsersView: account column', () => {
  it('shows the name as the main text with the email under it', () => {
    renderView();

    const table = screen.getByRole('table');
    const name = within(table).getByText('Ana Lorente');
    expect(name).toHaveClass('accountName');
    expect(name.nextElementSibling).toHaveTextContent('ana@x.demo');
    expect(within(table).getByRole('columnheader', { name: /Nombre/ })).toBeInTheDocument();
    expect(within(table).queryByRole('columnheader', { name: /Correo/ })).not.toBeInTheDocument();
  });
});

describe('UsersView: role column', () => {
  it('writes each role after its colored icon, like the dashboard', () => {
    renderView();

    const table = screen.getByRole('table');
    const trainer = within(table).getByText('Entrenador');
    expect(trainer).toHaveClass('role');
    expect(trainer.querySelector('svg')).toHaveClass('roleIcon', 'trainer');
    expect(trainer.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(within(table).getByText('Cliente').querySelector('svg')).toHaveClass('client');
  });
});
