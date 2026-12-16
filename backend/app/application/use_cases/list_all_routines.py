"""Administrator use case for listing routine summaries."""

from __future__ import annotations

from app.application.dto.actor import ActorDTO
from app.application.dto.routine_dto import AdminRoutineSummaryDTO
from app.application.use_cases.user.helpers import require_admin
from app.domain.entities.routine import RoutineStatus
from app.domain.repositories.routine_repository import RoutineRepository


class ListAllRoutinesUseCase:
    """Return routine summaries to an administrator."""

    def __init__(self, routines: RoutineRepository) -> None:
        self._routines = routines

    async def execute(
        self,
        actor: ActorDTO,
        *,
        id_workout_program: int | None = None,
        status: RoutineStatus | str | None = None,
    ) -> tuple[AdminRoutineSummaryDTO, ...]:
        require_admin(actor)
        status_value = RoutineStatus(status) if status is not None else None
        routines = await self._routines.list_all(
            id_workout_program=id_workout_program,
            status=status_value,
        )
        return tuple(AdminRoutineSummaryDTO.from_entity(routine) for routine in routines)
