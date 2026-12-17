"""Use case for submitting a creator's draft routine for review."""

from __future__ import annotations

from app.application.dto.actor import ActorDTO
from app.application.exceptions import InvalidInput, PermissionDenied, ResourceNotFound
from app.domain.entities.routine import RoutineStatus
from app.domain.exceptions.domain_exceptions import DomainException
from app.domain.repositories.routine_repository import RoutineRepository


class SubmitRoutineForReviewUseCase:
    """Move a creator-owned draft routine into the review queue."""

    def __init__(self, routines: RoutineRepository) -> None:
        self._routines = routines

    async def execute(self, actor: ActorDTO, id_routine: int) -> dict[str, int | str]:
        if not actor.is_trainer():
            raise PermissionDenied("only trainers can submit routines for review.")

        loaded = await self._routines.get_complete(id_routine)
        if loaded is None:
            raise ResourceNotFound("routine", id_routine)
        routine, _structure = loaded
        if routine.id_trainer_creator != actor.id_user:
            raise PermissionDenied("only the routine creator can submit it for review.")
        if routine.status is not RoutineStatus.DRAFT:
            raise InvalidInput("only draft routines can be submitted for review.")

        try:
            routine.submit_for_review()
        except DomainException as error:
            raise InvalidInput(str(error)) from error

        # Update the stored routine; `save` would insert a copy of it.
        saved = await self._routines.submit_draft(id_routine, actor.id_user)
        return {"id_routine": id_routine, "status": saved.status.value}
