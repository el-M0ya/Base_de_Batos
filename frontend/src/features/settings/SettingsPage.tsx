import { useState } from 'react';
import { useAuth } from '../../shared/auth/useAuth';
import { PHONE_MEDIA_QUERY, useMediaQuery } from '../../shared/hooks/useMediaQuery';
import type { Language } from '../../shared/preferences/preferences';
import { usePreferences } from '../../shared/preferences/usePreferences';
import { reloadPage } from '../../shared/utils/reloadPage';
import { changePasswordErrorMessage } from './api/changePasswordErrorMessage';
import { useChangePassword, type ChangePasswordInput } from './api/useChangePassword';
import { APP_VERSION, IS_DEMO_MODE } from './appInfo';
import { SettingsView } from './SettingsView';

/**
 * Container of the Configuración page (`/settings`), open to every signed-in user.
 *
 * @remarks
 * The only settings component with hooks: it reads the session, the
 * preferences of this browser and the screen size, owns the "Cambiar
 * contraseña" dialog and its mutation, and passes everything to
 * `SettingsView` with the app info.
 *
 * After a successful change the dialog closes, a success message appears
 * under the password row and the user stays signed in (the token is still valid).
 *
 * Changing the language stores it and reloads the page: every screen reads
 * its texts once, when it loads (see `shared/i18n/locale.ts`).
 */
export function SettingsPage() {
  const { user } = useAuth();
  const { preferences, updatePreferences } = usePreferences();
  const isPhone = useMediaQuery(PHONE_MEDIA_QUERY);
  const changePassword = useChangePassword();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isPasswordChanged, setIsPasswordChanged] = useState(false);
  if (user === null) return null;

  /** Opens the dialog clean: no old error, no old success message. */
  function openDialog() {
    changePassword.reset();
    setIsPasswordChanged(false);
    setIsDialogOpen(true);
  }

  /** Closes the dialog, unless the change is still being saved. */
  function closeDialog() {
    if (changePassword.isPending) return;
    setIsDialogOpen(false);
  }

  /** Stores the new language and reloads the page so every text uses it. */
  function changeLanguage(language: Language) {
    if (language === preferences.language) return;
    updatePreferences({ language });
    reloadPage();
  }

  /** Sends the change; on success closes the dialog and shows the message. */
  function submit(input: ChangePasswordInput) {
    changePassword.mutate(input, {
      onSuccess: () => {
        setIsDialogOpen(false);
        setIsPasswordChanged(true);
      },
    });
  }

  return (
    <SettingsView
      user={user}
      password={{
        isDialogOpen,
        isSaving: changePassword.isPending,
        error: changePassword.isError ? changePasswordErrorMessage(changePassword.error) : null,
        isChanged: isPasswordChanged,
        onOpen: openDialog,
        onClose: closeDialog,
        onSubmit: submit,
        onDismissChanged: () => setIsPasswordChanged(false),
      }}
      language={preferences.language}
      onLanguageChange={changeLanguage}
      textSize={preferences.textSize}
      onTextSizeChange={(textSize) => updatePreferences({ textSize })}
      version={APP_VERSION}
      isDemo={IS_DEMO_MODE}
      isPhone={isPhone}
    />
  );
}
