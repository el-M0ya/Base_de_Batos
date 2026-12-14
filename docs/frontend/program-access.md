# Trainer authorizations and client enrollments

How the authorization and enrollment administration screens are organized (E5-05, #114), the rules they enforce, the backend endpoints they use (E5-03, E5-04), the administrator-permission assumption, and the open questions.

**Status:** both screens work against the in-memory API (`VITE_API_MODE=mock`) and ship an HTTP adapter for the existing backend endpoints (section 4).

## 1. Flow

**Authorizations** (`/authorizations`, RF-16):

1. The administrator sees every authorization, filtered by trainer and/or program.
2. **Nueva autorización**: picks a trainer and a program, ticks **Generar**, **Validar** or both, and sets the validity period (start date, optional end date).
3. **⋯ → Editar** changes the permissions and dates. Trainer and program are the record's key, so they are read-only.
4. **⋯ → Eliminar** removes the authorization after a confirmation that explains the consequence.

The backend checks these authorizations before a trainer generates or validates routines in a program (RF-18); this screen only manages them.

**Enrollments** (`/enrollments`, RF-17):

1. The backend lists enrollments per client only, so the screen works on one client at a time. The first client (alphabetical) is selected on arrival; the **Cliente** field changes it.
2. **Inscribir en programa** enrolls the selected client in a program on a date (today by default). Programs the client is already in are not offered.
3. Enrollments cannot be edited or removed: the backend has no endpoints for it.

## 2. Pieces

```
features/program-access/
├─ api/             data layer: contract, HTTP adapter, mock, selector, hooks, error messages
├─ components/      styles shared by both screens (page, forms)
├─ authorizations/  authorization screen
└─ enrollments/     enrollment screen
```

| Piece               | File                                       | Job                                                                                                                          |
| ------------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Contract            | `api/types.ts`                             | Domain types, `ProgramAccessApi`, error codes, scope helpers (`scopeAllows`, `scopeFromPermissions`).                        |
| HTTP adapter        | `api/programAccessApi.ts`                  | Calls the endpoints in section 4, maps snake_case ↔ camelCase, joins trainer/client/program names.                           |
| In-memory API       | `api/programAccessApi.mock.ts`             | Demo data and the same rules and statuses as the backend.                                                                    |
| Selector            | `api/programAccessApiSelector.ts`          | Real adapter when `VITE_API_MODE=real`, mock otherwise.                                                                      |
| Hooks               | `api/useProgramAccess.ts`                  | TanStack Query queries and mutations; a change refreshes every list of its kind.                                             |
| Error messages      | `api/programAccessErrorMessage.ts`         | Error code, then HTTP status read per action → Spanish text from `messages.ts`.                                              |
| Dates               | `shared/utils/isoDate.ts`                  | `isIsoDate` (real calendar dates) and `todayIsoDate` (local day, not UTC); moved to `shared/` in E8-03.                      |
| Authorization view  | `authorizations/AuthorizationsView.tsx`    | Filters, list states, cards, create/edit and delete dialogs.                                                                 |
| Authorization form  | `authorizations/AuthorizationForm.tsx`     | Trainer, program, two permission checkboxes, dates; checks before sending.                                                   |
| Authorization cards | `authorizations/AuthorizationCardList.tsx` | One card per authorization, sorted by trainer and program; uses `AuthorizationActions` (the "⋯" menu) and `PermissionChips`. |
| Enrollment view     | `enrollments/EnrollmentsView.tsx`          | Client picker, the client's enrollments as cards, enrollment dialog.                                                         |
| Enrollment cards    | `enrollments/EnrollmentCardList.tsx`       | One card per enrollment, sorted by program, with the enrollment date.                                                        |
| Enrollment form     | `enrollments/EnrollmentForm.tsx`           | Read-only client, program (only those not joined yet), date.                                                                 |

Shared pieces added for this feature: `ActionsMenu` (row "⋯" menu), `Avatar`, `ProgramIcon`, `useMediaQuery` + `PHONE_MEDIA_QUERY`, and `DataTable`'s optional `hideHeader` column setting.

## 3. Rules enforced

| Rule                                                   | UI                                                | Server (mock today, backend for real) |
| ------------------------------------------------------ | ------------------------------------------------- | ------------------------------------- |
| An authorization allows generating, validating or both | Form requires at least one checkbox               | 422                                   |
| End date not before start date; dates must exist       | Form checks both before sending                   | 422                                   |
| One authorization per trainer and program              | Server error shown in the form                    | 409                                   |
| Trainer and program must exist                         | Only existing ones are offered                    | 422 (foreign key)                     |
| One enrollment per client and program                  | Programs the client is already in are not offered | 409                                   |
| Client and program must exist                          | Only existing ones are offered                    | 404                                   |
| Only administrators manage these records (section 5)   | Admin-only routes and menu entries                | 403 on `/authorisations` only         |

The UI checks are conveniences; the backend must enforce every rule, because the API can be called directly.

## 4. Backend endpoints used

Base path `/api/v1`. Every list also loads `GET /users` and `GET /training-programs`, because these endpoints return only ids. Trainer and client ids are the user id (`id_trainer` = `id_client` = `id_user`).

| Method | Path                                                | Used for                                            |
| ------ | --------------------------------------------------- | --------------------------------------------------- |
| GET    | `/authorisations?id_trainer=&id_workout_program=`   | Authorization list and its filters                  |
| POST   | `/authorisations`                                   | Create                                              |
| PUT    | `/authorisations/{id_trainer}/{id_workout_program}` | Edit permissions and dates                          |
| DELETE | `/authorisations/{id_trainer}/{id_workout_program}` | Delete                                              |
| GET    | `/enrolments/client/{id_client}`                    | One client's enrollments                            |
| POST   | `/enrolments`                                       | Enroll                                              |
| GET    | `/users`                                            | Names; active `TRAINER` / `CLIENT` users as options |
| GET    | `/training-programs`                                | Program names and options                           |

**Authorization body** (POST and PUT): `{ "id_trainer", "id_workout_program", "can_generate", "can_validate", "start_date", "end_date" }`. The backend forbids extra fields and requires the ids in the PUT body too. The frontend keeps the two flags as one `scope` (`generate`, `validate`, `both`), so "neither" cannot be represented.

**Enrollment body:** `{ "id_client", "id_workout_program", "enrollment_date" }`.

**Errors:** these routers answer `{ "detail": "<text>" }` without a code, so the frontend reads the status in the context of the action (`programAccessErrorMessage.ts`): a 404 on an enrollment is an unknown client or program, on an authorization it means the record no longer exists.

## 5. Permissions: assumption pending confirmation

`specs.md` assumes that **administrators** manage authorizations and enrollments (note ¹ on RF-16 and RF-17), and issue #114 asks to record that this must be confirmed with the instructors. Until then:

- `/authorizations` and `/enrollments` are registered for the `administrator` role only (`app/routes.tsx`), and only administrators see them in the menu.
- The backend requires the administrator role on `/authorisations` but **not on `/enrolments`** (section 7).

If the instructors decide otherwise, only the `roles` of both routes (and the backend guards) change.

## 6. Cards

Both screens show one card per record, one below the other, with the same layout on desktop and phones (shared `RecordList` and `RecordCard`); there are no tables. Above the cards, the count ("5 autorizaciones", "2 inscripciones").

- **Authorization:** default `Avatar` (accounts have no picture yet), the trainer with the program under it in grey, and the "⋯" menu (Editar, Eliminar) on the right. The validity period ("Desde 1 sept 2026" or "1 sept 2026 – 31 ago 2027") sits in grey under the menu, in the bottom-right corner; the permission chips (Generar, Validar) go below. Sorted by trainer, then by program.
- **Enrollment:** `ProgramIcon`, the program name and "Inscripción: 10 sept 2026" in grey in the bottom-right corner. No menu: enrollments cannot be changed (section 1). Sorted by program, not by the API's newest-first order.

## 7. Trying it

`npm run dev` with `VITE_API_MODE=mock` (or unset) and log in as `admin@forjafit.demo` / `admin2026`. The demo data covers active, scheduled and expired authorizations, an inactive trainer, and a client without enrollments. Data lives in memory: a reload restores it.

## 8. Open questions and known gaps

- **To confirm with the instructors:** administrators manage these records (section 5).
- **Backend:** `/enrolments` has no authorization guard; any caller can create enrollments or read a client's. It should require the administrator role like `/authorisations`.
- **Backend:** there is no "list all enrollments" endpoint (`GET /enrolments`), which is why the screen works one client at a time.
- **Backend:** enrollments cannot be updated or deleted.
- **Backend:** on authorizations, a 422 means either an invalid date range or an unknown trainer/program (foreign key), and the body has no code to tell them apart. The form prevents both before sending, so in practice it only happens when data changed meanwhile.
- Inactive trainers and clients keep their records and names in the lists, but are not offered in filters or forms.
