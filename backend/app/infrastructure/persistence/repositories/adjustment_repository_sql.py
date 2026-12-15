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
                  AND estado = %s
                ORDER BY id_request DESC
                LIMIT 1
                """,
                (id_client, id_routine, RequestStatus.PENDING.value),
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
