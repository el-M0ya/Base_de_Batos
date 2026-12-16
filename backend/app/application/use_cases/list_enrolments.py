"""Use case for listing client enrollments with optional filters."""

from __future__ import annotations

from app.application.dto.actor import ActorDTO
from app.application.dto.enrolment_dto import EnrolmentOutputDTO
from app.application.exceptions import PermissionDenied
from app.application.services.authorization import (
    list_authorized_program_ids,
    require_program_access,
)
from app.domain.repositories.authorisation_repository import AuthorisationRepository
from app.domain.repositories.enrolment_repository import EnrolmentRepository


class ListEnrolmentsUseCase:
    """Return enrollments, optionally filtered by client or program."""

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
        id_client: int | None = None,
        id_workout_program: int | None = None,
    ) -> list[EnrolmentOutputDTO]:
        if actor.is_admin():
            rows = await self._enrolments.list(
                id_client=id_client,
                id_workout_program=id_workout_program,
            )
            return [EnrolmentOutputDTO.from_entity(row) for row in rows]

        if not actor.is_trainer():
            raise PermissionDenied(
                "only administrators or authorized trainers can list enrollments; "
                f"the actor has the role {actor.role.value}."
            )
        if self._authorisations is None:
            raise PermissionDenied("authorization repository is required")

        if id_workout_program is not None:
            await require_program_access(actor, id_workout_program, self._authorisations)
            rows = await self._enrolments.list(
                id_client=id_client,
                id_workout_program=id_workout_program,
            )
            return [EnrolmentOutputDTO.from_entity(row) for row in rows]

        allowed = await list_authorized_program_ids(actor, self._authorisations)
        rows = await self._enrolments.list(id_client=id_client, id_workout_program=None)
        return [
            EnrolmentOutputDTO.from_entity(row)
            for row in rows
            if row.id_workout_program in allowed
        ]
