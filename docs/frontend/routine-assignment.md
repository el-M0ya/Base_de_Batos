# Routine assignment

How the routine assignment screen is organized (E8-03, #127), the rules it enforces, the backend endpoints it uses (E8-02), the endpoint it still needs, and the open questions.

**Status:** the screen works against the in-memory API (`VITE_API_MODE=mock`). The HTTP adapter uses the existing assignment, enrollment, user and program endpoints, plus a **proposed** `GET /routines` (section 5): an administrator cannot list or read routines in the backend yet. Until it exists, real mode lists assignments without their program and status, and the assign dialog cannot load routines.

## 1. Flow

`/routine-assignments`, administrators only (RF-28):

1. The backend lists assignments per client only, so the screen works on one client at a time. The first client (alphabetical) is selected on arrival; the **Cliente** field changes it.
2. The client card shows the programs the client is enrolled in (**Programas inscritos**), so the administrator knows which routines the server will accept.
3. **Asignaciones vigentes (n)** lists the client's active assignments: routine, program, routine status and period (**Vigencia**). Assignments cannot be edited or closed: the backend has no endpoints for it.
4. **Asignar rutina** opens a dialog: optional program filter, routine (labelled "name · program · creation date", any status), then a detail panel (program, creator, creation date, exercises, intensity, distribution, status) and an enrollment indicator. Assignment date (today by default) and optional end date.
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
| HTTP adapter     | `api/routineAssignmentApi.ts`                              | Calls the endpoints in sections 4 and 5, maps snake_case ↔ camelCase, joins client/trainer/program names. |
| In-memory API    | `api/routineAssignmentApi.mock.ts`                         | Demo data; the backend's checks in the same order, with the same statuses, codes and `details`.           |
| Selector         | `api/routineAssignmentApiSelector.ts`                      | Real adapter when `VITE_API_MODE=real`, mock otherwise.                                                   |
| Hooks            | `api/useRoutineAssignment.ts`                              | TanStack Query queries and the create mutation; creating refreshes the assignment lists only.             |
| Error messages   | `api/routineAssignmentErrorMessage.ts`                     | Backend code (then HTTP status) → Spanish text from `messages.ts`.                                        |
| Screen           | `RoutineAssignmentView.tsx`                                | Client card, success message, list states, cards, dialog.                                                 |
| Client programs  | `EnrolledPrograms.tsx`                                     | "Programas inscritos" as green badges.                                                                    |
| Assignment cards | `AssignmentCardList.tsx`                                   | Count ("Asignaciones vigentes (n)") and one card per assignment, sorted by routine number.                |
| Dialog           | `assign/AssignRoutineDialog.tsx`                           | Loads options, routines and the client's programs; saves through the mutation.                            |
| Form             | `assign/AssignRoutineForm.tsx`, `assign/assignmentForm.ts` | Fields and server error; pure rules (filtering, labels, enrollment check, validation, request).           |
| Routine details  | `assign/RoutineDetails.tsx`, `assign/EnrollmentNotice.tsx` | Detail panel and the enrolled / not enrolled / unknown indicator.                                         |

Shared pieces added or changed for this feature:

- Moved to `shared/`: `ClientPicker` (now with optional `action` and `children` slots), `PersonOption` (`shared/types/users.ts`), `isIsoDate` / `todayIsoDate` (`shared/utils/isoDate.ts`).
- New: `Badge` and `BadgeList` (pill tags), `StatusBadge` (status: tinted icon square + label, as in `frontend_models/routine-assignment`), `RoutineStatusBadge` (routine statuses; also used by the routine list and validation history). `AdjustmentStatusBadge` now uses `StatusBadge`.
- `DataTable`: optional `caption` (defaults to "Datos (n)"). `Modal`: optional `fullScreenOnPhone`.

## 3. Rules enforced

| Rule                                                    | UI                                                                       | Server (mock today, backend for real)         |
| ------------------------------------------------------- | ------------------------------------------------------------------------ | --------------------------------------------- |
| A routine and a valid assignment date are required      | Form checks before sending                                               | 422 `VALIDATION_ERROR`                        |
| End date not before assignment date                     | Form checks before sending                                               | 422 `INVALID_INPUT`                           |
| Routine and client must exist                           | Only existing ones are offered                                           | 404 `RESOURCE_NOT_FOUND` (`details.resource`) |
| Client enrolled in the routine's program (R6)           | **Indicator only**: green / red / "could not check"; still sendable      | 409 `BUSINESS_RULE_VIOLATION`                 |
| A routine is assigned to a client only once, ever (U-9) | **Not checked**: ended assignments are not listed, so the UI cannot know | 409 `DUPLICATE_RESOURCE`                      |
| Only administrators assign routines                     | Admin-only route and menu entry                                          | 403 `PERMISSION_DENIED`                       |
| Any routine status can be assigned                      | Every status offered, shown with its badge                               | No status check                               |

As #127 requires, enrollment and duplicates stay server-side: the UI informs, the backend decides, and its answer is shown in the dialog.

## 4. Backend endpoints used

Base path `/api/v1`. Client and trainer ids are the user id.

| Method | Path                              | Used for                                               |
| ------ | --------------------------------- | ------------------------------------------------------ |
| GET    | `/assignments/client/{id_client}` | The client's active assignments (admin or the client)  |
| POST   | `/assignments`                    | Assign (administrators only)                           |
| GET    | `/enrolments/client/{id_client}`  | The client's programs (chips and enrollment indicator) |
| GET    | `/users`                          | Active `CLIENT` users as options; trainer names        |
| GET    | `/training-programs`              | Program names and the program filter                   |
| GET    | `/routines`                       | **Proposed**, section 5                                |

**Assignment body:** `{ "id_routine", "id_client", "assignment_date", "end_date" }` (`end_date` may be `null`; extra fields are forbidden). Response: `{ "id_assignment", "id_routine", "id_client", "assignment_date", "end_date" }`.

**Errors:** this router sends `{ "message", "code", "details" }`. Both rule violations are 409, so the frontend reads the code; a 404 names the missing resource in `details.resource` (`"routine"` or `"client"`).

## 5. Proposed API contract: `GET /routines` (administrators)

Today an administrator cannot read routines: `GET /routines/{id}` and `GET /training-programs/{id}/routines` are for trainers with an authorization, and `/routines/pending-review` needs `can_validate`. The screen needs every routine (picker, detail panel, program and status of each assignment).

`GET /api/v1/routines`, administrators only, newest first. Each item is the existing `RoutineResponse` without `composition` and `structure`:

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
- Program and trainer names are joined in the frontend from `/training-programs` and `/users`.
- Optional filters `?id_workout_program=` and `?status=` would help later; this screen loads the whole list and filters by program in the browser.
- Non-administrators: 403 `PERMISSION_DENIED`.

## 6. Cards and phones

The assignments are one card each, one below the other, with the same layout on desktop and phones (shared `RecordList` and `RecordCard`); there is no table. Each card has `ProgramIcon`, the routine name with "#id · program" under it in grey (just "Rutina #id" and "#id" when the routine list failed), and the period ("Desde 25 nov 2026" or "… – …") in grey in the bottom-right corner. Approved is the normal case, so only other routine statuses get a badge on the right. Without the routine list (see section 5) the program and badge are left out. No "⋯" menu: assignments cannot be changed. Sorted by routine number, not by the API's newest-first order.

Below `40rem` the client card stacks its button below the select and the assign dialog fills the screen (`Modal fullScreenOnPhone`), following `frontend_models/routine-assignment/mobile_view`.

## 7. Trying it

`npm run dev` with `VITE_API_MODE=mock` (or unset) and log in as `admin@forjafit.demo` / `admin2026`, then open **Asignación de rutinas**. Demo data:

- **Rodrigo Ramos**: two active assignments and one ended one (routine #998). Assigning #998 again is rejected as a duplicate; #1009 is in a program he is not enrolled in, so the indicator warns and the server rejects it.
- **Carlos Mendieta**: one active assignment.
- **Elena Valdés**: no programs and no assignments (empty states).

Routines cover every status. Data lives in memory: a reload restores it.

## 8. Decisions

- **Routine data:** build against the mock with a real adapter for the proposed `GET /routines` (section 5), documented here, instead of waiting for the backend.
- **Routine status:** every status is offered, with its badge; the backend does not require approval and RF-28 does not either.
- **Programs:** routines of every program are offered, with a program filter and the enrollment indicator, so "indicate whether the client is enrolled" stays meaningful and the server keeps the final word.
- **Detail panel:** keeps "Creada por" (trainer name from `/users`); drops the prototype's "Estado" row, which repeated the status badge.
- **Wording:** neutral enrollment texts ("Inscripción activa en …", "Sin inscripción en …") instead of gendered ones.

## 9. Open questions and known gaps

- **Backend:** no way for an administrator to list or read routines (section 5). This is the blocker for real mode.
- **Backend:** only active assignments are listed. There is no history of ended or future ones, so the screen cannot show why a duplicate is rejected or what is scheduled.
- **Backend:** assignments cannot be updated or closed (no `PUT`, `DELETE` or "close" endpoint), so the rows have no actions.
- **Backend:** `/enrolments` has no authorization guard (#198); the screen reads it as an administrator anyway.
