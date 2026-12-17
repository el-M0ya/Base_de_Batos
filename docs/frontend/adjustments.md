# Routine adjustment requests

How the adjustment request and resolution screens are organized (E8-08, #132), the rules they enforce, the API contract they expect from the backend (E8-07, #131), and the open questions.

**Status:** both screens work against the in-memory API (`VITE_API_MODE=mock`). The HTTP adapter is written against the contract in section 4, which the backend has not implemented yet.

**Requirements:** RF-32, RF-33, RF-34, RF-27, R12, U-11.

## 1. Flow

1. **Client** (`/adjustments`, role `client`) picks one of their currently assigned routines, writes the reason and chooses the trainer who will handle it.
2. **Trainer** (`/assigned-adjustments`, role `trainer`, including room chiefs) sees only the requests addressed to them and opens **Resolver** on an open one.
3. The trainer edits a copy of the original routine's composition (remove, reorder, change sets, repetitions or rest) and describes the adjustment.
4. The backend creates a new routine from the original with that composition, closes the old assignment, assigns the new routine to the client and records the result.
5. The client sees the request as **Resuelta**; **Ver detalle** shows the reason, the description and the resulting routine.

Adjusting never means picking another existing routine, and it never adds exercises: it starts from the original routine.

## 2. Pieces

```
features/adjustments/
├─ api/          data layer: contract, HTTP adapter, mock, selector, hooks, error messages
├─ components/   pieces shared by both screens
├─ client/       client screen
└─ trainer/      trainer screen
```

| Piece              | File                                    | Job                                                                                                                                                                                                                                                                                      |
| ------------------ | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Contract           | `api/types.ts`                          | Domain types, `AdjustmentApi`, error codes, R12 helpers (`isOpenAdjustmentStatus`).                                                                                                                                                                                                      |
| HTTP adapter       | `api/adjustmentApi.ts`                  | Maps the backend's snake_case payloads (section 4) to the camelCase model.                                                                                                                                                                                                               |
| In-memory API      | `api/adjustmentApi.mock.ts`             | Demo data and the same rules as the backend, including the resolve transaction.                                                                                                                                                                                                          |
| Selector           | `api/adjustmentApiSelector.ts`          | Real adapter when `VITE_API_MODE=real`, mock otherwise.                                                                                                                                                                                                                                  |
| Hooks              | `api/useAdjustments.ts`                 | TanStack Query queries and mutations; every key starts with `'adjustments'`.                                                                                                                                                                                                             |
| Error messages     | `api/adjustmentErrorMessage.ts`         | Error code (or HTTP status as fallback) → Spanish text from `messages.ts`.                                                                                                                                                                                                               |
| Card list          | `components/AdjustmentCardList.tsx`     | One `RecordCard` per request, newest first (`adjustmentListOrder.ts`): program icon and name, routine, counterpart, status icon (`hideLabel`: the text is only for screen readers and the tooltip), request date and one button (**Resolver** or **Ver detalle**). Used by both screens. |
| Detail dialog      | `components/AdjustmentDetailDialog.tsx` | Reason and result of a request (keeps the cards short).                                                                                                                                                                                                                                  |
| Summary            | `components/AdjustmentSummary.tsx`      | Total, pending (pending + in progress) and resolved counts.                                                                                                                                                                                                                              |
| Client screen      | `client/ClientAdjustmentsView.tsx`      | History, summary, request dialog and form.                                                                                                                                                                                                                                               |
| Trainer screen     | `trainer/AssignedAdjustmentsView.tsx`   | Assigned requests, resolution dialog and form.                                                                                                                                                                                                                                           |
| Composition editor | `trainer/CompositionEditor.tsx`         | Controlled editor; its pure logic (text drafts, move, remove, validate) is in `compositionDraft.ts`.                                                                                                                                                                                     |

## 3. Rules enforced

| Rule                                                                                                          | UI                                                                                  | Server (mock today, backend later)      |
| ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | --------------------------------------- |
| R12: one open request (pending or in progress) per client and routine                                         | The form warns as soon as such a routine is selected and disables submit            | `409 PENDING_REQUEST_EXISTS`            |
| The routine must be currently assigned to the client                                                          | Only open assignments are offered                                                   | `422 ROUTINE_NOT_ASSIGNED`              |
| RF-34: only the selected trainer resolves                                                                     | The list only has the trainer's requests; **Resolver** only on their open ones      | `403 TRAINER_MISMATCH` (the real check) |
| A request is resolved once (U-11)                                                                             | Resolved cards only offer **Ver detalle**                                           | `409 REQUEST_NOT_OPEN`                  |
| Composition: only original exercises, no duplicates, at least one; `sets > 0`, `repetitions > 0`, `rest >= 0` | Editor cannot add exercises nor remove the last one; fields validated before submit | `422 INVALID_COMPOSITION`               |

The UI checks are conveniences; the backend must enforce every rule, because the API can be called directly.

## 4. Proposed API contract (E8-07)

Base path `/api/v1/adjustment-requests`. Field names follow the backend entities `AdjustmentRequest` and `AdjustmentResult`; composition entries reuse the shape of `CompositionEntry` in `routers/assignments.py`. The `*_name` fields are joined in so the screens need no extra requests.

| Method | Path                                 | Used for                                                                          |
| ------ | ------------------------------------ | --------------------------------------------------------------------------------- |
| GET    | `/client/{id_client}`                | Client history                                                                    |
| GET    | `/trainer/{id_trainer}`              | Requests addressed to a trainer                                                   |
| GET    | `/client/{id_client}/options`        | `{ routines: [{id, name}], trainers: [{id, name}] }`; routines = open assignments |
| GET    | `/{id_request}/original-composition` | Composition of the routine to adjust                                              |
| POST   | `/`                                  | Create a request                                                                  |
| POST   | `/{id_request}/result`               | Resolve a request                                                                 |

**Request** (list items and responses of both POSTs):

```json
{
  "id_request": 7,
  "id_client": 3,
  "client_name": "…",
  "id_routine": 9,
  "routine_name": "…",
  "id_workout_program": 4,
  "program_name": "…",
  "id_trainer": 2,
  "trainer_name": "…",
  "reason": "…",
  "request_date": "2026-11-25",
  "status": "PENDING",
  "result": null
}
```

`id_workout_program` and `program_name` are the program of the routine to adjust (the card's icon and eyebrow). The backend sends them since #294; the adapter still treats them as optional, and without them the card shows the plain program icon and no program line.

`status` is one of `PENDING`, `IN_PROGRESS`, `RESOLVED`, `CANCELLED`. When resolved, `result` is
`{ "adjustment_description", "response_date", "id_trainer_resolver", "trainer_resolver_name", "id_routine_resulting", "routine_resulting_name" }`.

**Composition entry:** `{ "id_exercise", "exercise_name", "execution_order", "sets", "repetitions", "rest_seconds" }` (`exercise_name` only in responses).

**Create body:** `{ "id_client", "id_routine", "id_trainer", "reason" }`.

**Resolve body:**

```json
{
  "id_trainer_resolver": 2,
  "adjustment_description": "…",
  "composition": [
    {
      "id_exercise": 5,
      "execution_order": 1,
      "sets": 3,
      "repetitions": 12,
      "rest_seconds": 60
    }
  ]
}
```

In **one transaction** the backend must:

1. Create the new routine from the original (origin = original routine, RF-27) and insert its `contains` rows from `composition`.
2. Close the client's open assignment of the original routine (`fecha_fin = today`; never delete it, sessions and reports depend on it).
3. Assign the new routine to the client.
4. Insert the `adjustment_result` with `id_routine_resultante` = the new routine, and mark the request `RESOLVED`.

**Errors:** `{ "message", "code", "details" }` with the codes in section 3 (and `INVALID_INPUT`, `REQUEST_NOT_FOUND`, `TRAINER_NOT_FOUND`). If the backend sends generic codes such as `PERMISSION_DENIED`, the frontend falls back on the HTTP status (`adjustmentErrorMessage.ts`).

## 5. Trying it

`npm run dev` with `VITE_API_MODE=mock` (or unset). Demo users: `client@forjafit.demo` / `client2026`, `trainer@forjafit.demo` / `trainer2026`, `chief@forjafit.demo` / `chief2026`. Data lives in memory: a reload restores it; logging out and in without reloading keeps changes, so a request can be followed from client to trainer and back.

## 6. Open questions and limitations

- **To confirm with the team:** the new routine is created approved and belongs only to that client, not to the program.
- **To confirm:** the resulting routine's name. The mock uses `<original> (ajustada)`.
- **To confirm:** a trainer may resolve without changing the composition (there is no "reject" path today).
- `httpClient` reads `code` at the top level of an error body, while `routers/_errors.py` nests it under `detail`; until that is aligned, the status fallback is what the user sees.
- When E8-04 (client assigned routines) exists, its active-routine query must be refreshed after a resolution, since the client's active routine changes.
