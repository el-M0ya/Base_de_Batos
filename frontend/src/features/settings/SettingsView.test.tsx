import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { AuthenticatedUser, UserCapabilities, UserRole } from '../../shared/types/roles';
import { SettingsView, type PasswordChangeProps, type SettingsViewProps } from './SettingsView';

function userWith(
  role: UserRole,
  capabilities: UserCapabilities = { can_generate: false, can_validate: false },
): AuthenticatedUser {
  return { id: `user-${role}`, email: `${role}@forjafit.demo`, role, capabilities };
}

function passwordWith(changes: Partial<PasswordChangeProps> = {}): PasswordChangeProps {
  return {
    isDialogOpen: false,
    isSaving: false,
    error: null,
    isChanged: false,
    onOpen: vi.fn(),
    onClose: vi.fn(),
    onSubmit: vi.fn(),
    onDismissChanged: vi.fn(),
    ...changes,
  };
}

function renderView(props: Partial<SettingsViewProps> = {}) {
  const onTextSizeChange = vi.fn();
  const onLanguageChange = vi.fn();
  render(
    <SettingsView
      user={userWith('client')}
      password={passwordWith()}
      language="es"
      onLanguageChange={onLanguageChange}
      textSize="normal"
      onTextSizeChange={onTextSizeChange}
      version="1.2.3"
      isDemo
      isPhone={false}
      {...props}
    />,
  );
  return { onTextSizeChange, onLanguageChange };
}

describe('SettingsView', () => {
  it('shows the title and one labelled card per section', () => {
    renderView();

    expect(screen.getByRole('heading', { level: 1, name: 'Configuración' })).toBeInTheDocument();
    expect(screen.getByText('Tu cuenta y tus preferencias en este navegador')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Mi cuenta' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Seguridad' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Idioma' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Accesibilidad' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Acerca de' })).toBeInTheDocument();
  });
});

describe('SettingsView - Mi cuenta', () => {
  it('shows a client their email, green role and the administrator note', () => {
    renderView({ user: userWith('client') });

    const account = screen.getByRole('region', { name: 'Mi cuenta' });
    expect(within(account).getByText('client@forjafit.demo')).toBeInTheDocument();
    expect(within(account).getByText('Cliente')).toHaveClass('client');
    expect(
      within(account).getByText('Para cambiar tus datos, contacta con un administrador.'),
    ).toBeInTheDocument();
    expect(within(account).queryByRole('list')).not.toBeInTheDocument();
  });

  it('shows a room chief both routine capabilities as chips', () => {
    renderView({ user: userWith('trainer', { can_generate: true, can_validate: true }) });

    expect(screen.getByText('Jefe de sala')).toHaveClass('trainer');
    const chips = screen.getByRole('list', { name: 'Permisos de rutinas' });
    expect(
      within(chips)
        .getAllByRole('listitem')
        .map((chip) => chip.textContent),
    ).toEqual(['Puede generar rutinas', 'Puede validar rutinas']);
  });

  it('shows a trainer only the capabilities they have', () => {
    renderView({ user: userWith('trainer', { can_generate: true, can_validate: false }) });

    expect(screen.getByText('Entrenador')).toBeInTheDocument();
    const chips = screen.getByRole('list', { name: 'Permisos de rutinas' });
    expect(within(chips).getAllByRole('listitem')).toHaveLength(1);
    expect(within(chips).getByText('Puede generar rutinas')).toBeInTheDocument();
  });

  it('shows an administrator in bold violet, without chips, pointing to Usuarios', () => {
    renderView({ user: userWith('administrator') });

    expect(screen.getByText('Administrador')).toHaveClass('administrator');
    expect(screen.queryByRole('list', { name: 'Permisos de rutinas' })).not.toBeInTheDocument();
    expect(screen.getByText('Puedes cambiar tus datos en Usuarios.')).toBeInTheDocument();
    expect(
      screen.queryByText('Para cambiar tus datos, contacta con un administrador.'),
    ).not.toBeInTheDocument();
  });
});

describe('SettingsView - Seguridad', () => {
  it('shows the password rule and opens the dialog from its button', async () => {
    const user = userEvent.setup();
    const password = passwordWith();
    renderView({ password });

    const security = screen.getByRole('region', { name: 'Seguridad' });
    expect(within(security).getByText('Usa al menos 8 caracteres')).toBeInTheDocument();
    await user.click(within(security).getByRole('button', { name: 'Cambiar contraseña' }));

    expect(password.onOpen).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows the success message until it is dismissed', async () => {
    const user = userEvent.setup();
    const password = passwordWith({ isChanged: true });
    renderView({ password });

    expect(screen.getByRole('status')).toHaveTextContent('Contraseña actualizada');
    await user.click(screen.getByRole('button', { name: 'Descartar' }));

    expect(password.onDismissChanged).toHaveBeenCalledTimes(1);
  });

  it('shows the open dialog with the server error', () => {
    renderView({ password: passwordWith({ isDialogOpen: true, error: 'Algo falló.' }) });

    const dialog = screen.getByRole('dialog', { name: 'Cambiar contraseña' });
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Algo falló.');
    expect(within(dialog).getByLabelText('Contraseña actual')).toBeInTheDocument();
  });

  it('stretches the button on phones', () => {
    renderView({ isPhone: true });

    expect(screen.getByRole('button', { name: 'Cambiar contraseña' })).toHaveClass('fullWidth');
  });
});

describe('SettingsView - Idioma', () => {
  it('offers both languages, each named in itself, with the saved one checked', () => {
    renderView({ language: 'en' });

    const group = screen.getByRole('radiogroup', { name: 'Idioma de la interfaz' });
    expect(within(group).getByRole('radio', { name: 'English' })).toBeChecked();
    expect(within(group).getByRole('radio', { name: 'Español' })).not.toBeChecked();
    expect(within(group).getByText('English')).toHaveAttribute('lang', 'en');
    expect(screen.getByText('La página se recarga al cambiarlo.')).toBeInTheDocument();
  });

  it('reports the language the user picks', async () => {
    const user = userEvent.setup();
    const { onLanguageChange } = renderView({ language: 'es' });

    await user.click(screen.getByRole('radio', { name: 'English' }));

    expect(onLanguageChange).toHaveBeenCalledWith('en');
  });
});

describe('SettingsView - Accesibilidad', () => {
  it('offers the text size as a named radio group with the saved size checked', () => {
    renderView({ textSize: 'large' });

    const group = screen.getByRole('radiogroup', { name: 'Tamaño del texto' });
    expect(within(group).getByRole('radio', { name: 'Grande' })).toBeChecked();
    expect(within(group).getByRole('radio', { name: 'Normal' })).not.toBeChecked();
  });

  it('reports the size the user picks', async () => {
    const user = userEvent.setup();
    const { onTextSizeChange } = renderView({ textSize: 'normal' });

    await user.click(screen.getByRole('radio', { name: 'Grande' }));

    expect(onTextSizeChange).toHaveBeenCalledWith('large');
  });

  it('has no reduce motion switch', () => {
    renderView();

    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
  });
});

describe('SettingsView - Acerca de', () => {
  it('shows the version and the demo mode', () => {
    renderView({ version: '1.2.3', isDemo: true });

    const about = screen.getByRole('region', { name: 'Acerca de' });
    expect(within(about).getByText('Versión')).toBeInTheDocument();
    expect(within(about).getByText('1.2.3')).toBeInTheDocument();
    expect(within(about).getByText('Demostración')).toBeInTheDocument();
  });

  it('says it is connected to the server in real mode', () => {
    renderView({ isDemo: false });

    const about = screen.getByRole('region', { name: 'Acerca de' });
    expect(within(about).getByText('Conectado al servidor')).toBeInTheDocument();
    expect(within(about).queryByText('Demostración')).not.toBeInTheDocument();
  });
});
