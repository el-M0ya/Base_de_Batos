# Settings page (Configuración)

The page where every signed-in user sees their account, changes their password, picks the language and the text size of this browser and checks the app version. It follows the Stitch prototypes in `frontend_models/settings/` (desktop, phone and the change password dialog).

**Status:** works end to end in mock mode (`VITE_API_MODE=mock` or unset).

**Backend status:** the change password endpoint (`POST /api/v1/auth/change-password`, section 4) does not exist in the backend yet; it is requested in backend issue #219. In real mode the dialog fails with "El servidor todavía no permite cambiar la contraseña." until it lands. Everything else on the page works in both modes.

## 1. Where it is

- Route `/settings`, label "Configuración", for every role. It is declared in `app/routes.tsx` with `hideInMenu` and no menu group, so it is not in the sidebar, the drawer menu or the bottom tabs. The breadcrumb shows only "Configuración".
- **Desktop:** the gear button on the right of the top bar (`TopBar`), highlighted and marked `aria-current="page"` on `/settings`. The notifications bell will go before it.
- **Phones:** no top bar icons; a "Configuración" link sits in the drawer, just above the session card.

## 2. Sections

One column of cards, at most 45rem (720px) wide.

| Card              | Content                                                                                                                                                                                                                                                                                                                        |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Mi cuenta**     | Read only, from the session: avatar, email and the role in its color (shared `RoleName`, same as the sidebar card). Trainers also get green chips "Puede generar rutinas" / "Puede validar rutinas". Note: "Para cambiar tus datos, contacta con un administrador." (administrators: "Puedes cambiar tus datos en Usuarios."). |
| **Seguridad**     | "Contraseña" with "Usa al menos 8 caracteres" and the "Cambiar contraseña" button, which opens the dialog (section 3).                                                                                                                                                                                                         |
| **Idioma**        | "Idioma de la interfaz": Español or English, each named in its own language (section 5). Picking the other one stores it and reloads the page.                                                                                                                                                                                 |
| **Accesibilidad** | "Tamaño del texto": Normal or Grande (section 5).                                                                                                                                                                                                                                                                              |
| **Acerca de**     | "Versión", from `frontend/package.json`, injected at build time (`__APP_VERSION__`, Vite `define`), and "Modo": "Demostración" unless `VITE_API_MODE=real`, then "Conectado al servidor".                                                                                                                                      |

Changes from the prototypes, on purpose:

- No "Reducir animaciones" switch: the app has few, short animations, and the system setting (`prefers-reduced-motion`) already turns them all off through the global rule in `global.css`. A switch would barely change anything visible.
- No "Restablecer datos de demostración" button and no note about resetting data: mock data lives in memory, so a reload already resets it.
- Cards use the app's rounded card radius (`--radius-xl`); the desktop prototype had square corners.
- "Ajustes" in the phone bottom bar keeps its sliders icon; the gear means settings only.

## 3. Change password

1. "Cambiar contraseña" opens the shared `Modal` with three password fields, each with the show/hide button of `TextField`: Contraseña actual, Nueva contraseña (hint "Usa al menos 8 caracteres") and Repetir nueva contraseña.
2. Before sending, the form checks (`changePasswordValidation.ts`): every field filled, a new password of 8 to 256 characters that differs from the current one, and the repeat matches. Passwords are never trimmed.
3. On success the dialog closes, a "Contraseña actualizada" message appears under the password row and the user stays signed in (the token is still valid).
4. Server errors appear inside the dialog, which stays open.

The dialog does not close on a click outside (typed passwords are not lost by accident) and fills the screen on phones. When it closes, the native `<dialog>` returns the focus to "Cambiar contraseña" (checked in Chrome).

| Case                                                         | Status / code                  | Message                                                                                         |
| ------------------------------------------------------------ | ------------------------------ | ----------------------------------------------------------------------------------------------- |
| Wrong current password                                       | 400 `INVALID_CURRENT_PASSWORD` | La contraseña actual no es correcta.                                                            |
| New password too short, too long or equal to the current one | 422 `INVALID_INPUT`            | La nueva contraseña no es válida: usa entre 8 y 256 caracteres y que sea distinta de la actual. |
| Endpoint missing (backend not updated yet)                   | 404 / 405                      | El servidor todavía no permite cambiar la contraseña.                                           |
| No connection                                                | network error                  | The shared network error message.                                                               |
| Anything else                                                | —                              | No se pudo cambiar la contraseña. Inténtalo de nuevo.                                           |

The code wins over the status (`changePasswordErrorMessage.ts`).

## 4. Change password contract

`POST /api/v1/auth/change-password`, for any authenticated user; it acts on the session's own account.

```json
{ "current_password": "string", "new_password": "string" }
```

- **204 No Content** on success; the token stays valid.
- **400** `INVALID_CURRENT_PASSWORD` when the current password is wrong. Deliberately not 401: `httpClient` logs the user out on any 401 sent with a token.
- **422** `INVALID_INPUT` when the new password has fewer than 8 or more than 256 characters, or equals the current one.
- **401** when the token is missing or invalid, as everywhere.

The frontend side is `AuthApi.changePassword(token, currentPassword, newPassword)` in `shared/auth/authApi.ts` (real) and `authApi.mock.ts` (mock). The mock checks the current password against the demo account and changes it in memory; a reload restores the demo passwords. The rules (8, 256) and the error codes live in `shared/auth/passwordRules.ts`, shared by the form, the error messages and the mock.

## 5. Language, text size and where preferences are stored

"Grande" raises the root font size to 112.5% (18px with the browser default). Every size in the app is in `rem`, so the whole layout scales; media queries in `rem` still use the browser's size, so the phone breakpoint does not move. Checked at 1280px and 390px wide: nothing overflows.

The language changes every text, date and number format and `<html lang>`. Screens read their texts once, when they load, so the page reloads after the change instead of re-rendering (see `ui-text-guidelines.md`, section 8).

The preferences live in `shared/preferences/` (in `shared/` because startup needs them):

| File                  | Job                                                                                                          |
| --------------------- | ------------------------------------------------------------------------------------------------------------ |
| `preferences.ts`      | Pure helpers: parse, read and write the stored values, apply them to `<html>` (`data-text-size`, `lang`).    |
| `preferencesStore.ts` | The current value in memory; `start()` runs in `main.tsx` before the first render, so there is no size jump. |
| `usePreferences.ts`   | Hook for the page (`useSyncExternalStore`).                                                                  |

They are stored per browser in `localStorage` under `forjafit:preferences`. This does not break the E3-06 rule "localStorage is never used": that rule is about the session token, which must not outlive the tab (it stays in `sessionStorage`). A text size or a language is harmless if someone else reads it, and it should survive closing the browser. Every storage access is wrapped in try/catch: when storage is blocked, the change still applies to the open page and is just not remembered.

## 6. Pieces

`SettingsPage` is the container (the only piece with hooks); the rest of `features/settings/` is presentational or pure.

| Piece             | File                                                                                           | Job                                                                                                                              |
| ----------------- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Container         | `SettingsPage.tsx`                                                                             | Session, preferences, screen size, dialog state and the change password mutation.                                                |
| View              | `SettingsView.tsx`                                                                             | Title, the five cards and the dialog.                                                                                            |
| Card / row        | `SettingsCard.tsx`, `SettingsRow.tsx`                                                          | Labelled `section` with an `h2`; label on the left, control on the right (stacked on phones).                                    |
| Sections          | `AccountSection`, `SecuritySection`, `LanguageSection`, `AccessibilitySection`, `AboutSection` | One per card.                                                                                                                    |
| Segmented control | `SegmentedControl.tsx`                                                                         | Native radio buttons styled as a segmented control (`radiogroup`, arrow keys for free); used for the language and the text size. |
| Dialog            | `ChangePasswordDialog.tsx`, `ChangePasswordForm.tsx`                                           | Modal + the three fields; the form keeps its values and starts empty each time it opens.                                         |
| Form checks       | `changePasswordValidation.ts`                                                                  | Pure checks before sending.                                                                                                      |
| API               | `api/useChangePassword.ts`, `api/changePasswordErrorMessage.ts`                                | TanStack mutation and the message per error.                                                                                     |
| App info          | `appInfo.ts`                                                                                   | `APP_VERSION` and `IS_DEMO_MODE`.                                                                                                |

## 7. Phone layout

The same cards as on desktop (CSS plus `isPhone` from `useMediaQuery(PHONE_MEDIA_QUERY)`): the "Cambiar contraseña" button and the language and text size controls go under their label at full width, rows are at least 48px tall, and the dialog fills the screen with full-width buttons.

## 8. Trying it

`npm run dev` with `VITE_API_MODE=mock` (or unset) and log in with a demo account of `docs/frontend/dashboard.md` (for example `chief@forjafit.demo` / `chief2026`). Open the gear (desktop) or the drawer link (phone). After changing the password, log out and back in with the new one; a reload restores `chief2026`.

## 9. Open points

- **Backend:** implement the endpoint of section 4 (#219).
