# Trainer authorizations and client enrollments

How the authorization and enrollment screens are organized (E5-05, #114), who uses them (#204), the rules they enforce, the backend endpoints they use (E5-03, E5-04), and the open questions.

**Status:** both screens work against the in-memory API (`VITE_API_MODE=mock`) and ship an HTTP adapter (section 4). The enrollment screen also needs `GET /clients` and trainer access to `/enrolments`, proposed in backend issue #204.

## 1. Flow

**Authorizations** (`/authorizations`, RF-16):

1. The administrator sees every authorization, filtered by trainer and/or program.
2. **Nueva autorización**: picks a trainer and a program, ticks **Generar**, **Validar** or both, and sets the validity period (start date, optional end date).
3. **⋯ → Editar** changes the permissions and dates. Trainer and program are the record's key, so they are read-only.
4. **⋯ → Eliminar** removes the authorization after a confirmation that explains the consequence.

The backend checks these authorizations before a trainer generates or validates routines in a program (RF-18); this screen only manages them.

**Enrollments** (`/enrollments`, RF-17), for **trainers** and administrators (#204, section 5):

1. Trainers only see and offer the programs they hold an active authorization on; administrators see every program. Every active client is offered to both: enrolling means picking someone who is not in the program yet.
2. The backend lists enrollments per client only, so the screen works on one client at a time. The first client (alphabetical) is selected on arrival; the **Cliente** field changes it.
3. **Inscribir en programa** enrolls the selected client in a program on a date (today by default). Programs the client is already in are not offered. A trainer without authorized programs is told to ask an administrator.
4. Enrollments cannot be edited or removed from the screen yet (section 8).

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
| In-memory API       | `api/programAccessApi.mock.ts`             | Demo data and the same rules and statuses as the backend, including the trainer scope of #204 on enrollments.                |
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
| Only administrators manage authorizations              | Admin-only route and menu entry                   | 403                                   |
| Trainers enroll only in their authorized programs      | Only those programs are offered and listed        | 403 (proposed in #204)                |

The UI checks are conveniences; the backend must enforce every rule, because the API can be called directly.

## 4. Backend endpoints used

Base path `/api/v1`. These endpoints return only ids, so every list also loads names: the authorization screen from `GET /users` (administrator-only) and the enrollment screen from the proposed `GET /clients`, so trainers can use it. Trainer and client ids are the user id (`id_trainer` = `id_client` = `id_user`).

| Method | Path                                                | Used for                                           |
| ------ | --------------------------------------------------- | -------------------------------------------------- |
| GET    | `/authorisations?id_trainer=&id_workout_program=`   | Authorization list and its filters                 |
| POST   | `/authorisations`                                   | Create                                             |
| PUT    | `/authorisations/{id_trainer}/{id_workout_program}` | Edit permissions and dates                         |
| DELETE | `/authorisations/{id_trainer}/{id_workout_program}` | Delete                                             |
| GET    | `/enrolments/client/{id_client}`                    | One client's enrollments                           |
| POST   | `/enrolments`                                       | Enroll                                             |
| GET    | `/users`                                            | Authorizations: names, trainer and client options  |
| GET    | `/clients`                                          | **Proposed** in #204: enrollment client options    |
| GET    | `/training-programs`                                | Program names; the administrator's program options |
| GET    | `/training-programs/authorized`                     | The trainer's program options                      |

**Authorization body** (POST and PUT): `{ "id_trainer", "id_workout_program", "can_generate", "can_validate", "start_date", "end_date" }`. The backend forbids extra fields and requires the ids in the PUT body too. The frontend keeps the two flags as one `scope` (`generate`, `validate`, `both`), so "neither" cannot be represented.

**Enrollment body:** `{ "id_client", "id_workout_program", "enrollment_date" }`.

**Errors:** these routers answer `{ "detail": "<text>" }` without a code, so the frontend reads the status in the context of the action (`programAccessErrorMessage.ts`): a 404 on an enrollment is an unknown client or program, on an authorization it means the record no longer exists.

## 5. Permissions

`specs.md` had assumed that **administrators** manage authorizations and enrollments (note ¹ on RF-16 and RF-17), and issue #114 asked to confirm it. That assumption was wrong for enrollments: the trainer is the one who works with the client and the program, so enrolling clients is mainly a trainer task (#204).

- `/authorizations` stays administrator-only: authorizations decide what trainers may do.
- `/enrollments` is registered for administrators and trainers (`app/routes.tsx`), without a capability filter (administrators have none). `EnrollmentsPage` passes the session's role (`StaffRole`) down: trainers get their authorized programs, administrators every program.
- On `main` the backend requires the administrator role on both routers; #204 opens `/enrolments` to trainers with an active authorization on the program.

## 6. Cards

Both screens show one card per record, one below the other, with the same layout on desktop and phones (shared `RecordList` and `RecordCard`); there are no tables. Above the cards, the count ("5 autorizaciones", "2 inscripciones").

- **Authorization:** default `Avatar` (accounts have no picture yet), the trainer with the program under it in grey, and the "⋯" menu (Editar, Eliminar) on the right. The validity period ("Desde 1 sept 2026" or "1 sept 2026 – 31 ago 2027") sits in grey under the menu, in the bottom-right corner; the permission chips (Generar, Validar) go below. Sorted by trainer, then by program.
- **Enrollment:** `ProgramIcon`, the program name and "Inscripción: 10 sept 2026" in grey in the bottom-right corner. No menu: enrollments cannot be changed (section 1). Sorted by program, not by the API's newest-first order.

## 7. Trying it

`npm run dev` with `VITE_API_MODE=mock` (or unset) and log in as `admin@forjafit.demo` / `admin2026`, or as `trainer@forjafit.demo` / `trainer2026` for the enrollment screen (the mock gives every trainer the demo trainer's programs, _Fuerza de tren superior_ and _Hipertrofia general_). The demo data covers active, scheduled and expired authorizations, an inactive trainer, and a client without enrollments. Data lives in memory: a reload restores it.

## 8. Open questions and known gaps

- **Backend:** trainer access to `/enrolments` and `GET /clients` (#204) are needed before trainers can use the enrollment screen in real mode.
- **Frontend:** `main` now has `GET /enrolments` (list all) and `PUT` / `DELETE /enrolments/...` for administrators; the screen does not use them yet, so it still works one client at a time and enrollments cannot be changed.
- **Backend:** on authorizations, a 422 means either an invalid date range or an unknown trainer/program (foreign key), and the body has no code to tell them apart. The form prevents both before sending, so in practice it only happens when data changed meanwhile.
- Inactive trainers and clients keep their records and names in the lists, but are not offered in filters or forms.
