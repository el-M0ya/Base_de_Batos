import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { authApiMock, resetAuthApiMock } from '../../shared/auth/authApi.mock';
import { resetPreferencesStore } from '../../shared/preferences/preferencesStore';
import { stubMatchMedia } from '../../test/matchMedia';
import { act, renderWithQueryClient, screen, within } from '../../test/test-utils';
import { reloadPage } from '../../shared/utils/reloadPage';
import { SettingsPage } from './SettingsPage';

vi.mock('../../shared/utils/reloadPage', () => ({ reloadPage: vi.fn() }));

/** Signs in the room chief demo account, as a page reload would find it. */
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

/** Lets the provider finish checking the stored session with the mock API. */
async function waitForSession() {
  await act(() => new Promise((resolve) => setTimeout(resolve, 600)));
}

beforeEach(() => {
  sessionStorage.clear();
  setChiefSession();
});

afterEach(() => {
  localStorage.clear();
  resetPreferencesStore();
  resetAuthApiMock();
  vi.mocked(reloadPage).mockClear();
  document.documentElement.removeAttribute('data-text-size');
  document.documentElement.setAttribute('lang', 'es');
});

describe('SettingsPage', () => {
  it('shows the signed-in account, the build version and the demo mode', async () => {
    renderWithQueryClient(<SettingsPage />);
    await waitForSession();

    expect(screen.getByText('chief@forjafit.demo')).toBeInTheDocument();
    expect(screen.getByText('Jefe de sala')).toBeInTheDocument();
    expect(__APP_VERSION__).toMatch(/^\d+\.\d+\.\d+/);
    expect(screen.getByText(__APP_VERSION__)).toBeInTheDocument();
    // Tests run without VITE_API_MODE=real, like the demo.
    expect(screen.getByText('Demostración')).toBeInTheDocument();
  });

  it('applies and remembers the text size the user picks', async () => {
    const { user } = renderWithQueryClient(<SettingsPage />);
    await waitForSession();

    await user.click(screen.getByRole('radio', { name: 'Grande' }));

    expect(screen.getByRole('radio', { name: 'Grande' })).toBeChecked();
    expect(document.documentElement).toHaveAttribute('data-text-size', 'large');
    expect(localStorage.getItem('forjafit:preferences')).toBe(
      '{"textSize":"large","language":"es"}',
    );
  });

  it('stores the language the user picks and reloads the page', async () => {
    const { user } = renderWithQueryClient(<SettingsPage />);
    await waitForSession();

    await user.click(screen.getByRole('radio', { name: 'English' }));

    expect(localStorage.getItem('forjafit:preferences')).toBe(
      '{"textSize":"normal","language":"en"}',
    );
    expect(document.documentElement).toHaveAttribute('lang', 'en');
    expect(reloadPage).toHaveBeenCalledTimes(1);
  });

  it('does not reload when the current language is picked again', async () => {
    const { user } = renderWithQueryClient(<SettingsPage />);
    await waitForSession();

    await user.click(screen.getByRole('radio', { name: 'Español' }));

    expect(reloadPage).not.toHaveBeenCalled();
  });

  it('starts from the text size saved in this browser', async () => {
    localStorage.setItem('forjafit:preferences', '{"textSize":"large"}');

    renderWithQueryClient(<SettingsPage />);
    await waitForSession();

    expect(screen.getByRole('radio', { name: 'Grande' })).toBeChecked();
  });
});

describe('SettingsPage - change password', () => {
  /** Opens the dialog and returns it. */
  async function openDialog(user: ReturnType<typeof renderWithQueryClient>['user']) {
    await user.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));
    return screen.getByRole('dialog', { name: 'Cambiar contraseña' });
  }

  it('checks the fields before sending anything', async () => {
    const { user } = renderWithQueryClient(<SettingsPage />);
    await waitForSession();
    const dialog = await openDialog(user);

    await user.type(within(dialog).getByLabelText('Contraseña actual'), 'chief2026');
    await user.type(within(dialog).getByLabelText('Nueva contraseña'), 'nueva-clave');
    await user.type(within(dialog).getByLabelText('Repetir nueva contraseña'), 'otra-clave');
    await user.click(within(dialog).getByRole('button', { name: 'Guardar contraseña' }));

    expect(within(dialog).getByText('Las contraseñas no coinciden.')).toBeInTheDocument();
    expect(within(dialog).getByLabelText('Repetir nueva contraseña')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
  });

  it('keeps the dialog open and explains a wrong current password', async () => {
    const { user } = renderWithQueryClient(<SettingsPage />);
    await waitForSession();
    const dialog = await openDialog(user);

    await user.type(within(dialog).getByLabelText('Contraseña actual'), 'equivocada');
    await user.type(within(dialog).getByLabelText('Nueva contraseña'), 'nueva-clave');
    await user.type(within(dialog).getByLabelText('Repetir nueva contraseña'), 'nueva-clave');
    await user.click(within(dialog).getByRole('button', { name: 'Guardar contraseña' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'La contraseña actual no es correcta.',
    );
    expect(screen.getByRole('dialog', { name: 'Cambiar contraseña' })).toBeInTheDocument();
  });

  it('changes the password, closes the dialog and keeps the user signed in', async () => {
    const { user } = renderWithQueryClient(<SettingsPage />);
    await waitForSession();
    const dialog = await openDialog(user);

    await user.type(within(dialog).getByLabelText('Contraseña actual'), 'chief2026');
    await user.type(within(dialog).getByLabelText('Nueva contraseña'), 'nueva-clave');
    await user.type(within(dialog).getByLabelText('Repetir nueva contraseña'), 'nueva-clave');
    await user.click(within(dialog).getByRole('button', { name: 'Guardar contraseña' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Contraseña actualizada');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('chief@forjafit.demo')).toBeInTheDocument();
    expect(sessionStorage.getItem('forjafit:token')).toBe('demo:chief@forjafit.demo');
    await expect(authApiMock.login('chief@forjafit.demo', 'nueva-clave')).resolves.toBeDefined();
  });

  it('opens clean again after cancelling', async () => {
    const { user } = renderWithQueryClient(<SettingsPage />);
    await waitForSession();
    let dialog = await openDialog(user);
    await user.type(within(dialog).getByLabelText('Contraseña actual'), 'algo');

    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    dialog = await openDialog(user);

    expect(within(dialog).getByLabelText('Contraseña actual')).toHaveValue('');
  });
});

describe('SettingsPage - phone', () => {
  let restoreMatchMedia: () => void = () => undefined;

  beforeEach(() => {
    restoreMatchMedia = stubMatchMedia(true);
  });

  afterEach(() => {
    restoreMatchMedia();
  });

  it('stretches the text size control under its label', async () => {
    renderWithQueryClient(<SettingsPage />);
    await waitForSession();

    expect(screen.getByRole('radiogroup', { name: 'Tamaño del texto' })).toHaveClass('fullWidth');
  });
});
