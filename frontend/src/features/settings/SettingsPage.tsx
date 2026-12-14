import { SettingsView } from './SettingsView';

/**
 * Container of the Configuración page (`/settings`), open to every signed-in user.
 *
 * @remarks
 * The only settings component that will read the session, the preferences and
 * the app info, and pass them to `SettingsView`.
 */
export function SettingsPage() {
  return <SettingsView />;
}
