"""SQL implementation of ``RoutineRepository`` over PostgreSQL with psycopg.

Persists and retrieves complete routines: header, generation parameters,
ordered exercise composition, JSONB nested structure, and validation history.

Every write happens inside a single ``TransactionManager`` block so that a
failure at any point rolls back every row across all involved tables
(routine, parameters_routine, contains, routine_structure, validate).

PostgreSQL driver errors are translated to application errors so callers
never see driver messages.
"""

from __future__ import annotations

from datetime import date
from decimal import Decimal
from typing import Optional

from psycopg.errors import (
    CheckViolation,
    ForeignKeyViolation,
    UniqueViolation,
)

from app.application.exceptions import (
    BusinessRuleViolation,
    DuplicateResource,
    InvalidInput,
    ResourceNotFound,
)
from app.domain.entities.routine import Routine, RoutineStatus
from app.domain.entities.routine_parameters import RoutineParameters
from app.domain.entities.routine_structure import RoutineStructure
from app.domain.entities.routine_validation import RoutineValidation, ValidationDecision
from app.domain.repositories.routine_repository import RoutineRepository
from app.application.ports.transaction_manager import TransactionManager
from app.infrastructure.persistence.jsonb_serializers import (
    jsonb_to_structure,
    structure_to_jsonb,
)


def _translate_error(error: Exception) -> Exception:
    """Translate a psycopg error into an application error."""
    detail = error.args[0] if error.args else ""
    if isinstance(error, UniqueViolation):
        return DuplicateResource("routine", detail)
    if isinstance(error, ForeignKeyViolation):
        if "workout_program" in detail:
            return ResourceNotFound("workout program", detail)
        if "trainer" in detail:
            return ResourceNotFound("trainer", detail)
        if "client" in detail:
            return ResourceNotFound("client", detail)
        if "exercise" in detail:
            return ResourceNotFound("exercise", detail)
        if "routine" in detail:
            return ResourceNotFound("routine", detail)
        if "room_chief" in detail:
            return ResourceNotFound("room chief", detail)
        return ResourceNotFound("reference", detail)
    if isinstance(error, CheckViolation):
        return InvalidInput(detail)
    return error


# Parameters of a routine summary (alias p); NULL when the routine has no parameters row.
SUMMARY_PARAMETER_COLUMNS = (
    "p.total_exercises, p.intensity_level, p.cardio_ratio, p.strength_ratio, "
    "p.flexibility_ratio, p.covered_muscle_group_ids"
)


def summary_routine_from_row(row) -> Routine:
    """Map a list row to a routine header, with its parameters when present.

    Trainers' lists (by creator and by program) need the same parameters as
    the administrator list: the assignment screen shows exercises and intensity.
    """
    routine = Routine(
        name=row["name"],
        id_workout_program=row["id_workout_program"],
        id_trainer_creator=row["id_trainer_creator"],
        id_routine=row["id_routine"],
        status=RoutineStatus(row["status"]),
        creation_date=row["creation_date"],
        id_client=row["id_client"],
        id_routine_origin=row["id_routine_origin"],
    )
    if row["total_exercises"] is not None:
        routine.parameters = RoutineParameters(
            id_routine=row["id_routine"],
            total_exercises=row["total_exercises"],
            intensity_level=row["intensity_level"],
            cardio_ratio=row["cardio_ratio"],
            strength_ratio=row["strength_ratio"],
            flexibility_ratio=row["flexibility_ratio"],
            covered_muscle_group_ids=row["covered_muscle_group_ids"],
        )
    return routine


class RoutineRepositorySql(RoutineRepository):
    """PostgreSQL adapter of ``RoutineRepository``."""

    def __init__(self, transaction_manager: TransactionManager) -> None:
        self._tm = transaction_manager

    @property
    def _conn(self):
        conn = self._tm.connection()
        if conn is None:
            raise RuntimeError(
                "No transaction active. Use the repository inside a "
                "TransactionManager block."
            )
        return conn

    # ------------------------------------------------------------------
    # Save
    # ------------------------------------------------------------------

    async def save(
        self, routine: Routine, structure: RoutineStructure
    ) -> Routine:
        """Persist a routine with its complete variable structure atomically.

        Inserts into ``routine``, ``parameters_routine``, ``contains`` and
        ``routine_structure`` in a single transaction. A failure at any point
        rolls back every row.
        """
        try:
            # 1. Routine header
            cursor = await self._conn.execute(
                """
                INSERT INTO routine (
                    status,
                    creation_date,
                    name,
                    id_workout_program,
                    id_trainer_creator,
                    id_client,
                    id_routine_origin
                ) VALUES (%s, %s, %s, %s, %s, %s, %s)
                RETURNING id_routine, status, creation_date, name,
                          id_workout_program, id_trainer_creator, id_client,
                          id_routine_origin
                """,
                (
                    routine.status.value,
                    routine.creation_date,
                    routine.name,
                    routine.id_workout_program,
                    routine.id_trainer_creator,
                    routine.id_client,
                    routine.id_routine_origin,
                ),
            )
            row = await cursor.fetchone()
            if row is None:
                raise InvalidInput("the routine insert did not return an identifier")
            routine_id = row["id_routine"]

            # 2. Generation parameters (one row per routine, U-8)
            params = routine.parameters
            if params is None:
                raise InvalidInput("routine is missing generation parameters")
            await self._conn.execute(
                """
                INSERT INTO parameters_routine (
                    id_routine,
                    total_exercises,
                    intensity_level,
                    cardio_ratio,
                    strength_ratio,
                    flexibility_ratio,
                    covered_muscle_group_ids
                ) VALUES (%s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    routine_id,
                    params.total_exercises,
                    params.intensity_level.value,
                    str(params.cardio_ratio),
                    str(params.strength_ratio),
                    str(params.flexibility_ratio),
                    list(params.covered_muscle_group_ids),
                ),
            )

            # 3. Ordered exercise composition (CONTAINS)
            contains_rows = routine.contains
            if not contains_rows:
                raise InvalidInput("a routine must contain at least one exercise")
            seen_orders: set[int] = set()
            seen_exercises: set[int] = set()
            for entry in contains_rows:
                order = entry["execution_order"]
                exercise_id = entry["id_exercise"]
                if order in seen_orders:
                    raise DuplicateResource(
                        "routine/execution order",
                        f"execution order {order} is repeated in routine {routine_id}.",
                    )
                if exercise_id in seen_exercises:
                    raise DuplicateResource(
                        "routine/exercise",
                        f"exercise {exercise_id} is repeated in routine {routine_id}.",
                    )
                seen_orders.add(order)
                seen_exercises.add(exercise_id)
                await self._conn.execute(
                    """
                    INSERT INTO contains (
                        id_routine, id_exercise, execution_order,
                        sets, repetitions, rest_time_seconds
                    ) VALUES (%s, %s, %s, %s, %s, %s)
                    """,
                    (
                        routine_id,
                        exercise_id,
                        order,
                        entry["sets"],
                        entry["repetitions"],
                        entry.get("rest_time_seconds", 60),
                    ),
                )

            # 4. Variable nested structure (routine_structure, 1:1)
            structure_json = structure_to_jsonb(structure)
            await self._conn.execute(
                """
                INSERT INTO routine_structure (id_routine, structure_json)
                VALUES (%s, %s)
                """,
                (routine_id, structure_json),
            )

            saved = Routine(
                id_workout_program=routine.id_workout_program,
                id_trainer_creator=routine.id_trainer_creator,
                name=row["name"],
                id_routine=routine_id,
                status=RoutineStatus(row["status"]),
                creation_date=row["creation_date"],
                id_client=row["id_client"],
                id_routine_origin=row["id_routine_origin"],
            )
            return saved
        except (UniqueViolation, ForeignKeyViolation, CheckViolation) as error:
            raise _translate_error(error) from error

    # ------------------------------------------------------------------
    # Get complete
    # ------------------------------------------------------------------

    async def get_complete(
        self, id_routine: int
    ) -> Optional[tuple[Routine, RoutineStructure]]:
        """Return a routine and its complete structure, or ``None``."""
        try:
            cursor = await self._conn.execute(
                """
                SELECT r.id_routine, r.status, r.creation_date, r.name,
                       r.id_workout_program, r.id_trainer_creator, r.id_client,
                       r.id_routine_origin
                FROM routine r
                WHERE r.id_routine = %s
                """,
                (id_routine,),
            )
            row = await cursor.fetchone()
            if row is None:
                return None

            routine = Routine(
                id_workout_program=row["id_workout_program"],
                id_trainer_creator=row["id_trainer_creator"],
                name=row["name"],
                id_routine=row["id_routine"],
                status=RoutineStatus(row["status"]),
                creation_date=row["creation_date"],
                id_client=row["id_client"],
                id_routine_origin=row["id_routine_origin"],
            )

            # Parameters
            cursor = await self._conn.execute(
                """
                SELECT total_exercises, intensity_level, cardio_ratio,
                       strength_ratio, flexibility_ratio,
                       covered_muscle_group_ids
                FROM parameters_routine
                WHERE id_routine = %s
                """,
                (id_routine,),
            )
            params_row = await cursor.fetchone()
            if params_row is None:
                return None

            # Contains
            cursor = await self._conn.execute(
                """
                SELECT c.id_exercise, c.execution_order, c.sets, c.repetitions,
                       c.rest_time_seconds, e.id_muscle_group, et.name AS exercise_type
                FROM contains c
                JOIN exercise e ON e.id_exercise = c.id_exercise
                JOIN exercise_type et ON et.id_exercise_type = e.id_exercise_type
                WHERE c.id_routine = %s
                ORDER BY execution_order
                """,
                (id_routine,),
            )
            contains_rows = await cursor.fetchall()

            # Structure
            cursor = await self._conn.execute(
                """
                SELECT structure_json
                FROM routine_structure
                WHERE id_routine = %s
                """,
                (id_routine,),
            )
            struct_row = await cursor.fetchone()
            if struct_row is None:
                return None

            parameters = RoutineParameters(
                id_routine=id_routine,
                total_exercises=params_row["total_exercises"],
                intensity_level=params_row["intensity_level"],
                cardio_ratio=params_row["cardio_ratio"],
                strength_ratio=params_row["strength_ratio"],
                flexibility_ratio=params_row["flexibility_ratio"],
                covered_muscle_group_ids=params_row["covered_muscle_group_ids"],
            )
            routine.parameters = parameters
            routine.contains = [
                {**dict(entry), "rest_seconds": entry["rest_time_seconds"]}
                for entry in contains_rows
            ]

            structure = jsonb_to_structure(id_routine, struct_row["structure_json"])

            return routine, structure
        except (ForeignKeyViolation, CheckViolation) as error:
            raise _translate_error(error) from error

    # ------------------------------------------------------------------
    # List by program
    # ------------------------------------------------------------------

    async def list_by_program(self, id_workout_program: int) -> list[Routine]:
        """Return routines belonging to a workout program."""
        try:
            cursor = await self._conn.execute(
                f"""
                SELECT r.id_routine, r.status, r.creation_date, r.name,
                       r.id_workout_program, r.id_trainer_creator, r.id_client,
                       r.id_routine_origin, {SUMMARY_PARAMETER_COLUMNS}
                FROM routine AS r
                LEFT JOIN parameters_routine AS p USING (id_routine)
                WHERE r.id_workout_program = %s
                ORDER BY r.creation_date DESC, r.id_routine DESC
                """,
                (id_workout_program,),
            )
            rows = await cursor.fetchall()
            return [summary_routine_from_row(row) for row in rows]
        except (ForeignKeyViolation, CheckViolation) as error:
            raise _translate_error(error) from error

    async def list_by_creator(
        self,
        id_trainer: int,
        status: RoutineStatus | None = None,
        id_workout_program: int | None = None,
    ) -> list[Routine]:
        """Return routines created by a trainer, newest first.

        Optional status and program filters are applied with parameterized SQL.
        """
        conditions = ["r.id_trainer_creator = %s"]
        params: list[object] = [id_trainer]
        if status is not None:
            conditions.append("r.status = %s")
            params.append(status.value)
        if id_workout_program is not None:
            conditions.append("r.id_workout_program = %s")
            params.append(id_workout_program)

        where_clause = " AND ".join(conditions)
        cursor = await self._conn.execute(
            f"""
            SELECT r.id_routine, r.name, r.status, r.creation_date,
                   r.id_workout_program, r.id_trainer_creator, r.id_client,
                   r.id_routine_origin, {SUMMARY_PARAMETER_COLUMNS}
            FROM routine AS r
            LEFT JOIN parameters_routine AS p USING (id_routine)
            WHERE {where_clause}
            ORDER BY r.creation_date DESC, r.id_routine DESC
            """,
            tuple(params),
        )
        rows = await cursor.fetchall()
        return [summary_routine_from_row(row) for row in rows]

    async def list_all(
        self,
        *,
        id_workout_program: int | None = None,
        status: RoutineStatus | None = None,
    ) -> list[Routine]:
        """Return all routines for administrator management screens."""
        conditions: list[str] = []
        params: list[object] = []
        if status is not None:
            conditions.append("status = %s")
            params.append(status.value)
        if id_workout_program is not None:
            conditions.append("id_workout_program = %s")
            params.append(id_workout_program)
        where_clause = f"WHERE {' AND '.join(conditions)}" if conditions else ""
        cursor = await self._conn.execute(
            f"""
            SELECT id_routine, name, status, creation_date,
                   id_workout_program, id_trainer_creator, id_client,
                   id_routine_origin, total_exercises, intensity_level,
                   cardio_ratio, strength_ratio, flexibility_ratio,
                   covered_muscle_group_ids
            FROM routine
            JOIN parameters_routine USING (id_routine)
            {where_clause}
            ORDER BY creation_date DESC, id_routine DESC
            """,
            tuple(params),
        )
        rows = await cursor.fetchall()
        routines: list[Routine] = []
        for row in rows:
            routine = Routine(
                name=row["name"],
                id_workout_program=row["id_workout_program"],
                id_trainer_creator=row["id_trainer_creator"],
                id_routine=row["id_routine"],
                status=RoutineStatus(row["status"]),
                creation_date=row["creation_date"],
                id_client=row["id_client"],
                id_routine_origin=row["id_routine_origin"],
            )
            routine.parameters = RoutineParameters(
                id_routine=row["id_routine"],
                total_exercises=row["total_exercises"],
                intensity_level=row["intensity_level"],
                cardio_ratio=row["cardio_ratio"],
                strength_ratio=row["strength_ratio"],
                flexibility_ratio=row["flexibility_ratio"],
                covered_muscle_group_ids=row["covered_muscle_group_ids"],
            )
            routines.append(routine)
        return routines

    async def resubmit_rejected(
        self, id_routine: int, id_trainer_creator: int
    ) -> Routine:
        """Conditionally resubmit a rejected routine owned by the caller."""
        return await self._move_to_pending_review(
            id_routine, id_trainer_creator, RoutineStatus.REJECTED, "rejected routine"
        )

    async def submit_draft(
        self, id_routine: int, id_trainer_creator: int
    ) -> Routine:
        """Conditionally send a draft routine owned by the caller to review.

        Updates the existing row; ``save`` would insert a copy of the routine.
        """
        return await self._move_to_pending_review(
            id_routine, id_trainer_creator, RoutineStatus.DRAFT, "draft routine"
        )

    async def _move_to_pending_review(
        self,
        id_routine: int,
        id_trainer_creator: int,
        expected_status: RoutineStatus,
        resource: str,
    ) -> Routine:
        """Set a creator-owned routine in ``expected_status`` to PENDING_REVIEW."""
        cursor = await self._conn.execute(
            """
            UPDATE routine
            SET status = 'PENDING_REVIEW'
            WHERE id_routine = %s
              AND id_trainer_creator = %s
              AND status = %s
            RETURNING id_routine, name, status, creation_date,
                      id_workout_program, id_trainer_creator, id_client,
                      id_routine_origin
            """,
            (id_routine, id_trainer_creator, expected_status.value),
        )
        row = await cursor.fetchone()
        if row is None:
            raise ResourceNotFound(resource, id_routine)
        return Routine(
            name=row["name"],
            id_workout_program=row["id_workout_program"],
            id_trainer_creator=row["id_trainer_creator"],
            id_routine=row["id_routine"],
            status=RoutineStatus(row["status"]),
            creation_date=row["creation_date"],
            id_client=row["id_client"],
            id_routine_origin=row["id_routine_origin"],
        )

    # ------------------------------------------------------------------
    # Validations
    # ------------------------------------------------------------------

    async def save_validation(
        self, validation: RoutineValidation
    ) -> RoutineValidation:
        """Persist a routine validation and return the stored entity."""
        try:
            cursor = await self._conn.execute(
                """
                INSERT INTO validate (
                    id_routine,
                    id_room_chief,
                    fecha_validacion,
                    decision,
                    observaciones
                ) VALUES (%s, %s, %s, %s, %s)
                RETURNING id_validation, id_routine, id_room_chief,
                          fecha_validacion, decision, observaciones
                """,
                (
                    validation.id_routine,
                    validation.id_room_chief,
                    validation.validation_date,
                    validation.decision.value,
                    validation.observations,
                ),
            )
            row = await cursor.fetchone()
            if row is None:
                raise InvalidInput("the validation insert did not return an identifier")
            saved = RoutineValidation(
                id_routine=row["id_routine"],
                id_room_chief=row["id_room_chief"],
                decision=ValidationDecision(row["decision"]),
                id_validation=row["id_validation"],
                validation_date=row["fecha_validacion"],
                observations=row["observaciones"],
            )
            return saved
        except (UniqueViolation, ForeignKeyViolation, CheckViolation) as error:
            raise _translate_error(error) from error

    async def list_validations(self, id_routine: int) -> list[RoutineValidation]:
        """Return the validation history of a routine."""
        try:
            cursor = await self._conn.execute(
                """
                SELECT id_validation, id_routine, id_room_chief,
                       fecha_validacion, decision, observaciones
                FROM validate
                WHERE id_routine = %s
                ORDER BY fecha_validacion DESC, id_validation DESC
                """,
                (id_routine,),
            )
            rows = await cursor.fetchall()
            return [
                RoutineValidation(
                    id_routine=row["id_routine"],
                    id_room_chief=row["id_room_chief"],
                    decision=ValidationDecision(row["decision"]),
                    id_validation=row["id_validation"],
                    validation_date=row["fecha_validacion"],
                    observations=row["observaciones"],
                )
                for row in rows
            ]
        except (ForeignKeyViolation, CheckViolation) as error:
            raise _translate_error(error) from error

    async def mark_replaced(
        self, id_routine: int, expected_status: RoutineStatus
    ) -> Routine:
        """Mark the source as replaced only after a linked successor exists.

        The conditional update protects against stale callers and deliberately
        leaves every row in ``validate`` untouched.
        """
        try:
            cursor = await self._conn.execute(
                """UPDATE routine AS source
                   SET status = 'REPLACED'
                   WHERE source.id_routine = %s
                     AND source.status = %s
                     AND EXISTS (
                         SELECT 1 FROM routine AS successor
                         WHERE successor.id_routine_origin = source.id_routine
                           AND successor.id_client IS NULL
                     )
                     AND EXISTS (
                         SELECT 1 FROM validate AS review
                         WHERE review.id_routine = source.id_routine
                     )
                   RETURNING source.id_routine, source.status,
                             source.creation_date, source.name,
                             source.id_workout_program,
                             source.id_trainer_creator, source.id_client,
                             source.id_routine_origin""",
                (id_routine, expected_status.value),
            )
            row = await cursor.fetchone()
            if row is None:
                raise BusinessRuleViolation(
                    "the routine changed or its successor was not persisted; "
                    "the replacement was not completed."
                )
            return Routine(
                id_routine=row["id_routine"],
                status=RoutineStatus(row["status"]),
                creation_date=row["creation_date"],
                name=row["name"],
                id_workout_program=row["id_workout_program"],
                id_trainer_creator=row["id_trainer_creator"],
                id_client=row["id_client"],
                id_routine_origin=row["id_routine_origin"],
            )
        except (ForeignKeyViolation, CheckViolation) as error:
            raise _translate_error(error) from error

    async def get_replacement_successor_id(self, id_routine: int) -> int | None:
        """Return the replacement successor; adjusted routines are excluded."""
        cursor = await self._conn.execute(
            """SELECT id_routine FROM routine
               WHERE id_routine_origin = %s AND id_client IS NULL""",
            (id_routine,),
        )
        row = await cursor.fetchone()
        return row["id_routine"] if row else None
