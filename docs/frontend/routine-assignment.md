# Routine assignment

How the routine assignment screen is organized (E8-03, #127), who uses it (#204), the rules it enforces, the backend endpoints it uses (E8-02), the ones it still needs, and the open questions.

**Status:** the screen works against the in-memory API (`VITE_API_MODE=mock`). The HTTP adapter uses the existing assignment, enrollment and program endpoints, plus `GET /clients` and `GET /routines`, **proposed** in backend issue #204 (section 5), and the account names lookup of #223. Until #204 lands, real mode cannot load the clients or the routines, and trainers get 403 from `POST /assignments`.

## 1. Flow

`/routine-assignments`, for **trainers** and administrators (RF-28, #204). Assigning routines is a trainer's job: the specs had assumed administrators, but that was never confirmed, and the trainer is the one who knows the client and the program. Administrators keep access.

| Role          | Programs and routines                                  | Statuses offered in the picker |
| ------------- | ------------------------------------------------------ | ------------------------------ |
| Trainer       | Only the programs they hold an active authorization on | `APPROVED` only                |
| Administrator | Every program                                          | Every status, with its badge   |

Every active client is offered to both: enrolling or assigning is about clients who may not be in the trainer's programs yet. The server applies the trainer scope from the token; `RoutineAssignmentPage` passes the session's role (`StaffRole`) down so the in-memory API can play it and the dialog can filter the statuses.

1. The backend lists assignments per client only, so the screen works on one client at a time. The first client (alphabetical) is selected on arrival; the **Cliente** field changes it.
2. The client card shows the programs the client is enrolled in (**Programas inscritos**; a trainer only sees their own programs), so the user knows which routines the server will accept.
3. **Asignaciones vigentes (n)** lists the client's active assignments: routine, program, routine status and period (**Vigencia**). Assignments cannot be edited or closed: the backend has no endpoints for it.
4. **Asignar rutina** opens a dialog: optional program filter, routine (labelled "name · program · creation date"; approved only for trainers, any status for administrators), then a detail panel (program, creator, creation date, exercises, intensity, distribution, status) and an enrollment indicator. Assignment date (today by default) and optional end date.
5. **Asignar** sends the request. Server errors appear at the top of the dialog; on success the dialog closes, a confirmation appears and the list refreshes.

An assignment is **active** when it has started and not ended (`assignment_date ≤ today ≤ end_date`). An assignment with a future start is saved but not listed until that day, so the confirmation says when it will appear.

## 2. Pieces

```
features/routine-assignment/
├─ api/          data layer: contract, HTTP adapter, mock, selector, hooks, error messages
├─ components/   validityText (period of each card)
└─ *.tsx         screen, cards, client programs, dialog, form, details, enrollment notice
```

| Piece            | File                                                       | Job                                                                                                       |
| ---------------- | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Contract         | `api/types.ts`                                             | Domain types, `RoutineAssignmentApi`, backend error codes, `withRoutines` (joins assignment + routine).   |
| HTTP adapter     | `api/routineAssignmentApi.ts`                              | Calls the endpoints in sections 4 and 5, maps snake_case ↔ camelCase, joins trainer/program names.        |
| In-memory API    | `api/routineAssignmentApi.mock.ts`                         | Demo data; the backend's checks and the trainer scope of #204, with the same statuses, codes and details. |
| Selector         | `api/routineAssignmentApiSelector.ts`                      | Real adapter when `VITE_API_MODE=real`, mock otherwise.                                                   |
| Hooks            | `api/useRoutineAssignment.ts`                              | TanStack Query queries and the create mutation; creating refreshes the assignment lists only.             |
| Error messages   | `api/routineAssignmentErrorMessage.ts`                     | Backend code (then HTTP status) → Spanish text from `messages.ts`.                                        |
| Screen           | `RoutineAssignmentView.tsx`                                | Client card, success message, list states, cards, dialog.                                                 |
| Client programs  | `EnrolledPrograms.tsx`                                     | "Programas inscritos" as green badges.                                                                    |
| Assignment cards | `AssignmentCardList.tsx`                                   | Count ("Asignaciones vigentes (n)") and one card per assignment, sorted by routine number.                |
| Dialog           | `assign/AssignRoutineDialog.tsx`                           | Loads options, routines and the client's programs; saves through the mutation.                            |
| Form             | `assign/AssignRoutineForm.tsx`, `assign/assignmentForm.ts` | Fields and server error; pure rules (statuses per role, filtering, labels, enrollment check, validation). |
| Routine details  | `assign/RoutineDetails.tsx`, `assign/EnrollmentNotice.tsx` | Detail panel and the enrolled / not enrolled / unknown indicator.                                         |

Shared pieces added or changed for this feature:

- Moved to `shared/`: `ClientPicker` (now with optional `action` and `children` slots), `PersonOption` (`shared/types/users.ts`), `isIsoDate` / `todayIsoDate` (`shared/utils/isoDate.ts`).
- New: `Badge` and `BadgeList` (pill tags), `StatusBadge` (status: tinted icon square + label, as in `frontend_models/routine-assignment`), `RoutineStatusBadge` (routine statuses; also used by the routine list and validation history). `AdjustmentStatusBadge` now uses `StatusBadge`.
- `DataTable`: optional `caption` (defaults to "Datos (n)"). `Modal`: optional `fullScreenOnPhone`.
- Added for #204: `StaffRole` and `staffRoleOf` (`shared/types/roles.ts`), `ProgramOption` (`shared/types/programOption.ts`), and `loadClientOptions` / `loadProgramOptions(role)` (`shared/api/staffOptions.ts`), also used by the enrollment screen.

## 3. Rules enforced

| Rule                                                    | UI                                                                       | Server (mock today, backend for real)         |
| ------------------------------------------------------- | ------------------------------------------------------------------------ | --------------------------------------------- |
| A routine and a valid assignment date are required      | Form checks before sending                                               | 422 `VALIDATION_ERROR`                        |
| End date not before assignment date                     | Form checks before sending                                               | 422 `INVALID_INPUT`                           |
| Routine and client must exist                           | Only existing ones are offered                                           | 404 `RESOURCE_NOT_FOUND` (`details.resource`) |
| Client enrolled in the routine's program (R6)           | **Indicator only**: green / red / "could not check"; still sendable      | 409 `BUSINESS_RULE_VIOLATION`                 |
| A routine is assigned to a client only once, ever (U-9) | **Not checked**: ended assignments are not listed, so the UI cannot know | 409 `DUPLICATE_RESOURCE`                      |
| Trainers work only on their authorized programs (#204)  | Only those programs, routines and assignments are shown                  | 403 `PERMISSION_DENIED` (proposed)            |
| Trainers assign only approved routines (#204)           | Only `APPROVED` routines offered to trainers                             | 409 `BUSINESS_RULE_VIOLATION` (proposed)      |
| Clients cannot assign routines                          | Route and menu entry for administrators and trainers only                | 403 `PERMISSION_DENIED`                       |

As #127 requires, enrollment and duplicates stay server-side: the UI informs, the backend decides, and its answer is shown in the dialog.

## 4. Backend endpoints used

Base path `/api/v1`. Client and trainer ids are the user id.

| Method | Path                              | Used for                                               |
| ------ | --------------------------------- | ------------------------------------------------------ |
| GET    | `/assignments/client/{id_client}` | The client's active assignments                        |
| POST   | `/assignments`                    | Assign (administrators today; trainers with #204)      |
| GET    | `/enrolments/client/{id_client}`  | The client's programs (chips and enrollment indicator) |
| GET    | `/training-programs`              | Program names; the administrator's program filter      |
| GET    | `/training-programs/authorized`   | The trainer's program filter                           |
| GET    | `/clients`                        | **Proposed** in #204: active clients as options        |
| GET    | `/routines`                       | **Proposed** in #204, section 5                        |
| GET    | `/users/names?ids=`               | **Proposed** in #223: routine creators' names          |

`GET /users` is no longer used: it is administrator-only, so trainers could not load the clients or the creators' names.

**Assignment body:** `{ "id_routine", "id_client", "assignment_date", "end_date" }` (`end_date` may be `null`; extra fields are forbidden). Response: `{ "id_assignment", "id_routine", "id_client", "assignment_date", "end_date" }`.

**Errors:** this router sends `{ "message", "code", "details" }`. Both rule violations are 409, so the frontend reads the code; a 404 names the missing resource in `details.resource` (`"routine"` or `"client"`). The non-approved rejection proposed in #204 shares `BUSINESS_RULE_VIOLATION` with "not enrolled", so it would show the enrollment message; trainers are never offered such a routine, so it only happens when a routine changes status meanwhile.

## 5. Proposed API contract (backend issue #204)

Issue #204 holds the whole contract: trainers enroll clients and assign routines in their programs, `GET /clients`, and `GET /routines`. This section covers the routine list, the piece this screen depends on most.

The screen needs each routine's parameters (picker, detail panel, program and status of each assignment). Administrators read them from `GET /routines`. Trainers combine `GET /routines?creator=me` (their own routines) with `GET /training-programs/{id}/routines` (colleagues' routines in each authorized program); since #294 both include `parameters`, so the detail shows exercises and intensity for every routine.

`GET /api/v1/routines`, newest first: administrators get every routine; a trainer gets the routines of the programs they hold an active authorization on, of any status, so earlier assignments still show their routine. Each item is the existing `RoutineResponse` without `composition` and `structure`:

```json
[
  {
    "id_routine": 1001,
    "id_workout_program": 1,
    "id_trainer_creator": 2,
    "creation_date": "2026-11-25",
    "status": "APPROVED",
    "parameters": {
      "total_exercises": 8,
      "intensity_level": "MEDIUM",
      "cardio_ratio": "30.00",
      "strength_ratio": "50.00",
      "flexibility_ratio": "20.00",
      "covered_muscle_group_ids": [1, 2]
    }
  }
]
```

- Ratios are percentages (0–100) as decimal strings, as in `ParametersResponse`; the adapter parses them to numbers.
- `name` (issue #241) is read when present; otherwise the routine shows "Rutina #id".
- Program names are joined from `/training-programs`; creator names from `/users/names` (#223). If that lookup fails, the routines still load and the creator shows as "#id".
- Optional filters `?id_workout_program=` and `?status=` would help later; this screen loads the whole list and filters by program and status in the browser.
- Clients: 403 `PERMISSION_DENIED`.

## 6. Cards and phones

The assignments are one card each, one below the other, with the same layout on desktop and phones (shared `RecordList` and `RecordCard`); there is no table. Each card has `ProgramIcon`, the routine name with "#id · program" under it in grey (just "Rutina #id" and "#id" when the routine list failed), and the period ("Desde 25 nov 2026" or "… – …") in grey in the bottom-right corner. Approved is the normal case, so only other routine statuses get a badge on the right. Without the routine list (see section 5) the program and badge are left out. No "⋯" menu: assignments cannot be changed. Sorted by routine number, not by the API's newest-first order.

Below `40rem` the client card stacks its button below the select and the assign dialog fills the screen (`Modal fullScreenOnPhone`), following `frontend_models/routine-assignment/mobile_view`.

## 7. Trying it

`npm run dev` with `VITE_API_MODE=mock` (or unset) and log in as `trainer@forjafit.demo` / `trainer2026` (or `admin@forjafit.demo` / `admin2026`), then open **Asignación de rutinas**. The mock does not know which trainer is signed in, so every trainer works with the demo trainer's programs: _Fuerza de tren superior_ and _Hipertrofia general_. Demo data:

- **Rodrigo Ramos**: two active assignments and one ended one (routine #998). Assigning #998 again is rejected as a duplicate; #1009 is in a program he is not enrolled in, so the indicator warns and the server rejects it. A trainer only sees one of his assignments: the other routine is in _Movilidad y recuperación_.
- **Carlos Mendieta**: one active assignment.
- **Elena Valdés**: no programs and no assignments (empty states).

Routines cover every status. Data lives in memory: a reload restores it.

## 8. Decisions

- **Who assigns (#204):** trainers, within their authorized programs; administrators keep access. One screen for both, with the role passed down from the page, instead of two screens.
- **Routine data:** build against the mock with a real adapter for the proposed contract (section 5), documented here, instead of waiting for the backend.
- **Routine status:** trainers are offered approved routines only, so the review (RF-25/RF-26) cannot be skipped; administrators see every status, with its badge.
- **Programs:** routines of every program the role sees are offered, with a program filter and the enrollment indicator, so "indicate whether the client is enrolled" stays meaningful and the server keeps the final word.
- **Detail panel:** keeps "Creada por" (trainer name from `/users/names`); drops the prototype's "Estado" row, which repeated the status badge.
- **Wording:** neutral enrollment texts ("Inscripción activa en …", "Sin inscripción en …") instead of gendered ones.

## 9. Open questions and known gaps

- **Backend:** #204 (trainer access, `GET /clients`, `GET /routines`) is the blocker for real mode; #223 for the creators' names.
- **Backend:** only active assignments are listed. There is no history of ended or future ones, so the screen cannot show why a duplicate is rejected or what is scheduled.
- **Backend:** assignments cannot be updated or closed (no `PUT`, `DELETE` or "close" endpoint), so the rows have no actions.
- **Backend:** `/enrolments` is administrator-only on `main`; #204 opens it to trainers for their programs.
- **Frontend:** `features/routines/client/ClientAssignedRoutinePage.tsx` imports `useClientAssignments` from this feature (it should come from `shared/`). It passes the unscoped administrator role, since a client reads its own assignments.
