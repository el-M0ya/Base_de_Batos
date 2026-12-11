"""Use case for listing client enrollments with optional filters."""

from __future__ import annotations

from app.application.dto.enrolment_dto import EnrolmentOutputDTO
from app.domain.repositories.enrolment_repository import EnrolmentRepository


class ListEnrolmentsUseCase:
    """Return enrollments, optionally filtered by client or program."""

    def __init__(self, enrolment_repository: EnrolmentRepository) -> None:
        self._enrolments = enrolment_repository

    async def execute(
        self,
        id_client: int | None = None,
        id_workout_program: int | None = None,
    ) -> list[EnrolmentOutputDTO]:
        rows = await self._enrolments.list(
            id_client=id_client,
            id_workout_program=id_workout_program,
        )
        return [EnrolmentOutputDTO.from_entity(row) for row in rows]
