"""Use case for resubmitting a creator's rejected routine."""

from __future__ import annotations

from app.application.dto.actor import ActorDTO
from app.application.exceptions import InvalidInput, PermissionDenied, ResourceNotFound
from app.domain.entities.routine import RoutineStatus
from app.domain.exceptions.domain_exceptions import DomainException
from app.domain.repositories.routine_repository import RoutineRepository


class ResubmitRoutineUseCase:
    """Move a creator-owned rejected routine back into the review queue."""

    def __init__(self, routines: RoutineRepository) -> None:
        self._routines = routines

    async def execute(self, actor: ActorDTO, id_routine: int) -> dict[str, int | str]:
        if not actor.is_trainer():
            raise PermissionDenied("only trainers can resubmit routines.")

        loaded = await self._routines.get_complete(id_routine)
        if loaded is None:
            raise ResourceNotFound("routine", id_routine)
        routine, _structure = loaded
        if routine.id_trainer_creator != actor.id_user:
            raise PermissionDenied("only the routine creator can resubmit it.")
        if routine.status is not RoutineStatus.REJECTED:
            raise InvalidInput("only rejected routines can be resubmitted.")

        try:
            routine.resubmit_for_review()
        except DomainException as error:
            raise InvalidInput(str(error)) from error

        saved = await self._routines.resubmit_rejected(id_routine, actor.id_user)
        return {"id_routine": id_routine, "status": saved.status.value}
