import { beforeEach, describe, expect, it } from 'vitest';
import { renderWithProviders, screen, waitFor, within } from '../../test/test-utils';
import { resetUsersApiMock, usersApiMock } from './api/usersApi.mock';
import { UsersContainer } from './UsersContainer';

// Real hooks against the in-memory users API, which answers after 400 ms.
const SLOW = { timeout: 3000 };

beforeEach(() => {
  resetUsersApiMock();
});

describe('UsersContainer: creating an account', () => {
  it('creates the account in a dialog, closes it and shows it in the list', async () => {
    const { user } = renderWithProviders(<UsersContainer />);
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
    const { user } = renderWithProviders(<UsersContainer />);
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

  it('asks for the full name before sending anything', async () => {
    const { user } = renderWithProviders(<UsersContainer />);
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
    const { user } = renderWithProviders(<UsersContainer />);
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
    const { user } = renderWithProviders(<UsersContainer />);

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
    const { user } = renderWithProviders(<UsersContainer />);

    await user.click(
      await screen.findByRole('button', { name: 'Acciones de Rodrigo Ramos' }, SLOW),
    );
    await user.click(screen.getByRole('menuitem', { name: 'Editar' }));
    const dialog = await screen.findByRole('dialog', { name: 'Editar cuenta' });
    expect(within(dialog).getByLabelText('Edad')).toHaveValue(28);
    await user.clear(within(dialog).getByLabelText('Nombre completo'));
    await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }));

    expect(within(dialog).getByText('Escribe el nombre completo.')).toBeInTheDocument();
    expect(await storedName(4)).toBe('Rodrigo Ramos');
  });
});
