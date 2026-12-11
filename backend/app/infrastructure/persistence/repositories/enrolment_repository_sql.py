"""PostgreSQL adapter for client enrollment persistence."""

from __future__ import annotations

from datetime import date
from typing import Optional

from psycopg import AsyncConnection
from psycopg.errors import ForeignKeyViolation, UniqueViolation

from app.application.exceptions import DuplicateResource, ResourceNotFound
from app.domain.entities.enrolment import Enrolment
from app.domain.repositories.enrolment_repository import EnrolmentRepository


class EnrolmentRepositorySql(EnrolmentRepository):
    def __init__(self, connection: AsyncConnection) -> None:
        self._connection = connection

    async def client_exists(self, id_client: int) -> bool:
        cursor = await self._connection.execute(
            "SELECT EXISTS (SELECT 1 FROM client WHERE id_client = %s) AS present",
            (id_client,),
        )
        row = await cursor.fetchone()
        return bool(row["present"])

    async def workout_program_exists(self, id_workout_program: int) -> bool:
        cursor = await self._connection.execute(
            "SELECT EXISTS (SELECT 1 FROM workout_program WHERE id_workout_program = %s) AS present",
            (id_workout_program,),
        )
        row = await cursor.fetchone()
        return bool(row["present"])

    async def get(self, id_client: int, id_workout_program: int) -> Enrolment | None:
        cursor = await self._connection.execute(
            """SELECT id_client, id_workout_program, enrollment_date
               FROM inscribed WHERE id_client = %s AND id_workout_program = %s""",
            (id_client, id_workout_program),
        )
        row = await cursor.fetchone()
        return Enrolment(**row) if row else None

    async def create(self, enrolment: Enrolment) -> Enrolment:
        try:
            cursor = await self._connection.execute(
                """INSERT INTO inscribed (id_client, id_workout_program, enrollment_date)
                   VALUES (%s, %s, %s)
                   RETURNING id_client, id_workout_program, enrollment_date""",
                (enrolment.id_client, enrolment.id_workout_program,
                 enrolment.enrollment_date),
            )
            row = await cursor.fetchone()
            if row is None:
                raise RuntimeError("The enrollment insert returned no row.")
            return Enrolment(**row)
        except UniqueViolation as error:
            raise DuplicateResource(
                "enrollment",
                "the client is already enrolled in this workout program",
            ) from error
        except ForeignKeyViolation as error:
            constraint = error.diag.constraint_name
            if constraint == "fk_inscribed_client":
                raise ResourceNotFound("client", enrolment.id_client) from error
            if constraint == "fk_inscribed_workout_program":
                raise ResourceNotFound(
                    "workout program", enrolment.id_workout_program
                ) from error
            raise

    async def list_for_client(self, id_client: int) -> list[Enrolment]:
        return await self.list(id_client=id_client)

    async def list(
        self,
        id_client: Optional[int] = None,
        id_workout_program: Optional[int] = None,
    ) -> list[Enrolment]:
        conditions: list[str] = []
        params: list = []
        if id_client is not None:
            conditions.append("id_client = %s")
            params.append(id_client)
        if id_workout_program is not None:
            conditions.append("id_workout_program = %s")
            params.append(id_workout_program)

        where_clause = ""
        if conditions:
            where_clause = "WHERE " + " AND ".join(conditions)

        cursor = await self._connection.execute(
            f"""SELECT id_client, id_workout_program, enrollment_date
               FROM inscribed {where_clause}
               ORDER BY enrollment_date DESC, id_workout_program""",
            tuple(params),
        )
        return [Enrolment(**row) for row in await cursor.fetchall()]

    async def delete(
        self, id_client: int, id_workout_program: int
    ) -> bool:
        cursor = await self._connection.execute(
            """DELETE FROM inscribed
               WHERE id_client = %s AND id_workout_program = %s""",
            (id_client, id_workout_program),
        )
        return cursor.rowcount > 0

    async def update(
        self,
        id_client: int,
        id_workout_program: int,
        enrollment_date: Optional[date] = None,
    ) -> Enrolment | None:
        if enrollment_date is None:
            return await self.get(id_client, id_workout_program)

        try:
            cursor = await self._connection.execute(
                """UPDATE inscribed
                   SET enrollment_date = %s
                   WHERE id_client = %s AND id_workout_program = %s
                   RETURNING id_client, id_workout_program, enrollment_date""",
                (enrollment_date, id_client, id_workout_program),
            )
            row = await cursor.fetchone()
            if row is None:
                return None
            return Enrolment(**row)
        except ForeignKeyViolation as error:
            constraint = error.diag.constraint_name
            if constraint == "fk_inscribed_client":
                raise ResourceNotFound("client", id_client) from error
            if constraint == "fk_inscribed_workout_program":
                raise ResourceNotFound(
                    "workout program", id_workout_program
                ) from error
            raise
