# Routine generation form

How the trainer's routine generation screen is organized (E6-04, #119), the rules it enforces, the backend endpoints it uses (E6-03), how it decides which programs to offer, and the open questions.

**Status:** the screen works against the in-memory API (`VITE_API_MODE=mock`) and ships HTTP adapters for the existing backend endpoints (section 4). Only one backend change is pending, and the screen already handles both cases (section 5).

## 1. Flow

Route `/generate-routine`, menu entry **Generar rutina**, for trainers with the `can_generate` capability (RF-18).

1. The trainer **names the routine** (required, at most 100 characters; trainers and clients see it everywhere) and picks one of their **authorized programs**. The program's muscle groups appear as read-only tags: the routine must cover what the program covers, so they cannot be edited here (RF-20).
2. They choose the **target intensity** (Baja / Media / Alta) and the **number of exercises** (1 to 20, 8 by default).
3. They set the **share of each exercise type** with three independent sliders in 5 % steps. A split bar shows the distribution live, and the total turns red while it is not 100 % (RF-21). **Limpiar** restores 50 / 30 / 20.
4. **Generar rutina** sends the request; the button shows "Generando…" and the form is locked meanwhile.
5. On success a **result card replaces the form**: "Rutina «name» generada", program, intensity, number of exercises, the exercises by name in execution order, and the prescription. The routine starts as a **draft** (`DRAFT`), which the card says.
   - **Enviar a revisión** (main action) sends it to the review queue (`POST /routines/{id}/submit-for-review`); the status line then reads "Enviada a revisión: un jefe de sala la validará." and **Ver rutina** becomes the main action.
   - **Generar otra** brings the form back with the same settings.
   - **Ver rutina** opens the routine detail (`/routines/:id`, E6-05), where a draft can also be sent to review.
6. On failure an alert above the form explains what happened; when the catalog cannot fill one exercise type, it names that type (CA-06).

The backend offers a single generation strategy (`balanced`), so the form has no strategy selector.

## 2. Pieces

```
features/routine-generation/
├─ api/                         lookups (contract, HTTP adapter, mock, selector), hooks, error messages
├─ components/                  pieces of the screen: sliders, intensity, muscle-group tags, result card
├─ generationForm.ts            form values, defaults, validation, request building (no React)
├─ RoutineGenerationForm.tsx    the form (presentational)
├─ RoutineGenerationView.tsx    the screen (presentational)
└─ RoutineGenerationPage.tsx    the container: data, state, submit, navigation
```

| Piece            | File                                   | Job                                                                                                                      |
| ---------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Generation call  | `shared/api/routines.ts`               | `generateRoutine` on the shared `RoutineApi`; reuses the routine mapping of `GET /routines/{id}`.                        |
| Generation mock  | `shared/api/routines.mock.ts`          | Same checks, order, status codes and largest-remainder split as the backend; keeps generated routines for the detail.    |
| Demo catalog     | `shared/api/routineCatalog.mock.ts`    | Programs' muscle groups and exercises, shared by both mocks so names and ids always agree.                               |
| Lookups contract | `api/types.ts`                         | `RoutineGenerationApi` (program muscle groups, exercise names) and the backend error codes.                              |
| Lookups adapter  | `api/routineGenerationApi.ts`          | `GET /training-programs/{id}` and `GET /exercises`.                                                                      |
| Lookups mock     | `api/routineGenerationApi.mock.ts`     | Reads the demo catalog.                                                                                                  |
| Hooks            | `api/useRoutineGeneration.ts`          | Programs (filtered by `selectGenerationPrograms`), muscle groups, exercise names, generation; refreshes routine queries. |
| Error messages   | `api/routineGenerationErrorMessage.ts` | "Not enough … exercises" → type named in Spanish; then error code, then HTTP status → text from `messages.ts`.           |
| Form logic       | `generationForm.ts`                    | Defaults, limits, `validateGenerationForm`, `proportionTotal`, `toGenerateRoutineInput`.                                 |
| Form             | `RoutineGenerationForm.tsx`            | Program select + tags, intensity, count, sliders, submit; disabled while the split is not 100 %.                         |
| Proportions      | `components/ProportionSliders.tsx`     | Three sliders, split bar, total, **Limpiar**.                                                                            |
| Intensity        | `components/IntensityToggle.tsx`       | Native radio buttons styled as a segmented control.                                                                      |
| Muscle groups    | `components/MuscleGroupTags.tsx`       | Loading, error, "no groups" warning or green tags.                                                                       |
| Result           | `components/GeneratedRoutineCard.tsx`  | Summary, named exercises, prescription (once when shared), next steps; takes the focus.                                  |
| Screen           | `RoutineGenerationView.tsx`            | One block at a time: load error, loading, no programs, result, or alert + form.                                          |
| Container        | `RoutineGenerationPage.tsx`            | Owns the values (so "Generar otra" keeps them), validates on submit, maps errors, navigates to the detail.               |

**Container / presentational:** only `RoutineGenerationPage` uses hooks; the view, the form and the components receive data and callbacks through props.

## 3. Rules enforced

| Rule                                                        | UI                                                   | Server (mock today, backend for real) |
| ----------------------------------------------------------- | ---------------------------------------------------- | ------------------------------------- |
| Only trainers with a generation authorization use the form  | Route and menu entry need `trainer` + `can_generate` | 403 per program                       |
| The routine has a name of 1 to 100 characters (#241)        | Message under the field on submit; `maxLength` 100   | 422                                   |
| A program must be chosen                                    | Message under the select on submit                   | 422 (schema)                          |
| Number of exercises is a whole number > 0                   | 1 to 20, message under the field on submit           | 422                                   |
| Proportions add up to exactly 1                             | Red total and disabled button until 100 %            | 422                                   |
| The program covers at least one muscle group                | Warning instead of tags, disabled button             | 409                                   |
| Enough exercises of each type in the covered groups (CA-06) | Server error naming the type                         | 422                                   |
| Muscle groups come from the program                         | Read-only tags; the request does not send them       | Taken from the program                |

The UI checks are conveniences; the backend enforces every rule.

## 4. Backend endpoints used

Base path `/api/v1`.

| Method | Path                               | Used for                                                       |
| ------ | ---------------------------------- | -------------------------------------------------------------- |
| GET    | `/training-programs/authorized`    | Programs the trainer may use (section 5)                       |
| GET    | `/training-programs/{id}`          | Muscle groups of the selected program (`muscle_groups`)        |
| POST   | `/routines/`                       | Generate                                                       |
| GET    | `/exercises`                       | Exercise names for the result (the response only carries ids)  |
| POST   | `/routines/{id}/submit-for-review` | "Enviar a revisión": `DRAFT` → `PENDING_REVIEW` (creator only) |

**Request body:**

```json
{
  "name": "Fuerza tren superior",
  "id_workout_program": 1,
  "total_exercises": 8,
  "target_intensity": "medio",
  "exercise_type_proportions": {
    "fuerza": "0.50",
    "cardio": "0.30",
    "flexibilidad": "0.20"
  }
}
```

- `name` is trimmed before sending. The backend field is requested in issue #241; until it exists, FastAPI rejects the extra field (`extra="forbid"`), so generation only works in mock mode until #241 is merged.
- `target_intensity` is `bajo`, `medio` or `alto`; the type keys are `fuerza`, `cardio`, `flexibilidad`.
- The form works in whole percentages; the adapter converts them to fractions **sent as strings**, so the backend's `Decimal` receives the exact value (it rejects any sum that is not exactly 1).
- `strategy_name` (default `balanced`) and `generation_date` (default today, on the server) are not sent.

**Response:** the same shape as `GET /routines/{id}`: status `DRAFT`, parameters (ratios as percentages, intensity as `LOW` / `MEDIUM` / `HIGH`), composition (exercise id, order, sets, repetitions, rest) and the block structure. Today every exercise gets 3 × 10 with 60 s rest.

**Errors:** this router answers `{ "message", "code", "details" }`. The screen reads, in order:

| Case                                       | Status / code                            | Message                                     |
| ------------------------------------------ | ---------------------------------------- | ------------------------------------------- |
| `Not enough <type> exercises: …` (CA-06)   | 422 `INVALID_INPUT`                      | Names the type; suggests lowering its share |
| No active generation authorization         | 403 `PERMISSION_DENIED`                  | Not authorized for this program             |
| Unknown program                            | 404                                      | The program no longer exists                |
| No muscle groups, or no exercises for them | 409 `BUSINESS_RULE_VIOLATION`            | The program has no exercises for its groups |
| Other invalid parameters / schema errors   | 422 `INVALID_INPUT` / `VALIDATION_ERROR` | Check the parameters                        |
| Network failure, anything else             | 0, 5xx                                   | Connection error / generic retry message    |

## 5. Which programs are offered

`GET /training-programs/authorized` returns the programs where the trainer has an active authorization to generate **or** validate, without saying which. A validate-only program would be offered and then refused with a 403 on submit. A backend change has been requested so each item reports `can_generate` (and `can_validate`). Meanwhile:

- `selectGenerationPrograms` drops programs with `canGenerate: false`. When the flag is missing it keeps them all and marks the list as unverified.
- An unverified list shows a hint under the select ("if you can only validate in some of these programs, you will be told when generating"), and a 403 shows a clear message.
- The mock already sends the flag, so in mock mode "Movilidad" (validate-only) is not offered and the hint does not appear.

When the backend sends the flag, the filter starts working and the hint disappears, with no frontend change.

## 6. Phone layout

The PC and mobile prototypes have the same elements in the same order, so CSS media queries at `40rem` (the `PHONE_MEDIA_QUERY` width) rearrange them; no second component is rendered:

- intensity and exercise count, and the three sliders, stack;
- the form loses its outer card so the fields use the full width, and the submit button is full width;
- the result card keeps the three-column summary and puts **Generar otra** / **Ver rutina** side by side.

## 7. Trying it

`npm run dev` with `VITE_API_MODE=mock` (or unset) and log in as `trainer@forjafit.demo` / `trainer2026`. The demo data covers:

- **Fuerza**: generates normally (8 exercises at 50 / 30 / 20 → 4 / 2 / 2).
- **Fuerza** with 30 / 30 / 40: only two flexibility exercises exist, so the CA-06 error names _flexibilidad_.
- **Acondicionamiento general**: covers no muscle group, so the form warns and blocks.
- **Movilidad**: validate-only, so it is not offered.

Administrators and clients do not see the menu entry and cannot open the route. Generated routines live in memory: a reload clears them.

## 8. Open questions and known gaps

- **Backend:** `/training-programs/authorized` should report `can_generate` / `can_validate` per program (section 5).
- **Backend:** a 409 covers two cases (the program covers no muscle group, or the groups have no exercises) with the same code; the form prevents the first one, so the message focuses on the second.
- **Mock only:** the routine detail screen (E6-05) names exercises through the `exercises` feature, whose demo ids differ from this demo catalog, so in mock mode it shows "Ejercicio #101" for a generated routine. With the backend both read the same catalog.
- **Outside this feature:** the shared `replaceRoutine` (E7) sends `exercise_type_proportions` as 0–100, but the backend runs replacement through the same generation use case, which expects fractions that add up to 1.
