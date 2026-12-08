# Routine Navigation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Connect the E6-05 routine list and detail views to central navigation while obtaining only trainer-authorized programs and preserving backend authorization checks.

**Architecture:** Add a trainer-scoped backend query returning only active authorized program IDs and names. Expose it through the routines API and a TanStack Query hook, then connect the list and detail components through the existing central route registry and role/capability guards.

**Tech Stack:** Python/FastAPI, existing repository/use-case layers, React, TypeScript, React Router, TanStack Query, pytest, Vitest, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-01-routine-navigation-design.md`

## Global Constraints

- “Mantener el registro centralizado de rutas.”
- “No tratar `can_validate` como un rol independiente.”
- “No ampliar permisos basándose únicamente en comprobaciones visuales del frontend.”
- “No crear un segundo menú ni otro router.”
- “No consultar el catálogo global ni el endpoint administrativo de autorizaciones para poblar el selector.”
- “El backend permanece como autoridad para validar la autorización activa del entrenador en el programa concreto.”

## Review Focus

- A trainer with only global `can_validate` must see the list route but not the detail route; test list and detail capabilities independently in route/menu tests.
- A trainer whose capabilities are true because of a different program must not gain access to a requested program; test backend list authorization and detail generation authorization by exact program.
- Expired authorizations must not appear in the authorized-program response; test date boundaries in the use case/repository integration.
- Invalid, zero, negative, non-numeric, and missing routine identifiers must not trigger detail queries and must render the not-found state; test detail route params and disabled query.
- The new endpoint must return no global or unauthorized program metadata; test that response contains only authorized `id_workout_program` and `name` entries.

---

### Task 1: Trainer-authorized programs backend contract

**Files:**
- Modify: `backend/app/domain/repositories/workout_program_repository.py`
- Modify: `backend/app/infrastructure/persistence/repositories/workout_program_repository_sql.py`
- Modify: `backend/tests/unit/application/fakes/in_memory_workout_program_repository.py`
- Create: `backend/app/application/dto/authorized_training_program_dto.py`
- Create: `backend/app/application/use_cases/list_authorized_training_programs.py`
- Modify: `backend/app/adapters/dependencies.py`
- Modify: `backend/app/adapters/routers/training_programs.py`
- Test: `backend/tests/unit/application/test_list_authorized_training_programs.py`
- Test: `backend/tests/integration/application/test_authorized_training_programs_api.py`

**Interfaces:**
- Consumes: authenticated `ActorDTO`, `AuthorisationRepository`/existing program persistence conventions.
- Produces: `GET /training-programs/authorized` with `list[AuthorizedTrainingProgramDTO]`; each JSON entry is exactly `{id_workout_program: int, name: str}`. Repository query accepts `(id_trainer: int, on_date: date)` and returns matching persisted programs.

- [ ] **Step 1: Write failing unit tests** for trainer-only access, active authorizations with generation and/or validation permission, expired/future authorization exclusion, and non-trainer denial.
- [ ] **Step 2: Run the focused unit tests** and confirm they fail because the use case/contract is missing.
- [ ] **Step 3: Implement the authorized-program repository query and use case.** Filter on `start_date <= on_date`, `end_date IS NULL OR end_date >= on_date`, and at least one permission; return only program ID and name, ordered by name.
- [ ] **Step 4: Add failing-then-passing HTTP integration tests** for authenticated trainer response shape, no programs, non-trainer denial, and exclusion of unauthorized programs.
- [ ] **Step 5: Register `GET /authorized` before the dynamic `/{id_workout_program}` route**, wire dependencies, and return the exact DTO response.
- [ ] **Step 6: Run backend focused tests.**

Run the unit module from `backend/` with `PYTHONPATH=.`: `.\.venv\Scripts\python.exe -m unittest discover -s tests/unit/application -t tests -p test_list_authorized_training_programs.py`. Run the HTTP module from `backend/tests/` with `PYTHONPATH=..`: `..\.venv\Scripts\python.exe -m unittest integration.application.test_authorized_training_programs_api`
Expected: all selected tests pass.

### Task 2: Routine API and authorized-program query

**Files:**
- Modify: `frontend/src/features/routines/types.ts`
- Modify: `frontend/src/features/routines/routineApi.ts`
- Modify: `frontend/src/features/routines/routineApi.mock.ts`
- Modify: `frontend/src/features/routines/useRoutines.ts`
- Modify: `frontend/src/features/routines/routineApi.test.ts`
- Modify: `frontend/src/features/routines/routineApi.mock.test.ts`
- Modify: `frontend/src/features/routines/useRoutines.test.tsx`

**Interfaces:**
- Consumes: backend endpoint `GET /training-programs/authorized`.
- Produces: `AuthorizedRoutineProgram { id: string; name: string }`, `RoutineApi.listAuthorizedPrograms(): Promise<AuthorizedRoutineProgram[]>`, and `useAuthorizedRoutinePrograms()` with a stable query key.

- [ ] **Step 1: Add failing tests** for real response normalization, mock shape compatibility, HTTP error propagation, and TanStack Query success/error/cache behavior.
- [ ] **Step 2: Run the focused frontend tests** and confirm the missing contract/query causes the expected failures.
- [ ] **Step 3: Implement the response mapping, real and mock API operation, and selector compatibility** without adding a dependency.
- [ ] **Step 4: Add a central authorized-program query key and `useAuthorizedRoutinePrograms()`**; preserve existing routine keys and behavior.
- [ ] **Step 5: Run the focused API and hook tests.**

Run from `frontend/`: `npm run test -- src/features/routines/routineApi.test.ts src/features/routines/routineApi.mock.test.ts src/features/routines/useRoutines.test.tsx`
Expected: all selected tests pass.

### Task 3: Central route integration and navigation tests

**Files:**
- Modify: `frontend/src/app/routes.tsx`
- Modify: `frontend/src/app/routes.test.ts`
- Modify: `frontend/src/app/router.test.tsx`
- Modify: `frontend/src/features/routines/RoutineListContainer.tsx`
- Modify: `frontend/src/features/routines/RoutineListContainer.test.tsx`
- Modify: `frontend/src/features/routines/RoutineDetailContainer.tsx`
- Modify: `frontend/src/features/routines/RoutineDetailContainer.test.tsx`
- Modify: `frontend/src/features/routines/RoutineDetailView.tsx`
- Modify: `frontend/src/shared/i18n/messages.ts`

**Interfaces:**
- Consumes: `useAuthorizedRoutinePrograms()`, existing `useRoutines()` and `useRoutineDetail()`.
- Produces: `/routines` renders the data-backed list; `/routines/:id` renders the detail and is hidden from the menu. The list container obtains navigation with `useNavigate()` and authorized options with `useAuthorizedRoutinePrograms()`. The detail container obtains `id` with `useParams()` and passes it to `useRoutineDetail(id)`, which disables invalid IDs. List guard: `roles: ['trainer']`, `capabilities: ['can_generate', 'can_validate']`. Detail guard: `roles: ['trainer']`, `capabilities: ['can_generate']`.

- [ ] **Step 1: Write failing route/menu tests** asserting the list and detail route components, detail `hideInMenu`, trainer-only access, list access with `can_validate` alone, and detail denial with `can_validate` alone.
- [ ] **Step 2: Write failing navigation tests** for opening a row's detail, returning to `/routines`, and invalid/missing detail IDs rendering not-found without issuing an enabled detail query.
- [ ] **Step 3: Replace the list's injected program options with `useAuthorizedRoutinePrograms()`** in its container; show the shared loading/error states for that request and pass only returned options into the existing view.
- [ ] **Step 4: Use `useNavigate()` in the list container to open `/routines/${routineId}` and add a localized `Link` back to `/routines` in the detail view.**
- [ ] **Step 5: Resolve the detail ID with `useParams()` in the detail container.** An invalid ID must stay disabled in the existing query hook and render the existing not-found state.
- [ ] **Step 6: Register both routes centrally** with the independent guards above; do not alter unrelated menu entries.
- [ ] **Step 7: Run focused frontend tests and the route suite.**

Run from `frontend/`: `npm run test -- src/app/routes.test.ts src/app/router.test.tsx src/features/routines/RoutineListContainer.test.tsx src/features/routines/RoutineDetailContainer.test.tsx`
Expected: all selected tests pass.

### Task 4: Integration verification

**Files:**
- No new files.

- [ ] **Step 1: Run the complete frontend test suite.**

Run from `frontend/`: `npm run test`
Expected: all frontend tests pass.

- [ ] **Step 2: Run frontend typecheck, lint, formatting, and build.**

Run from `frontend/`: `npm run typecheck`; `npm run lint`; `npm run format:check`; `npm run build`
Expected: all commands pass.

- [ ] **Step 3: Run backend test suite relevant to program authorization and routine consultation.**

Run the unit module from `backend/` with `PYTHONPATH=.` as above. Run the HTTP modules from `backend/tests/` with `PYTHONPATH=..`: `..\.venv\Scripts\python.exe -m unittest integration.application.test_authorized_training_programs_api integration.application.test_routine_consultation_api integration.application.test_routines_api`
Expected: all selected authorization and routine endpoint tests pass.
