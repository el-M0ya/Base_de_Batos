"""Use case for updating a client enrollment's date."""

from __future__ import annotations

from datetime import date
from typing import Optional

from app.application.dto.enrolment_dto import EnrolmentOutputDTO
from app.application.exceptions import ResourceNotFound
from app.domain.repositories.enrolment_repository import EnrolmentRepository


class UpdateEnrolmentUseCase:
    """Update an enrollment's date."""

    def __init__(self, enrolment_repository: EnrolmentRepository) -> None:
        self._enrolments = enrolment_repository

    async def execute(
        self,
        id_client: int,
        id_workout_program: int,
        enrollment_date: Optional[date] = None,
    ) -> EnrolmentOutputDTO:
        updated = await self._enrolments.update(
            id_client=id_client,
            id_workout_program=id_workout_program,
            enrollment_date=enrollment_date,
        )
        if updated is None:
            raise ResourceNotFound(
                "enrollment",
                f"client {id_client}, program {id_workout_program}",
            )
        return EnrolmentOutputDTO.from_entity(updated)
