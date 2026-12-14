import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { resetPreferencesStore } from '../../shared/preferences/preferencesStore';
import { stubMatchMedia } from '../../test/matchMedia';
import { act, renderWithProviders, screen } from '../../test/test-utils';
import { SettingsPage } from './SettingsPage';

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
  document.documentElement.removeAttribute('data-text-size');
});

describe('SettingsPage', () => {
  it('shows the signed-in account, the build version and the demo mode', async () => {
    renderWithProviders(<SettingsPage />);
    await waitForSession();

    expect(screen.getByText('chief@forjafit.demo')).toBeInTheDocument();
    expect(screen.getByText('Jefe de sala')).toBeInTheDocument();
    expect(__APP_VERSION__).toMatch(/^\d+\.\d+\.\d+/);
    expect(screen.getByText(__APP_VERSION__)).toBeInTheDocument();
    // Tests run without VITE_API_MODE=real, like the demo.
    expect(screen.getByText('Demostración')).toBeInTheDocument();
  });

  it('applies and remembers the text size the user picks', async () => {
    const { user } = renderWithProviders(<SettingsPage />);
    await waitForSession();

    await user.click(screen.getByRole('radio', { name: 'Grande' }));

    expect(screen.getByRole('radio', { name: 'Grande' })).toBeChecked();
    expect(document.documentElement).toHaveAttribute('data-text-size', 'large');
    expect(localStorage.getItem('forjafit:preferences')).toBe('{"textSize":"large"}');
  });

  it('starts from the text size saved in this browser', async () => {
    localStorage.setItem('forjafit:preferences', '{"textSize":"large"}');

    renderWithProviders(<SettingsPage />);
    await waitForSession();

    expect(screen.getByRole('radio', { name: 'Grande' })).toBeChecked();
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
    renderWithProviders(<SettingsPage />);
    await waitForSession();

    expect(screen.getByRole('radiogroup', { name: 'Tamaño del texto' })).toHaveClass('fullWidth');
  });
});
