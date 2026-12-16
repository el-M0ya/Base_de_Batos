"""Use case for listing the training programs a client is enrolled in."""

from __future__ import annotations

from app.application.dto.actor import ActorDTO
from app.application.dto.enrolment_dto import EnrolmentOutputDTO
from app.application.exceptions import InvalidInput, PermissionDenied, ResourceNotFound
from app.application.services.authorization import list_authorized_program_ids
from app.domain.repositories.authorisation_repository import AuthorisationRepository
from app.domain.repositories.enrolment_repository import EnrolmentRepository


class ListClientEnrolmentsUseCase:
    def __init__(
        self,
        enrolment_repository: EnrolmentRepository,
        authorisations: AuthorisationRepository | None = None,
    ) -> None:
        self._enrolments = enrolment_repository
        self._authorisations = authorisations

    async def execute(self, *, actor: ActorDTO, id_client: int) -> tuple[EnrolmentOutputDTO, ...]:
        if not isinstance(id_client, int) or isinstance(id_client, bool) or id_client <= 0:
            raise InvalidInput("id_client must be an integer greater than 0")
        if not actor.is_admin() and not actor.is_trainer():
            raise PermissionDenied(
                "only administrators or authorized trainers can list client enrollments; "
                f"the actor has the role {actor.role.value}."
            )
        if not await self._enrolments.client_exists(id_client):
            raise ResourceNotFound("client", id_client)
        rows = await self._enrolments.list_for_client(id_client)
        if actor.is_admin():
            return tuple(EnrolmentOutputDTO.from_entity(item) for item in rows)
        if self._authorisations is None:
            raise PermissionDenied("authorization repository is required")
        allowed = await list_authorized_program_ids(actor, self._authorisations)
        return tuple(
            EnrolmentOutputDTO.from_entity(item)
            for item in rows
            if item.id_workout_program in allowed
        )
