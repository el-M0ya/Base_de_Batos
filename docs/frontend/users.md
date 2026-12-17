# Usuarios (`/users`, administrators)

Administrators create accounts, edit them, reset passwords and deactivate them. Every account has a full name, shown instead of the email.

**Status:** works end to end in mock mode (`VITE_API_MODE=mock` or unset) and against the backend (`/api/v1/users`, administrators only).

## 1. The list

- One card per account, one below the other, on every screen size (no table). Each card has:
  - an avatar, the **name** with the email under it in grey, and the "⋯" menu on the right;
  - the role with its colored icon (`UserRoleLabel`, same colors as the Inicio chip), plus an "Inactiva" badge only on deactivated accounts. Active is the normal case, so it has no badge.
- Above the cards, the count ("12 cuentas"). Cards are sorted by name in Spanish order, ignoring case and accents.
- The first load shows "Cargando cuentas…"; with no accounts, "Todavía no hay cuentas". Later reloads keep the cards on screen.
- The "⋯" menu is labelled with the account's name ("Acciones de Ana Lorente"):
  - **Editar**: always available;
  - **Restablecer contraseña** and **Desactivar** (danger tone, asks for confirmation): only while the account is active;
  - **Reactivar**: only while the account is inactive. It undoes nothing, so it runs at once without a confirmation and a green notice confirms it ("Se reactivó la cuenta de …"). An inactive account cannot sign in, so it offers no password reset until it is reactivated.

## 2. Crear cuenta and Editar

Both open the same form in a dialog (`UserFormView`). Validation is pure (`userForm.ts`) and runs before any request; the server's errors appear in the dialog, which stays open.

| Field           | Create   | Edit                       | Rules                                                                          |
| --------------- | -------- | -------------------------- | ------------------------------------------------------------------------------ |
| Nombre completo | Yes      | Yes                        | Required after trimming, up to 150 characters (`app_user.name VARCHAR(150)`).  |
| Correo          | Yes      | Shown, read-only           | Required, email format; sent trimmed and in lowercase.                         |
| Contraseña      | Yes      | No (use the reset, sec. 3) | 8 to 256 characters (`shared/auth/passwordRules.ts`).                          |
| Rol             | Yes      | Shown, read-only           | Administrador, Entrenador or Cliente.                                          |
| Especialidad    | Trainers | Trainers                   | General, Hipertrofia, Cardio, Rehabilitación or Funcional; General by default. |
| Edad            | Clients  | Clients                    | Whole number from 14 to 100.                                                   |
| Sede            | Clients  | Clients                    | A select with the site **names** (`useSites`); the id is sent, never typed.    |

- In edit mode the dialog shows "email · role" in grey under its title, and only the fields that changed are sent. If nothing changed, it closes without a request.
- `ROUTINE_EDITOR` is a backend specialty that is not offered in the select. An account that already has it keeps it, and the select shows it.
- If a client's site no longer exists, the select keeps the option "Sede #id" so the form does not silently change the site.
- While the sites load, or when there are none, the select is disabled. If they fail to load, it shows the error, and a new client cannot be saved without a site.

## 3. Restablecer contraseña

For a user who forgot their password. The administrator types the new password twice (`resetPasswordForm.ts`: same 8–256 rule, both must match) and the frontend sends only `{ password }` with `PATCH /users/{id}`. A green notice on the page confirms it ("Contraseña de Ana Lorente actualizada. Comunícasela por un medio seguro."). The administrator gives the new password to the user.

There is no "change it at the next sign-in" flag: the backend has no such field.

## 4. Code

| Piece          | File                                                                          | Job                                                                            |
| -------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Page container | `UsersContainer.tsx`                                                          | `useUsers`; owns the three dialogs (create, edit, reset) and the notice.       |
| Page view      | `UsersView.tsx`                                                               | Header, error and notice alerts, the card list.                                |
| Cards          | `UserCardList.tsx`                                                            | Count, sorting, loading and empty states, one card per account.                |
| "⋯" menu       | `UserActions.tsx`                                                             | Editar, Restablecer contraseña, Desactivar.                                    |
| Role           | `UserRoleLabel.tsx`, `userLabels.ts`                                          | Role with its icon; Spanish role and status names.                             |
| Account form   | `UserFormContainer.tsx`, `UserFormView.tsx`, `userForm.ts`                    | Create and edit; pure validation and request building in `userForm.ts`.        |
| Password reset | `ResetPasswordContainer.tsx`, `ResetPasswordView.tsx`, `resetPasswordForm.ts` | The reset dialog and its validation.                                           |
| Data           | `api/usersApi.ts`, `api/usersApi.mock.ts`, `api/usersApiSelector.ts`          | Real and demo adapters behind `UsersApi`, chosen by `VITE_API_MODE`.           |
| Hooks          | `api/useUsers.ts`, `api/useUserList.ts`                                       | List and changes; `useUserList` is the read-only list used by the Inicio card. |
| Types          | `shared/types/users.ts`                                                       | `UserAccount`, inputs, `USER_NAME_MAX_LENGTH`, the `UserApiResult` contract.   |

Every text is in `messages.users` (`shared/i18n/messages.ts`).

## 5. Backend contract

| Action     | Request                                        | Notes                                                                                     |
| ---------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------- |
| List       | `GET /users`                                   | Maps `id_user`, `name`, `email`, `role`, `active` and the trainer or client profile.      |
| Create     | `POST /users`                                  | Trainers always send `trainer.specialty`; clients send `client.age` and `client.id_site`. |
| Edit       | `PATCH /users/{id}`                            | Only the changed fields: `name`, `trainer`, `client`.                                     |
| Reset      | `PATCH /users/{id}` with `{ "password": "…" }` | Same endpoint as edit.                                                                    |
| Deactivate | `DELETE /users/{id}`                           | Soft delete: the account stays, inactive.                                                 |
| Reactivate | `PATCH /users/{id}/activate`                   | No body; answers the account, active again.                                               |
| Sites      | `GET /sites`                                   | For the Sede select; administrators only, like the whole screen.                          |

Errors become `{ ok: false, error }` with a Spanish message: 409 on create is a duplicate email ("Ya existe una cuenta con el correo …"), 400/409/422 are invalid data, 403 and 404 have their own messages, and a network failure says the server cannot be reached.

## 6. Sites are shared

The Sede select needs the sites, which belonged to `features/sites`. Features may not import from each other, so the sites API moved to `shared/` (same pattern as the muscle groups and the account names):

- `shared/types/site.ts`, `shared/api/siteApi.ts` (+ `.mock.ts`, selector) and `shared/hooks/useSites.ts`;
- `features/sites/` keeps only its screen and now imports from `shared/`.

The move also fixed a bug in the real Sedes adapter: it passed the backend objects through unchanged, but the backend returns `id_site` and `created_at`, not `id` and `registrationDate`. So editing or deleting a site called `/sites/undefined`, and the registration date was empty. `toSite` now maps both fields.

## 7. Demo mode

`usersApi.mock.ts` holds twelve accounts whose names match the other demo data (the demo trainers of the routines, the reviewer, the clients of the assignments). The demo sign-in accounts are listed in `docs/frontend/dashboard.md`.

Known limit: the sign-in mock has its own passwords, so a password reset in demo mode updates the account but does not change how you sign in.
