# Exercises

How the Ejercicios screen (`/exercises`) lets trainers register and reclassify exercises and lets everyone consult the exercise bank, the backend contract it uses, and the known backend gaps.

**Requirements:** RF-11, RF-12, RF-13, RF-14, RF-15.

## 1. Who can do what

| Action                                   | Administrator | Trainer (and room chief) | Client |
| ---------------------------------------- | :-----------: | :----------------------: | :----: |
| Consult the exercise bank (RF-13)        |       ✔       |            ✔             |   —¹   |
| Register an exercise (RF-11, RF-12)      |       —       |            ✔             |   —    |
| Reclassify an exercise (RF-15)           |       —       |    ✔ only the creator    |   —    |
| Delete an exercise                       |  ✔ if unused  |            —             |   —    |
| Prevent duplicates, name + group (RF-14) |    backend    |         backend          |   —    |

¹ The route is registered for trainers and administrators only.

- **Nuevo ejercicio** is shown only to trainers. The backend also rejects anyone else (`403`).
- Each card shows the exercise name with the creator under it, the type and intensity labels followed by the muscle group as a soft lavender tag, and the registration date.
- **Reclasificar** is a button only on the signed-in trainer's own cards. It is the only card action, so it is a button rather than a "⋯" menu.
- **Eliminar** is a button on every card, for administrators only. It asks for confirmation; the backend refuses exercises that a routine uses (`409 BUSINESS_RULE_VIOLATION`), and the screen then says "No puedes eliminar este ejercicio porque está usado en rutinas." above the cards. In the mock, the seed exercises count as used by the demo routines, so only exercises registered during the demo can be deleted.
- The creator and the registration date are set by the backend: the creator comes from the token and the date defaults to today.

## 2. Pieces

The data layer lives in `shared/` because the routine screens also read the exercise catalog (features may only import from `shared/`). The rest is in `features/exercises/`.

| Piece                 | File                               | Job                                                                                             |
| --------------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------- |
| Contract              | `shared/types/exercise.ts`         | `Exercise`, `ExerciseCreateInput`, `ExerciseApi`, `EXERCISE_ERROR_CODES`.                       |
| HTTP adapter          | `shared/api/exerciseApi.ts`        | Sends snake_case bodies and maps snake_case answers to the camelCase model.                     |
| In-memory API         | `shared/api/exerciseApi.mock.ts`   | Seeded from the shared demo catalog, so routines find their exercises; backend rules and codes. |
| Hooks                 | `shared/hooks/useExercises.ts`     | List, catalogs, `useCreateExercise`, `useUpdateExerciseClassification`.                         |
| Error messages        | `api/exerciseErrorMessage.ts`      | Error code (then HTTP status) → Spanish text; a duplicate names the existing exercise.          |
| Form rules            | `exerciseFormRules.ts`             | Pure validation (name required, at most 150 characters; the three selects required).            |
| Classification fields | `ExerciseClassificationFields.tsx` | Muscle group, type and intensity selects, shared by both forms.                                 |
| Create form           | `ExerciseCreateForm.tsx`           | Name, optional description and classification.                                                  |
| Reclassify form       | `ExerciseForm.tsx`                 | Read-only name and description, editable classification.                                        |
| Screen                | `ExercisesView.tsx`                | Header ("Exportar PDF", "Nuevo ejercicio"), cards and both modals.                              |

## 3. Backend contract

| Operation  | Endpoint                             | Body                                                                   |
| ---------- | ------------------------------------ | ---------------------------------------------------------------------- |
| List       | `GET /exercises`                     | —                                                                      |
| Catalogs   | `GET /catalogs/exercises`            | —                                                                      |
| Register   | `POST /exercises`                    | `{ name, description?, exercise_type, intensity, muscle_group_id }`    |
| Reclassify | `PUT /exercises/{id}/classification` | `{ exercise_type, intensity, muscle_group_id }` (unknown fields → 422) |
| Delete     | `DELETE /exercises/{id}`             | — (administrators only; 409 when a routine uses the exercise)          |

Error codes the screen understands: `EXERCISE_DUPLICATE` (409, `details.existing.name` names the conflicting exercise), `MUSCLE_GROUP_NOT_FOUND` and `EXERCISE_NOT_FOUND` (404), `PERMISSION_DENIED` (403), `BUSINESS_RULE_VIOLATION` (409 on delete), `INVALID_INPUT` and `VALIDATION_ERROR` (422). The backend's English messages are never shown.

## 4. Known backend gap

Backend issue [#238](https://github.com/el-M0ya/Base_de_Batos/issues/238) affects `POST /exercises`, `GET /exercises` and `GET /catalogs/exercises`:

- They use a development stub instead of the token. Locally, every request counts as user 1 with role trainer, so new exercises are saved under the wrong creator (and their real author cannot reclassify them). Outside development they answer `500`.
- They do not translate application errors, so a duplicate, a missing muscle group or a non-trainer caller comes back as `500 INTERNAL_ERROR`. Until that is fixed the form shows the generic "No se pudo registrar el ejercicio." instead of the specific message.

The frontend already follows the documented contract (section 3), so nothing changes here once #238 is fixed.
