import { describe, expect, it } from 'vitest';
import { renderWithProviders, screen, within } from '../../test/test-utils';
import { UsersContainer } from './UsersContainer';

// Real hooks against the in-memory users API, which answers after 400 ms.
const SLOW = { timeout: 3000 };

describe('UsersContainer: creating an account', () => {
  it('creates the account in a dialog, closes it and shows it in the list', async () => {
    const { user } = renderWithProviders(<UsersContainer />);
    await screen.findAllByRole('button', { name: /^Acciones de / }, SLOW);

    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    const dialog = await screen.findByRole('dialog', { name: 'Nueva cuenta' });
    await user.type(within(dialog).getByLabelText('Correo electrónico'), 'nuevo@forjafit.demo');
    await user.type(within(dialog).getByLabelText('Contraseña'), 'clave-segura-2026');
    await user.selectOptions(within(dialog).getByLabelText('Rol'), 'trainer');
    await user.click(within(dialog).getByRole('button', { name: 'Crear cuenta' }));

    expect(
      await screen.findByRole('button', { name: 'Acciones de nuevo@forjafit.demo' }, SLOW),
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('keeps the dialog open and shows the server error for a duplicate email', async () => {
    const { user } = renderWithProviders(<UsersContainer />);
    await screen.findAllByRole('button', { name: /^Acciones de / }, SLOW);

    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    const dialog = await screen.findByRole('dialog', { name: 'Nueva cuenta' });
    await user.type(within(dialog).getByLabelText('Correo electrónico'), 'admin@forjafit.demo');
    await user.type(within(dialog).getByLabelText('Contraseña'), 'clave-segura-2026');
    await user.selectOptions(within(dialog).getByLabelText('Rol'), 'trainer');
    await user.click(within(dialog).getByRole('button', { name: 'Crear cuenta' }));

    expect(
      await within(dialog).findByText(/Ya existe una cuenta con el correo/, {}, SLOW),
    ).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Nueva cuenta' })).toBeInTheDocument();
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
