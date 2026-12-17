# Routine screens (Rutinas, routine detail, Tu rutina activa)

The trainer's routine list and detail, and the client's active routine. All three use cards instead of tables, so the same layout works on desktop and phones.

**Status:** works end to end in mock mode (`VITE_API_MODE=mock` or unset).

**Backend status:** in real mode four things are still missing:

- Routines have no name yet. The trainer names each routine when generating it and every screen shows that name, but the backend still has to store and return it (backend issue #241, section 6). Until then real mode shows "Rutina #id" instead of the name.

- People's names need a lookup endpoint (`GET /api/v1/users/names`, section 5), requested in backend issue #223. Until it lands, real mode shows "Entrenador #id" / "Revisor #id" instead of names.
- The detail calls `GET /routines/{id}/validations` for the review history; the backend has the use case but no route for it, so in real mode the history panel shows its own error with "Reintentar" while the rest of the routine loads normally (backend issue #234).
- `GET /routines/{id}` only lets trainers with `can_generate` on the program read a routine, so a reviewer who only validates gets a 403 when opening it from Revisión de rutinas (section 2; backend issue #234).

## 1. Rutinas (`/routines`, trainers)

Code: `features/routines/list/`.

- Shows the routines of **every** program the trainer is authorized for. The backend only lists routines per program (`GET /training-programs/{id}/routines`), so `useRoutinesForPrograms` runs one query per program in parallel (`useQueries`) and merges them. Each query keeps the per-program cache key.
- Filter card: "Programa" select ("Todos los programas" by default; hidden with a single program) and status chips with counters (`ChoiceChips`). Only statuses that have routines get a chip; the selected one stays even at 0.
- One `ListCard` per routine, newest first: the program's own icon (`ProgramIcon programId`, colors from `programLook`), the program name as a small lavender eyebrow (only while showing all programs), the routine name, "#id · Creada por name", and on the right the large status icon (`hideLabel`: the text is only for screen readers and the tooltip) with "Creada el date" under it. The whole card links to the detail.
- Mis rutinas (`/routines/creator`) and Revisión de rutinas (`/routines/review`) use the same card layout; the review cards add "Ver rutina" (a `ButtonLink` to the detail) and "Auditar rutina".
- Filtering and sorting are pure functions in `routineListFilter.ts`; `RoutineListContainer` holds the two filters.

## 2. Routine detail (`/routines/:id`, trainers)

Code: `features/routines/detail/` + `features/routines/components/`.

Open to trainers with `can_generate` or `can_validate`: reviewers reach it from "Ver rutina" in Revisión de rutinas to see what they audit. The backend still requires `can_generate` for `GET /routines/{id}` (see the backend status above).

- `RoutineHero`: program name as eyebrow, the routine name with its status badge, "#id", "Creada por name" and the creation date; pill links "Sustituye a la rutina #x" / "Sustituida por la rutina #y" when the routine has an origin or a successor (RF-27, see ADR-004). Only in mock mode for now: `GET /routines/{id}` does not return the origin or the successor yet.
- **Enviar a revisión** under the header, only on drafts and for trainers with `can_generate`. The backend accepts it only from the routine's creator (403 otherwise, shown as "Solo quien creó la rutina puede enviarla a revisión."); after it succeeds every routine query and the pending-review list are refreshed, so the badge turns "Pendiente de revisión". The mutation is the shared `useSubmitRoutineForReview` hook, also used by the generation result. Drafts are opened from their card in Mis rutinas: cards are whole links, so the button lives on the detail rather than on the card.
- **Reenviar a revisión** in the same place, only on rejected routines (same rules). A short line reminds the trainer to read the observations in the review history first; the backend ignores resubmission notes, so none are asked for. It uses the shared `useResubmitRejectedRoutine` hook (`POST /routines/{id}/resubmit`), which refreshes the same queries plus the review histories. The confirmation stays on screen after the status turns "Pendiente de revisión".
- `RoutineOverview`, shared with the client screen:
  - `RoutineSummaryTiles`: Ejercicios, Intensidad (shared `IntensityLabel`), Grupos musculares.
  - `TrainingTypeMix`: one bar split Fuerza / Cardio / Flexibilidad (exercise type colors) plus a legend. The database stores percentages; shares that add up to 1 or less are read as fractions.
  - Muscle groups as green chips (`BadgeList`).
  - `TrainingPlan` (section 4).
- Review history (`RoutineValidationHistory`): timeline, oldest first, green or red dot per decision, "por reviewer · date" and the observations.
- Wide screens (64rem and up): the plan on the left, the other panels in a column on the right. Narrower: one column (mix and groups, plan, history).
- The program name comes from `useAuthorizedRoutinePrograms`, the same cache as the list.

## 3. Tu rutina activa (`/my-routine`, clients)

Code: `features/routines/client/`.

Same `RoutineHero` and `RoutineOverview` as the detail, without the back link and the review history. The hero shows "Tu rutina activa" as eyebrow, the routine name as title (no id: it means nothing to a client), "Creada por name" and the assignment dates ("Desde el date" or "Del date al date", from the client's active assignment). The training sessions section follows below.

## 4. Training plan

`buildTrainingPlan` (`components/trainingPlanSteps.ts`, pure) turns a routine into steps:

- When the block structure references at least one exercise, it follows the structure: warm-ups and rests become slim rows, circuits become a card with their rounds and rest between rounds, and exercises become numbered cards. Missing sets, repetitions or rest come from the composition entry of the same exercise. Empty circuits are dropped.
- Otherwise the plan is the composition in execution order.

Routines generated by the backend today are a flat list of `SET` blocks, so they show as numbered exercise cards. This section replaces the old exercises table and block tree, which showed the same exercises twice.

## 5. Account names

Only administrators can read users (`GET /users` and `GET /users/{id}` call `require_admin`), so trainers and clients cannot turn the ids in routines and reviews into names. The frontend is built against a proposed endpoint, open for any signed-in user:

```
GET /api/v1/users/names?ids=4,10,12
→ [{ "id_user": 4, "name": "Laura Pérez", "role": "TRAINER" }, ...]
```

Administrators see every name; trainers see administrators, trainers and clients; clients see administrators, trainers and themselves. Ids the caller may not see, or that do not exist, are left out.

- `shared/api/accountNamesApi.ts` (real), `accountNamesApi.mock.ts` (demo names for the mock trainers 10, 11, 12 and reviewer 20) and the selector.
- `shared/hooks/useAccountNames(ids)`: one cached request per screen, no retries. It returns an empty map while loading or when the lookup fails, and every screen falls back to "Entrenador #id" / "Revisor #id", so a missing name never blocks a page.

## 6. Routine names

Every routine has a name chosen by the trainer who generates it (backend issue #241: `routine.name`, 1 to 100 characters, not unique). Names are not unique, so screens that list routines also show a small grey "#id" next to the name, to tell two equal names apart.

- **Generation:** "Nombre de la rutina" is the first field of the form (`docs/frontend/routine-generation.md`). A replacement may send a new `name`; without it the successor keeps the replaced routine's name.
- **Reading:** every response that returns a routine carries `name` (`GET/POST /routines`, `pending-review`, `training-programs/{id}/routines`, `active-routine`; `successor_name` in the replacement response; `routine_name` in the REP-01 rows used by the REP-04 selector).
- **Fallback:** `shared/i18n/routineName.ts` turns a missing or blank name into "Rutina #id", so the screens keep working against a backend without #241. Every real adapter (shared routines, active routine, routine assignment, adjustments, reports) goes through it.
- **Where it shows:** routine, Mis rutinas and Revisión cards; the detail and client headers; the "Mi rutina actual" dashboard card (name, with the program as a chip); the assignment cards and picker ("name · program · date"); the REP-04 selector; adjustment requests.
