"""Use case for deleting a client enrollment."""

from __future__ import annotations

from app.application.dto.actor import ActorDTO
from app.application.exceptions import InvalidInput, ResourceNotFound
from app.application.services.authorization import require_program_access
from app.domain.repositories.authorisation_repository import AuthorisationRepository
from app.domain.repositories.enrolment_repository import EnrolmentRepository


class DeleteEnrolmentUseCase:
    def __init__(
        self,
        enrolment_repository: EnrolmentRepository,
        authorisations: AuthorisationRepository | None = None,
    ) -> None:
        self._enrolments = enrolment_repository
        self._authorisations = authorisations

    async def execute(self, *, actor: ActorDTO, id_client: int, id_workout_program: int) -> None:
        if self._authorisations is None:
            raise InvalidInput("authorization repository is required")
        existing = await self._enrolments.get(id_client, id_workout_program)
        if existing is None:
            raise ResourceNotFound("enrollment", f"client {id_client}, program {id_workout_program}")
        await require_program_access(actor, id_workout_program, self._authorisations)
        deleted = await self._enrolments.delete(id_client, id_workout_program)
        if not deleted:
            raise ResourceNotFound("enrollment", f"client {id_client}, program {id_workout_program}")
