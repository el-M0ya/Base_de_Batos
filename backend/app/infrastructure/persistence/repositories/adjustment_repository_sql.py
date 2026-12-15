"""PostgreSQL adapter for adjustment requests and results (issue E8-07).

The repository uses the connection held by the request transaction manager, so
its reads and writes join the same unit of work as the other repositories used
by the adjustment use cases. Driver errors are translated to the application
error hierarchy used by the rest of the persistence layer.
"""

from __future__ import annotations

from datetime import date
from typing import Optional

from psycopg.errors import CheckViolation, ForeignKeyViolation, UniqueViolation

from app.application.exceptions import (
    BusinessRuleViolation,
    DuplicateResource,
    InvalidInput,
    ResourceNotFound,
)
from app.application.ports.transaction_manager import TransactionManager
from app.domain.entities.adjustment_request import AdjustmentRequest, RequestStatus
from app.domain.entities.adjustment_result import AdjustmentResult
from app.domain.repositories.adjustment_repository import AdjustmentRepository


_REQUEST_COLUMNS = """
    id_request, id_client, id_routine, id_trainer,
    fecha_solicitud AS request_date, motivo AS reason, estado AS status
"""

_RESULT_COLUMNS = """
    id_request, fecha_respuesta AS response_date,
    descripcion_ajuste AS adjustment_description,
    id_routine_resultante AS id_routine_resulting,
    id_trainer_resolutor AS id_trainer_resolver
"""


def _translate_error(error: Exception) -> Exception:
    """Translate a psycopg error into an application error."""
    detail = error.args[0] if error.args else ""
    constraint = ""
    if hasattr(error, "diag"):
        constraint = getattr(error.diag, "constraint_name", None) or ""

    if isinstance(error, UniqueViolation):
        if constraint == "uq_request_pending_client_routine":
            return BusinessRuleViolation(
                "a pending adjustment request already exists for this routine."
            )
        if "adjustment_result" in constraint or "adjustment_result" in detail:
            return DuplicateResource(
                "adjustment result",
                "this request already has a resolution result.",
            )
        return DuplicateResource("request", detail)
    if isinstance(error, ForeignKeyViolation):
        if "client" in constraint or "client" in detail:
            return ResourceNotFound("client", detail)
        if "routine" in constraint or "routine" in detail:
            return ResourceNotFound("routine", detail)
        if "trainer" in constraint or "trainer" in detail:
            return ResourceNotFound("trainer", detail)
        return ResourceNotFound("reference", detail)
    if isinstance(error, CheckViolation):
        return InvalidInput(detail)
    return error


class AdjustmentRepositorySql(AdjustmentRepository):
    """SQL implementation of ``AdjustmentRepository`` over PostgreSQL."""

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
    # Request
    # ------------------------------------------------------------------

    async def save_request(
        self, request: AdjustmentRequest
    ) -> AdjustmentRequest:
        """Insert a request or update its persisted state."""
        try:
            values = (
                request.id_client,
                request.id_routine,
                request.id_trainer,
                request.request_date,
                request.reason,
                request.status.value,
            )
            if request.id_request is None:
                cursor = await self._conn.execute(
                    f"""
                    INSERT INTO "request" (
                        id_client, id_routine, id_trainer,
                        fecha_solicitud, motivo, estado
                    ) VALUES (%s, %s, %s, %s, %s, %s)
                    RETURNING {_REQUEST_COLUMNS}
                    """,
                    values,
                )
            else:
                cursor = await self._conn.execute(
                    f"""
                    UPDATE "request"
                    SET id_client = %s,
                        id_routine = %s,
                        id_trainer = %s,
                        fecha_solicitud = %s,
                        motivo = %s,
                        estado = %s
                    WHERE id_request = %s
                    RETURNING {_REQUEST_COLUMNS}
                    """,
                    (*values, request.id_request),
                )
            row = await cursor.fetchone()
            if row is None:
                if request.id_request is not None:
                    raise ResourceNotFound("adjustment request", request.id_request)
                raise InvalidInput("the request insert returned no row.")
            saved = AdjustmentRequest(
                id_client=row["id_client"],
                id_routine=row["id_routine"],
                id_trainer=row["id_trainer"],
                reason=row["reason"],
                id_request=row["id_request"],
                request_date=row["request_date"],
                status=RequestStatus(row["status"]),
            )
            return saved
        except (UniqueViolation, ForeignKeyViolation, CheckViolation) as error:
            raise _translate_error(error) from error

    async def find_pending_for_client_and_routine(
        self, id_client: int, id_routine: int
    ) -> Optional[AdjustmentRequest]:
        """Return a client's pending request for a routine, or ``None``."""
        try:
            cursor = await self._conn.execute(
                f"""
                SELECT {_REQUEST_COLUMNS}
                FROM "request"
                WHERE id_client = %s
                  AND id_routine = %s
                  AND estado IN (%s, %s)
                ORDER BY id_request DESC
                LIMIT 1
                """,
                (
                    id_client,
                    id_routine,
                    RequestStatus.PENDING.value,
                    RequestStatus.IN_PROGRESS.value,
                ),
            )
            row = await cursor.fetchone()
            if row is None:
                return None
            return AdjustmentRequest(
                id_client=row["id_client"],
                id_routine=row["id_routine"],
                id_trainer=row["id_trainer"],
                reason=row["reason"],
                id_request=row["id_request"],
                request_date=row["request_date"],
                status=RequestStatus(row["status"]),
            )
        except (ForeignKeyViolation, CheckViolation) as error:
            raise _translate_error(error) from error

    async def list_workflow_requests(
        self, *, id_client: int | None = None, id_trainer: int | None = None
    ) -> list[dict]:
        """List full request cards for one authenticated client or trainer."""
        if (id_client is None) == (id_trainer is None):
            raise ValueError("provide exactly one request owner filter")
        column, identifier = (
            ("r.id_client", id_client)
            if id_client is not None
            else ("r.id_trainer", id_trainer)
        )
        cursor = await self._conn.execute(
            f"""SELECT r.id_request, r.id_client, c.name AS client_name,
                       r.id_routine, 'Rutina #' || r.id_routine AS routine_name,
                       r.id_trainer, t.name AS trainer_name,
                       r.motivo AS reason, r.fecha_solicitud AS request_date,
                       r.estado AS status,
                       ar.descripcion_ajuste AS result_description,
                       ar.fecha_respuesta AS result_response_date,
                       ar.id_trainer_resolutor AS result_resolver_id,
                       resolver.name AS result_resolver_name,
                       ar.id_routine_resultante AS result_routine_id,
                       CASE WHEN ar.id_routine_resultante IS NULL THEN NULL
                            ELSE 'Rutina #' || ar.id_routine_resultante END
                            AS result_routine_name
                FROM request AS r
                JOIN client AS c_profile ON c_profile.id_client = r.id_client
                JOIN app_user AS c ON c.id_user = c_profile.id_client
                JOIN trainer AS t_profile ON t_profile.id_trainer = r.id_trainer
                JOIN app_user AS t ON t.id_user = t_profile.id_trainer
                LEFT JOIN adjustment_result AS ar ON ar.id_request = r.id_request
                LEFT JOIN app_user AS resolver
                  ON resolver.id_user = ar.id_trainer_resolutor
                WHERE {column} = %s
                ORDER BY r.fecha_solicitud DESC, r.id_request DESC""",
            (identifier,),
        )
        return [dict(row) for row in await cursor.fetchall()]

    async def get_workflow_request(self, id_request: int) -> dict | None:
        cursor = await self._conn.execute(
            """SELECT r.id_request, r.id_client, c.name AS client_name,
                      r.id_routine, 'Rutina #' || r.id_routine AS routine_name,
                      r.id_trainer, t.name AS trainer_name,
                      r.motivo AS reason, r.fecha_solicitud AS request_date,
                      r.estado AS status,
                      ar.descripcion_ajuste AS result_description,
                      ar.fecha_respuesta AS result_response_date,
                      ar.id_trainer_resolutor AS result_resolver_id,
                      resolver.name AS result_resolver_name,
                      ar.id_routine_resultante AS result_routine_id,
                      CASE WHEN ar.id_routine_resultante IS NULL THEN NULL
                           ELSE 'Rutina #' || ar.id_routine_resultante END
                           AS result_routine_name
               FROM request AS r
               JOIN client AS c_profile ON c_profile.id_client = r.id_client
               JOIN app_user AS c ON c.id_user = c_profile.id_client
               JOIN trainer AS t_profile ON t_profile.id_trainer = r.id_trainer
               JOIN app_user AS t ON t.id_user = t_profile.id_trainer
               LEFT JOIN adjustment_result AS ar ON ar.id_request = r.id_request
               LEFT JOIN app_user AS resolver
                 ON resolver.id_user = ar.id_trainer_resolutor
               WHERE r.id_request = %s""",
            (id_request,),
        )
        row = await cursor.fetchone()
        return dict(row) if row is not None else None

    async def get_request_options(self, id_client: int) -> dict[str, list[dict]]:
        """Return active assigned routines and eligible trainers for a client."""
        today = date.today()
        routines_cursor = await self._conn.execute(
            """SELECT r.id_routine AS id,
                      'Rutina #' || r.id_routine AS name
               FROM assignment AS a
               JOIN routine AS r ON r.id_routine = a.id_routine
               WHERE a.id_client = %s
                 AND a.fecha_asignacion <= %s
                 AND (a.fecha_fin IS NULL OR a.fecha_fin >= %s)
               ORDER BY r.id_routine DESC""",
            (id_client, today, today),
        )
        routine_rows = [dict(row) for row in await routines_cursor.fetchall()]
        trainer_cursor = await self._conn.execute(
            """SELECT DISTINCT u.id_user AS id, u.name
               FROM assignment AS a
               JOIN routine AS r ON r.id_routine = a.id_routine
               JOIN authorises AS auth
                 ON auth.id_workout_program = r.id_workout_program
                AND auth.can_generate = TRUE
                AND auth.start_date <= %s
                AND (auth.end_date IS NULL OR auth.end_date >= %s)
               JOIN trainer AS tr ON tr.id_trainer = auth.id_trainer
               JOIN app_user AS u ON u.id_user = tr.id_trainer AND u.is_active = TRUE
               WHERE a.id_client = %s
                 AND a.fecha_asignacion <= %s
                 AND (a.fecha_fin IS NULL OR a.fecha_fin >= %s)
               ORDER BY u.name""",
            (today, today, id_client, today, today),
        )
        return {
            "routines": routine_rows,
            "trainers": [dict(row) for row in await trainer_cursor.fetchall()],
        }

    async def get_original_composition(self, id_request: int) -> list[dict]:
        """Return ordered exercise details for the routine in a request."""
        cursor = await self._conn.execute(
            """SELECT c.id_exercise, e.name AS exercise_name,
                      c.execution_order, c.sets, c.repetitions,
                      c.rest_time_seconds AS rest_seconds
               FROM request AS req
               JOIN contains AS c ON c.id_routine = req.id_routine
               JOIN exercise AS e ON e.id_exercise = c.id_exercise
               WHERE req.id_request = %s
               ORDER BY c.execution_order""",
            (id_request,),
        )
        return [dict(row) for row in await cursor.fetchall()]

    async def find_by_id(
        self, id_request: int
    ) -> Optional[AdjustmentRequest]:
        """Return an adjustment request by its identifier, or ``None``.

        This is an adapter-specific query used by the resolve use case. It is
        not part of the abstract ``AdjustmentRepository`` contract.
        """
        try:
            cursor = await self._conn.execute(
                f"""
                SELECT {_REQUEST_COLUMNS}
                FROM "request"
                WHERE id_request = %s
                """,
                (id_request,),
            )
            row = await cursor.fetchone()
            if row is None:
                return None
            return AdjustmentRequest(
                id_client=row["id_client"],
                id_routine=row["id_routine"],
                id_trainer=row["id_trainer"],
                reason=row["reason"],
                id_request=row["id_request"],
                request_date=row["request_date"],
                status=RequestStatus(row["status"]),
            )
        except (ForeignKeyViolation, CheckViolation) as error:
            raise _translate_error(error) from error

    # ------------------------------------------------------------------
    # Result
    # ------------------------------------------------------------------

    async def save_result(
        self, result: AdjustmentResult
    ) -> AdjustmentResult:
        """Persist an adjustment result and return it."""
        try:
            cursor = await self._conn.execute(
                f"""
                INSERT INTO adjustment_result (
                    id_request, fecha_respuesta, descripcion_ajuste,
                    id_routine_resultante, id_trainer_resolutor
                ) VALUES (%s, %s, %s, %s, %s)
                RETURNING {_RESULT_COLUMNS}
                """,
                (
                    result.id_request,
                    result.response_date,
                    result.adjustment_description,
                    result.id_routine_resulting,
                    result.id_trainer_resolver,
                ),
            )
            row = await cursor.fetchone()
            if row is None:
                raise InvalidInput("the adjustment result insert returned no row.")
            saved = AdjustmentResult(
                id_request=row["id_request"],
                id_trainer_resolver=row["id_trainer_resolver"],
                adjustment_description=row["adjustment_description"],
                response_date=row["response_date"],
                id_routine_resulting=row["id_routine_resulting"],
            )
            return saved
        except (UniqueViolation, ForeignKeyViolation, CheckViolation) as error:
            raise _translate_error(error) from error
