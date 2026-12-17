# ADR-004: Routine review lineage (RF-27, R11)

- **Status:** **Accepted and Implemented** (replacement and adjustments; database rule completed by script 018)
- **Date:** 2026-12-17
- **Decision owners:** Project team; confirm through normal review

## Context

RF-27 asks to associate each routine generated as the result of a review with the review that originated it. R11 adds that the previous routine must be marked as superseded.

Script 012 (issue #122) already added `routine.id_routine_origin` and the `REPLACED` status. The question was whether RF-27 also needs a new column or table that points from the new routine to a specific `validate` row.

## Decision

No new schema. The lineage is stored once, on the routine, and the review is reached through it:

- **Routine → previous routine:** `routine.id_routine_origin` points to the routine it replaces or adjusts. `NULL` means an original routine.
- **Routine → originating review:** the review is the latest `validate` row of the origin routine. `validate` rows are never deleted or moved, so the reviews that led to a successor stay attached to the routine they judged.
- **Previous routine → superseded:** the origin routine moves to `REPLACED`.

Integrity is enforced by the database (scripts 012 and 018):

| Constraint | Rule |
|------------|------|
| `fk_routine_origin` | The origin is an existing routine (`ON DELETE RESTRICT`). |
| `chk_routine_not_own_origin` | A routine cannot be its own origin. |
| `uq_routine_replacement_successor` | A routine has at most one replacement (partial unique index on rows with `id_client IS NULL`). Adjusted routines belong to a client, so one routine can be adjusted for several clients. Script 018 replaced 012's `uq_routine_successor_origin`, which also blocked a second adjustment. |
| `chk_routine_status` | Accepts `REPLACED`. |

## How each flow writes the lineage

| Flow | Endpoint | New routine | Origin routine |
|------|----------|-------------|----------------|
| Room chief requests another routine (RF-26) | `POST /routines/{id}/replacement` | Generated in `DRAFT`, same creator and program, `id_routine_origin` = reviewed routine | `REPLACED` |
| Trainer resolves an adjustment (RF-34) | `POST /adjustment-requests/{id}/result` | `APPROVED`, assigned to the client, name ends in "(ajustada)", `id_routine_origin` = adjusted routine | Status unchanged; the client's old assignment is closed |
| Trainer resubmits a rejected routine | `POST /routines/{id}/resubmit` | None: the same routine goes back to `PENDING_REVIEW` | Not applicable; earlier reviews stay in its history |

Replacement rules (`ReplaceRoutineUseCase`):

- The source must have at least one review and the requester needs `can_validate` on the program.
- The successor is generated as the source's creator, so the creator stays the trainer who owns the routine.
- Generation and `mark_replaced` run in one transaction. `mark_replaced` only updates the source when a replacement successor (`id_client IS NULL`) with that origin and at least one review exist; if either check fails, nothing is saved.

`GET /routines/{id}` returns `id_routine_origin` and `id_successor_routine` (the replacement, never an adjusted routine). The routine detail shows them as "Sustituye a la rutina #x" / "Sustituida por la rutina #y".

## Queries

Originating review of routine `:id`:

```sql
SELECT v.*
FROM routine r
JOIN validate v ON v.id_routine = r.id_routine_origin
WHERE r.id_routine = :id
ORDER BY v.fecha_validacion DESC, v.id_validation DESC
LIMIT 1;
```

Whole chain of routine `:id`, oldest first:

```sql
WITH RECURSIVE chain AS (
    SELECT id_routine, id_routine_origin, status, 0 AS depth
    FROM routine WHERE id_routine = :id
    UNION ALL
    SELECT r.id_routine, r.id_routine_origin, r.status, c.depth + 1
    FROM routine r JOIN chain c ON r.id_routine = c.id_routine_origin
)
SELECT * FROM chain ORDER BY depth DESC;
```

## Alternatives considered

- **`routine.id_validation_origin` column:** points straight to the review, but repeats what `id_routine_origin` plus the review history already give, and an adjustment has no review to point to.
- **Lineage table (`routine_lineage`):** would make the kind of link explicit, but adds a table and joins; `id_client` already tells a replacement (program routine) from an adjustment (client routine).
- **Copying the observations into the new routine:** duplicates data and drifts from the review record.

## Consequences

- One column serves review replacements and adjustments; the chain is a recursive query over `routine`.
- "Which review" is derived, not stored. If a routine is reviewed again after its last decision and then replaced, the latest review is taken as the origin, which matches the order of events.
- Reviews are history, never rewritten: resubmission keeps them, replacement keeps them on the source.

## Known limitations

- **The UI does not request replacements.** The reviewer's action in Revisión de rutinas only rejects with observations; the trainer then corrects and resubmits. `POST /routines/{id}/replacement` is covered by backend tests but has no screen.

## Revisit when

Revisit if a routine must have several replacements, if adjusted routines stop being client-specific, or if a review needs to point to a routine other than the one it judged.
