import { useAuth } from '../../shared/auth/useAuth';
import { PHONE_MEDIA_QUERY, useMediaQuery } from '../../shared/hooks/useMediaQuery';
import { usePreferences } from '../../shared/preferences/usePreferences';
import { APP_VERSION, IS_DEMO_MODE } from './appInfo';
import { SettingsView } from './SettingsView';

/**
 * Container of the Configuración page (`/settings`), open to every signed-in user.
 *
 * @remarks
 * The only settings component with hooks: it reads the session, the
 * preferences of this browser and the screen size, and passes them to
 * `SettingsView` with the app info.
 */
export function SettingsPage() {
  const { user } = useAuth();
  const { preferences, updatePreferences } = usePreferences();
  const isPhone = useMediaQuery(PHONE_MEDIA_QUERY);
  if (user === null) return null;

  return (
    <SettingsView
      user={user}
      textSize={preferences.textSize}
      onTextSizeChange={(textSize) => updatePreferences({ textSize })}
      version={APP_VERSION}
      isDemo={IS_DEMO_MODE}
      isPhone={isPhone}
    />
  );
}
