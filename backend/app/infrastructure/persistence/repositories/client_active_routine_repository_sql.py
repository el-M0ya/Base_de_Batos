"""Optimized SQL repository for retrieving a client's active routine.

Performs a single parameterized JOIN across ``assignment``, ``routine``,
``parameters_routine``, ``contains`` and ``routine_structure`` to return the
complete active routine (parameters, composition and JSONB structure) without
round-tripping between repositories. Suitable indexes on the underlying tables
keep the query near-immediate even on large datasets (RNF-03).
"""

from __future__ import annotations

from datetime import date
from decimal import Decimal
from typing import Optional

from psycopg.errors import ForeignKeyViolation

from app.application.exceptions import ResourceNotFound
from app.application.ports.transaction_manager import TransactionManager
from app.domain.entities.routine import Routine, RoutineStatus
from app.domain.entities.routine_parameters import (
    IntensityLevel as RoutineIntensityLevel,
    RoutineParameters,
)
from app.domain.entities.routine_structure import RoutineBlock, RoutineStructure
from app.domain.repositories.assignment_repository import AssignmentRepository
from app.infrastructure.persistence.jsonb_serializers import jsonb_to_structure


class ClientActiveRoutineRepositorySql(AssignmentRepository):
    """Read-only optimized repository for a client's active routine."""

    def __init__(self, transaction_manager: TransactionManager) -> None:
        self._tm = transaction_manager

    @property
    def _conn(self):
        connection = self._tm.connection()
        if connection is None:
            raise RuntimeError(
                "No transaction active. Use the repository inside a "
                "TransactionManager block."
            )
        return connection

    # ------------------------------------------------------------------
    # AssignmentRepository interface (read-only subset)
    # ------------------------------------------------------------------

    async def find_by_routine_and_client(
        self, id_routine: int, id_client: int
    ):
        raise NotImplementedError(
            "use AssignmentRepositorySql for assignment lookups"
        )

    async def list_active_for_client(
        self, id_client: int, on_date: Optional[date] = None
    ):
        raise NotImplementedError(
            "use AssignmentRepositorySql for listing active assignments"
        )

    async def save(self, assignment):
        raise NotImplementedError(
            "use AssignmentRepositorySql for persisting assignments"
        )

    # ------------------------------------------------------------------
    # Optimized active-routine query
    # ------------------------------------------------------------------

    async def get_active_routine_for_client(
        self, id_client: int, on_date: Optional[date] = None
    ) -> Optional[tuple[Routine, RoutineParameters, tuple, RoutineStructure]]:
        """Return the client's active routine with parameters, composition
        and JSONB structure in one optimized query.

        Returns ``None`` when the client has no active assignment on
        ``on_date`` (today by default).
        """
        reference = on_date or date.today()
        try:
            cursor = await self._conn.execute(
                """
                SELECT
                    r.id_routine,
                    r.status,
                    r.creation_date,
                    r.id_workout_program,
                    r.id_trainer_creator,
                    r.id_client,
                    r.id_routine_origin,
                    pr.total_exercises,
                    pr.intensity_level,
                    pr.cardio_ratio,
                    pr.strength_ratio,
                    pr.flexibility_ratio,
                    pr.covered_muscle_group_ids,
                    c.id_exercise,
                    c.execution_order,
                    c.sets,
                    c.repetitions,
                    c.rest_time_seconds,
                    rs.structure_json
                FROM assignment a
                JOIN routine r ON r.id_routine = a.id_routine
                JOIN parameters_routine pr ON pr.id_routine = r.id_routine
                LEFT JOIN LATERAL (
                    SELECT id_exercise, execution_order, sets, repetitions,
                           rest_time_seconds
                    FROM contains
                    WHERE id_routine = r.id_routine
                    ORDER BY execution_order
                ) c ON TRUE
                LEFT JOIN LATERAL (
                    SELECT structure_json
                    FROM routine_structure
                    WHERE id_routine = r.id_routine
                ) rs ON TRUE
                WHERE a.id_client = %s
                  AND a.fecha_asignacion <= %s
                  AND (a.fecha_fin IS NULL OR a.fecha_fin >= %s)
                ORDER BY a.fecha_asignacion DESC, a.id_assignment DESC,
                         c.execution_order
                """,
                (id_client, reference, reference),
            )
            rows = await cursor.fetchall()
            if not rows:
                return None

            first = rows[0]
            routine = Routine(
                id_workout_program=first["id_workout_program"],
                id_trainer_creator=first["id_trainer_creator"],
                id_routine=first["id_routine"],
                status=RoutineStatus(first["status"]),
                creation_date=first["creation_date"],
                id_client=first["id_client"],
                id_routine_origin=first["id_routine_origin"],
            )

            parameters = RoutineParameters(
                id_routine=first["id_routine"],
                total_exercises=first["total_exercises"],
                intensity_level=first["intensity_level"],
                cardio_ratio=Decimal(str(first["cardio_ratio"])),
                strength_ratio=Decimal(str(first["strength_ratio"])),
                flexibility_ratio=Decimal(str(first["flexibility_ratio"])),
                covered_muscle_group_ids=first["covered_muscle_group_ids"],
            )
            routine._parameters = parameters

            composition: tuple = tuple(
                {
                    "id_exercise": row["id_exercise"],
                    "execution_order": row["execution_order"],
                    "sets": row["sets"],
                    "repetitions": row["repetitions"],
                    "rest_seconds": row["rest_time_seconds"] or 60,
                }
                for row in rows
                if row["id_exercise"] is not None
            )
            routine._contains = list(composition)

            structure = jsonb_to_structure(
                first["id_routine"], first["structure_json"]
            ) if first["structure_json"] is not None else None
            if structure is None:
                structure = RoutineStructure(id_routine=first["id_routine"])

            return routine, parameters, composition, structure
        except ForeignKeyViolation as error:
            raise ResourceNotFound("reference", str(error)) from error
