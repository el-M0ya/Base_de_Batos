"""Use case: list routines created by the authenticated trainer."""

from __future__ import annotations

from app.application.dto.routine_dto import (
    ListMyRoutinesInputDTO,
    AdminRoutineSummaryDTO,
)
from app.application.exceptions import PermissionDenied
from app.domain.repositories.routine_repository import RoutineRepository


class ListMyRoutinesUseCase:
    """List every routine created by the requesting trainer.

    No ``can_generate`` or ``can_validate`` grant is required: the trainer
    always owns the routines returned by this query. Optional status and
    workout-program filters are passed to the repository so they are applied
    in SQL rather than after loading unrelated rows.
    """

    def __init__(self, routine_repository: RoutineRepository) -> None:
        self._routines = routine_repository

    async def execute(
        self, input_dto: ListMyRoutinesInputDTO
    ) -> tuple[AdminRoutineSummaryDTO, ...]:
        actor = input_dto.actor
        if not actor.is_trainer():
            raise PermissionDenied(
                "only trainers can list their own routines; "
                f"the actor has the role {actor.role.value}."
            )

        routines = await self._routines.list_by_creator(
            id_trainer=actor.id_user,
            status=input_dto.status,
            id_workout_program=input_dto.id_workout_program,
        )
        return tuple(AdminRoutineSummaryDTO.from_entity(routine) for routine in routines)
