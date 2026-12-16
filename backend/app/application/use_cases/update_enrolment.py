"""Use case for updating a client enrollment's date."""

from __future__ import annotations

from datetime import date
from typing import Optional

from app.application.dto.actor import ActorDTO
from app.application.dto.enrolment_dto import EnrolmentOutputDTO
from app.application.exceptions import InvalidInput, ResourceNotFound
from app.application.services.authorization import require_program_access
from app.domain.repositories.authorisation_repository import AuthorisationRepository
from app.domain.repositories.enrolment_repository import EnrolmentRepository


class UpdateEnrolmentUseCase:
    """Update an enrollment's date."""

    def __init__(
        self,
        enrolment_repository: EnrolmentRepository,
        authorisations: AuthorisationRepository | None = None,
    ) -> None:
        self._enrolments = enrolment_repository
        self._authorisations = authorisations

    async def execute(
        self,
        *,
        actor: ActorDTO,
        id_client: int,
        id_workout_program: int,
        enrollment_date: Optional[date] = None,
    ) -> EnrolmentOutputDTO:
        if self._authorisations is None:
            raise InvalidInput("authorization repository is required")
        existing = await self._enrolments.get(id_client, id_workout_program)
        if existing is None:
            raise ResourceNotFound(
                "enrollment",
                f"client {id_client}, program {id_workout_program}",
            )
        await require_program_access(
            actor,
            id_workout_program,
            self._authorisations,
            on_date=enrollment_date or existing.enrollment_date,
        )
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
