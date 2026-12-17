import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithQueryClient, screen, waitFor, within } from '../../test/test-utils';
import { resetSiteApiMock } from '../../shared/api/siteApi.mock';
import { resetUsersApiMock, usersApiMock } from './api/usersApi.mock';
import { UsersContainer } from './UsersContainer';

// Real hooks against the in-memory users API, which answers after 400 ms.
const SLOW = { timeout: 3000 };

beforeEach(() => {
  resetUsersApiMock();
  resetSiteApiMock();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('UsersContainer: creating an account', () => {
  it('creates the account in a dialog, closes it and shows it in the list', async () => {
    const { user } = renderWithQueryClient(<UsersContainer />);
    await screen.findAllByRole('button', { name: /^Acciones de / }, SLOW);

    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    const dialog = await screen.findByRole('dialog', { name: 'Nueva cuenta' });
    await user.type(within(dialog).getByLabelText('Nombre completo'), 'Nuevo Entrenador');
    await user.type(within(dialog).getByLabelText('Correo electrónico'), 'nuevo@forjafit.demo');
    await user.type(within(dialog).getByLabelText('Contraseña'), 'clave-segura-2026');
    await user.selectOptions(within(dialog).getByLabelText('Rol'), 'trainer');
    await user.click(within(dialog).getByRole('button', { name: 'Crear cuenta' }));

    expect(
      await screen.findByRole('button', { name: 'Acciones de Nuevo Entrenador' }, SLOW),
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('keeps the dialog open and shows the server error for a duplicate email', async () => {
    const { user } = renderWithQueryClient(<UsersContainer />);
    await screen.findAllByRole('button', { name: /^Acciones de / }, SLOW);

    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    const dialog = await screen.findByRole('dialog', { name: 'Nueva cuenta' });
    await user.type(within(dialog).getByLabelText('Nombre completo'), 'Otra Administradora');
    await user.type(within(dialog).getByLabelText('Correo electrónico'), 'admin@forjafit.demo');
    await user.type(within(dialog).getByLabelText('Contraseña'), 'clave-segura-2026');
    await user.selectOptions(within(dialog).getByLabelText('Rol'), 'trainer');
    await user.click(within(dialog).getByRole('button', { name: 'Crear cuenta' }));

    expect(
      await within(dialog).findByText(/Ya existe una cuenta con el correo/, {}, SLOW),
    ).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Nueva cuenta' })).toBeInTheDocument();
  });

  it('creates a client in the site picked by name', async () => {
    const { user } = renderWithQueryClient(<UsersContainer />);
    await screen.findAllByRole('button', { name: /^Acciones de / }, SLOW);

    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    const dialog = await screen.findByRole('dialog', { name: 'Nueva cuenta' });
    await user.type(within(dialog).getByLabelText('Nombre completo'), 'Nueva Clienta');
    await user.type(within(dialog).getByLabelText('Correo electrónico'), 'nueva@forjafit.demo');
    await user.type(within(dialog).getByLabelText('Contraseña'), 'clave-segura-2026');
    await user.type(within(dialog).getByLabelText('Edad'), '30');
    const site = within(dialog).getByLabelText('Sede');
    await waitFor(() => expect(site).toBeEnabled());
    await user.selectOptions(site, 'Sede Miramar');
    await user.click(within(dialog).getByRole('button', { name: 'Crear cuenta' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument(), SLOW);
    const list = await usersApiMock.listUsers();
    const created = list.ok ? list.data.find((u) => u.email === 'nueva@forjafit.demo') : undefined;
    expect(created?.clientProfile).toEqual({ age: 30, idSite: 2 });
  });

  it('asks for a site before creating a client', async () => {
    const { user } = renderWithQueryClient(<UsersContainer />);
    await screen.findAllByRole('button', { name: /^Acciones de / }, SLOW);

    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    const dialog = await screen.findByRole('dialog', { name: 'Nueva cuenta' });
    await user.type(within(dialog).getByLabelText('Nombre completo'), 'Nueva Clienta');
    await user.type(within(dialog).getByLabelText('Correo electrónico'), 'nueva@forjafit.demo');
    await user.type(within(dialog).getByLabelText('Contraseña'), 'clave-segura-2026');
    await user.type(within(dialog).getByLabelText('Edad'), '30');
    await user.click(within(dialog).getByRole('button', { name: 'Crear cuenta' }));

    expect(within(dialog).getByText('Selecciona una sede.')).toBeInTheDocument();
  });

  it('asks for the full name before sending anything', async () => {
    const { user } = renderWithQueryClient(<UsersContainer />);
    await screen.findAllByRole('button', { name: /^Acciones de / }, SLOW);

    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    const dialog = await screen.findByRole('dialog', { name: 'Nueva cuenta' });
    await user.type(within(dialog).getByLabelText('Nombre completo'), '   ');
    await user.type(within(dialog).getByLabelText('Correo electrónico'), 'nuevo@forjafit.demo');
    await user.type(within(dialog).getByLabelText('Contraseña'), 'clave-segura-2026');
    await user.click(within(dialog).getByRole('button', { name: 'Crear cuenta' }));

    expect(within(dialog).getByText('Escribe el nombre completo.')).toBeInTheDocument();
    expect(within(dialog).getByLabelText('Nombre completo')).toHaveAttribute('maxlength', '150');
  });

  it('closes the dialog without creating anything on Cancelar', async () => {
    const { user } = renderWithQueryClient(<UsersContainer />);
    await screen.findAllByRole('button', { name: /^Acciones de / }, SLOW);

    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    const dialog = await screen.findByRole('dialog', { name: 'Nueva cuenta' });
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

/** Name stored in the demo data for an account. */
async function storedName(id: number): Promise<string | undefined> {
  const result = await usersApiMock.listUsers();
  return result.ok ? result.data.find((account) => account.id === id)?.name : undefined;
}

describe('UsersContainer: editing an account', () => {
  it('renames a trainer and changes the specialty from the "⋯" menu', async () => {
    const { user } = renderWithQueryClient(<UsersContainer />);

    await user.click(
      await screen.findByRole('button', { name: 'Acciones de Marcos García' }, SLOW),
    );
    await user.click(screen.getByRole('menuitem', { name: 'Editar' }));
    const dialog = await screen.findByRole('dialog', { name: 'Editar cuenta' });

    expect(within(dialog).getByText('trainer@forjafit.demo · Entrenador')).toBeInTheDocument();
    expect(within(dialog).queryByLabelText('Contraseña')).not.toBeInTheDocument();
    const name = within(dialog).getByLabelText('Nombre completo');
    expect(name).toHaveValue('Marcos García');
    expect(within(dialog).getByLabelText('Especialidad')).toHaveDisplayValue('Hipertrofia');

    await user.clear(name);
    await user.type(name, 'Marcos García Soto');
    await user.selectOptions(within(dialog).getByLabelText('Especialidad'), 'CARDIO');
    await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument(), SLOW);
    expect(await storedName(2)).toBe('Marcos García Soto');
    expect(await screen.findByText('Marcos García Soto', {}, SLOW)).toBeInTheDocument();
  });

  it('keeps the dialog open while the name is empty', async () => {
    const { user } = renderWithQueryClient(<UsersContainer />);

    await user.click(
      await screen.findByRole('button', { name: 'Acciones de Rodrigo Ramos' }, SLOW),
    );
    await user.click(screen.getByRole('menuitem', { name: 'Editar' }));
    const dialog = await screen.findByRole('dialog', { name: 'Editar cuenta' });
    expect(within(dialog).getByLabelText('Edad')).toHaveValue(28);
    expect(within(dialog).getByLabelText('Sede')).toHaveDisplayValue('Sede Vedado');
    await user.clear(within(dialog).getByLabelText('Nombre completo'));
    await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }));

    expect(within(dialog).getByText('Escribe el nombre completo.')).toBeInTheDocument();
    expect(await storedName(4)).toBe('Rodrigo Ramos');
  });
});

describe('UsersContainer: resetting a password', () => {
  it('checks both fields, sends only the new password and confirms it', async () => {
    const update = vi.spyOn(usersApiMock, 'updateUser');
    const { user } = renderWithQueryClient(<UsersContainer />);

    await user.click(
      await screen.findByRole('button', { name: 'Acciones de Marcos García' }, SLOW),
    );
    await user.click(screen.getByRole('menuitem', { name: 'Restablecer contraseña' }));
    const dialog = await screen.findByRole('dialog', { name: 'Restablecer contraseña' });
    expect(within(dialog).getByText('Marcos García · trainer@forjafit.demo')).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText('Nueva contraseña'), 'nueva-clave-2026');
    await user.type(within(dialog).getByLabelText('Repite la nueva contraseña'), 'otra-clave');
    await user.click(within(dialog).getByRole('button', { name: 'Guardar contraseña' }));
    expect(within(dialog).getByText('Las contraseñas no coinciden.')).toBeInTheDocument();
    expect(update).not.toHaveBeenCalled();

    await user.clear(within(dialog).getByLabelText('Repite la nueva contraseña'));
    await user.type(
      within(dialog).getByLabelText('Repite la nueva contraseña'),
      'nueva-clave-2026',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Guardar contraseña' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument(), SLOW);
    expect(update).toHaveBeenCalledWith(2, { password: 'nueva-clave-2026' });
    expect(screen.getByRole('status')).toHaveTextContent(
      'Contraseña de Marcos García actualizada. Comunícasela por un medio seguro.',
    );
  });
});

describe('UsersContainer: reactivating an account', () => {
  it('reactivates an inactive account from its "⋯" menu and confirms it', async () => {
    const { user } = renderWithQueryClient(<UsersContainer />);

    await user.click(
      await screen.findByRole('button', { name: 'Acciones de Sofía Herrera' }, SLOW),
    );
    await user.click(screen.getByRole('menuitem', { name: 'Reactivar' }));

    expect(
      await screen.findByText('Se reactivó la cuenta de Sofía Herrera.', {}, SLOW),
    ).toBeInTheDocument();
    const list = await usersApiMock.listUsers();
    expect(list.ok && list.data.find((u) => u.id === 5)?.status).toBe('active');
  });
});
