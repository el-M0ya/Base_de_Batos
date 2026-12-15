# Exercises

How the Ejercicios screen (`/exercises`) lets trainers register and reclassify exercises and lets everyone consult the exercise bank, the backend contract it uses, and the known backend gaps.

**Requirements:** RF-11, RF-12, RF-13, RF-14, RF-15.

## 1. Who can do what

| Action                                   | Administrator | Trainer (and room chief) | Client |
| ---------------------------------------- | :-----------: | :----------------------: | :----: |
| Consult the exercise bank (RF-13)        |       ✔       |            ✔             |   —¹   |
| Register an exercise (RF-11, RF-12)      |       —       |            ✔             |   —    |
| Reclassify an exercise (RF-15)           |       —       |    ✔ only the creator    |   —    |
| Prevent duplicates, name + group (RF-14) |    backend    |         backend          |   —    |

¹ The route is registered for trainers and administrators only.

- **Nuevo ejercicio** is shown only to trainers. The backend also rejects anyone else (`403`).
- **Reclasificar** appears in the "⋯" menu only on the signed-in trainer's own cards.
- The creator and the registration date are set by the backend: the creator comes from the token and the date defaults to today.

## 2. Pieces

| Piece                 | File                               | Job                                                                                    |
| --------------------- | ---------------------------------- | -------------------------------------------------------------------------------------- |
| Contract              | `api/types.ts`                     | `Exercise`, `ExerciseCreateInput`, `ExerciseApi`, `EXERCISE_ERROR_CODES`.              |
| HTTP adapter          | `api/exerciseApi.ts`               | Sends snake_case bodies and maps snake_case answers to the camelCase model.            |
| In-memory API         | `api/exerciseApi.mock.ts`          | Demo data with the backend's rules and codes; reads the session to know the trainer.   |
| Hooks                 | `api/useExercises.ts`              | List, catalogs, `useCreateExercise`, `useUpdateExerciseClassification`.                |
| Error messages        | `api/exerciseErrorMessage.ts`      | Error code (then HTTP status) → Spanish text; a duplicate names the existing exercise. |
| Form rules            | `exerciseFormRules.ts`             | Pure validation (name required, at most 150 characters; the three selects required).   |
| Classification fields | `ExerciseClassificationFields.tsx` | Muscle group, type and intensity selects, shared by both forms.                        |
| Create form           | `ExerciseCreateForm.tsx`           | Name, optional description and classification.                                         |
| Reclassify form       | `ExerciseForm.tsx`                 | Read-only name and description, editable classification.                               |
| Screen                | `ExercisesView.tsx`                | Header ("Exportar PDF", "Nuevo ejercicio"), cards and both modals.                     |

## 3. Backend contract

| Operation  | Endpoint                             | Body                                                                   |
| ---------- | ------------------------------------ | ---------------------------------------------------------------------- |
| List       | `GET /exercises`                     | —                                                                      |
| Catalogs   | `GET /catalogs/exercises`            | —                                                                      |
| Register   | `POST /exercises`                    | `{ name, description?, exercise_type, intensity, muscle_group_id }`    |
| Reclassify | `PUT /exercises/{id}/classification` | `{ exercise_type, intensity, muscle_group_id }` (unknown fields → 422) |

Error codes the screen understands: `EXERCISE_DUPLICATE` (409, `details.existing.name` names the conflicting exercise), `MUSCLE_GROUP_NOT_FOUND` and `EXERCISE_NOT_FOUND` (404), `PERMISSION_DENIED` (403), `INVALID_INPUT` and `VALIDATION_ERROR` (422). The backend's English messages are never shown.

## 4. Known backend gap

`POST /exercises` (in `adapters/presentation/api/routes/exercises.py`) does not translate application errors with `to_http_exception`, so a duplicate, a missing muscle group or a non-trainer caller currently comes back as `500 INTERNAL_ERROR`. Until that is fixed the form shows the generic "No se pudo registrar el ejercicio." instead of the specific message. Backend issue: _pending_.
