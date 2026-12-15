# Home page ("Inicio") dashboard

What the home page shows to each role, how its cards are organized, the backend endpoints each card uses, and the open questions.

**Status:** every card works against the in-memory API (`VITE_API_MODE=mock`). Against the real backend, the two adjustment cards show their error state until the adjustment endpoints exist (E8-07, #131); the other cards use endpoints that already exist (section 4).

## 1. What each role sees

`/` shows the public landing page without a session and this dashboard with one (`app/router.tsx`). The page opens with a hero card (today's date, a greeting for the time of day, the email and role, a line per role and the role's main action button) and, below, a few cards with what is pending for that role. The cards show what the menu cannot: counts, the next items to handle and current data.

The greeting adds the account name ("Buenas tardes, Laura Pérez") when `GET /users/names` returns it, and stays short otherwise. Main action: administrator "Gestionar usuarios", trainer with `can_generate` "Generar rutina", room chief without it "Revisar rutinas", client "Ver mi rutina"; a trainer without capabilities gets none.

Trainers also get two quick links under the hero, "Asignar rutina" (`/routine-assignments`) and "Inscribir cliente" (`/enrollments`), the screens #247 opens to them (`app/home/shortcutsForRole.ts`, `HomeShortcuts.tsx`). They are links, not cards, because nothing is waiting in them: a card like "Clientes sin rutina activa" would need one request per client, since active assignments are only listed per client. Administrators reach both screens from the menu.

| Role                                     | Cards                                               |
| ---------------------------------------- | --------------------------------------------------- |
| Administrator                            | Usuarios activos, Cobertura de programas            |
| Room chief (trainer with `can_validate`) | Rutinas por revisar, Mis rutinas, Ajustes asignados |
| Trainer (with `can_generate`)            | Mis rutinas, Ajustes asignados                      |
| Client                                   | Mi rutina actual, Mi última solicitud de ajuste     |

"Mis rutinas" needs `can_generate`; "Rutinas por revisar" needs `can_validate`.

The role chip says "Jefe de sala" for a trainer with `can_validate`, as in the prototypes.

## 2. Pieces

Each card belongs to the feature that owns its data and reuses that feature's queries, so the dashboard and the full screen share their cache. `app/home/DashboardView.tsx` only decides which cards to show; it lives in `app/` because it puts together pieces of several features, like `routes.tsx`, and features never import each other.

| Piece                   | File                                                          | Job                                                                                                             |
| ----------------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Page                    | `app/home/DashboardView.tsx`                                  | Hero and the cards for the role (`roleCards`).                                                                  |
| Hero                    | `app/home/HomeHero.tsx`, `app/home/homeGreeting.ts`           | Date, greeting by hour, account, role line and main action (pure helpers in `homeGreeting.ts`).                 |
| Rows                    | `shared/components/dashboard/DashboardRow(List).tsx`          | Clickable items inside a card (lighter than `ListCard`: no own border).                                         |
| Bar                     | `shared/components/dashboard/SegmentedBar.tsx`                | Colored split with a legend that carries every number as text.                                                  |
| Empty state             | `shared/components/dashboard/DashboardEmpty.tsx`              | Green check ("nothing pending") or neutral icon ("nothing yet").                                                |
| Mis rutinas             | `features/routines/dashboard/MyRoutinesCard.tsx`              | Counters by status (`routineCounts.ts`) and the three newest routines of `useMyRoutines()`.                     |
| Card frame              | `shared/components/dashboard/DashboardCard.tsx`               | Title with icon; loading placeholder, error with "Reintentar", or the content and an optional "Ir a …" link.    |
| Card status             | `shared/components/dashboard/dashboardCardStatus.ts`          | One or more query states → `loading`, `error` or `ready` (any error wins; waits for every query).               |
| Big number              | `shared/components/dashboard/DashboardStat.tsx`               | "3 rutinas esperan tu revisión" as one sentence.                                                                |
| Rutinas por revisar     | `features/routines-review/dashboard/PendingReviewsCard.tsx`   | Count of `usePendingReviews()`.                                                                                 |
| Ajustes asignados       | `features/adjustments/trainer/AssignedAdjustmentsCard.tsx`    | Open requests (pending or in progress) of `useTrainerAdjustments()`.                                            |
| Mi última solicitud     | `features/adjustments/client/LatestAdjustmentCard.tsx`        | Newest request of `useClientAdjustments()` by request date, with `AdjustmentStatusBadge`.                       |
| Usuarios activos        | `features/users/dashboard/UserTotalsCard.tsx`                 | `countUsers()` (`userTotals.ts`) over `useUserList()`, a read-only TanStack Query hook (`useUsers` also edits). |
| Programas sin cobertura | `features/program-access/dashboard/UncoveredProgramsCard.tsx` | `findCoverageGaps()` (`api/coverage.ts`) over the programs and every authorization.                             |
| Mi rutina actual        | `features/active-routine/dashboard/ActiveRoutineCard.tsx`     | The client's active routine with every exercise; new feature, see below.                                        |

The active routine's data layer lives in `shared/` because the REP-04 report also uses it: `shared/types/activeRoutine.ts` (contract), `shared/api/activeRoutineApi.ts` (HTTP adapter), `shared/api/activeRoutineApi.mock.ts`, `shared/api/activeRoutineApiSelector.ts` and `shared/hooks/useActiveRoutine.ts`. `features/active-routine/` keeps only the dashboard card.

## 3. Rules

- **One card, one failure.** Each card loads its own data, so a failing request only shows the error in that card; "Reintentar" refetches its queries.
- **Empty states** come from the prototypes. Count cards without anything pending show a sentence and no link. The adjustment card of a client always links to "Ajustes de rutina" ("Ver mis ajustes" or "Solicitar un ajuste"). "Usuarios activos" has no empty state: the administrator viewing it is an active account.
- **Coverage.** A program is uncovered when, today, no authorization in effect lets a trainer generate its routines, or none lets one validate them. An authorization is in effect from its start date to its end date, both included, or with no end. Permissions of different trainers add up.
- **Active accounts.** "Usuarios activos" counts accounts with status `active` per role (room chiefs are trainers) and shows the deactivated ones apart, only when there are some.
- **Latest request.** Picked by request date, so it does not depend on the order the API returns.

## 4. Backend endpoints used

| Card                    | Endpoint                                                                   | Notes                                                                                                    |
| ----------------------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Rutinas por revisar     | `GET /routines/pending-review`                                             | Only routines of programs the user may validate, so it matches "Revisión de rutinas".                    |
| Ajustes asignados       | `GET /adjustment-requests/trainer/{id}`                                    | **Not implemented yet** (proposed contract in `adjustments.md`, E8-07 #131).                             |
| Mi última solicitud     | `GET /adjustment-requests/client/{id}`                                     | **Not implemented yet**, same contract.                                                                  |
| Usuarios activos        | `GET /users`                                                               | Administrator only.                                                                                      |
| Programas sin cobertura | `GET /training-programs`, `GET /authorisations`                            | Through the program-access adapter (form options and authorization list).                                |
| Mi rutina actual        | `GET /assignments/clients/{id}/active-routine`                             | 404 means the client has no active routine: the card shows its empty state, not an error.                |
|                         | `GET /assignments/client/{id}`, `GET /training-programs`, `GET /exercises` | The routine only carries ids; these three run in parallel for the dates, the program and exercise names. |

A client's id is their user id (the backend checks `actor.id_user == id_client`), so the cards pass the session's `user.id`. `toActiveRoutine()` does the join as a pure function: it sorts the composition by `execution_order` and falls back to "Programa #id" / "Ejercicio #id" when a name is missing.

## 5. Layout

Staff cards fill as many columns of at least `20rem` as fit (two or three on desktop, one on phones) and come in one after the other. Each card has an accent color (icon square and a soft glow at the top); the client's routine has the stronger glow of the page's main card. Count cards list the next three items as rows (oldest pending first; newest for "Mis rutinas"). The client's routine takes two of three columns from `64rem` (the adjustment card takes the third) and both stack below. On phones the exercise chips move under the exercise name, following `frontend_models/dashboard/mobile_client`. Prototypes: `frontend_models/dashboard/{pc_client,mobile_client,trainer_view,admin-roomchief_view}`.

Redesigned in the style of the routine pages (`RoutineHero`, summary tiles, `ListCard`): glow instead of drop shadows, no hover on the exercise rows (they are not clickable), and no empty state for "Usuarios activos".

## 6. Trying it

`npm run dev` with `VITE_API_MODE=mock` (or unset) and log in with the demo accounts:

| Account                 | Password      | Shows                                                    |
| ----------------------- | ------------- | -------------------------------------------------------- |
| `admin@forjafit.demo`   | `admin2026`   | Account totals and three programs without full coverage. |
| `chief@forjafit.demo`   | `chief2026`   | Three routines to review and their assigned adjustments. |
| `trainer@forjafit.demo` | `trainer2026` | Two open adjustment requests.                            |
| `client@forjafit.demo`  | `client2026`  | A six-exercise routine and a pending adjustment request. |

## 7. Open questions and known gaps

- **Backend (#131):** without the adjustment endpoints, "Ajustes asignados" and "Mi última solicitud de ajuste" show their error state in real mode.
- **Backend, optional:** `GET /assignments/clients/{id}/active-routine` could include the program name, the exercise names and the assignment dates. The card would then need one request instead of four; the frontend join keeps working meanwhile.
- **Coverage and inactive trainers:** an authorization of a deactivated trainer still counts as coverage, because the authorization list does not say whether the trainer is active.
- **Greeting:** `/auth/me` returns no name; the name comes from `GET /users/names` (`useAccountNames`). Without it the title is only the greeting and the email shows below.
