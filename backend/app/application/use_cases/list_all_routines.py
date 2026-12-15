"""Administrator use case for listing routine summaries."""

from __future__ import annotations

from app.application.dto.actor import ActorDTO
from app.application.dto.routine_dto import AdminRoutineSummaryDTO
from app.application.use_cases.user.helpers import require_admin
from app.domain.repositories.routine_repository import RoutineRepository


class ListAllRoutinesUseCase:
    """Return routine summaries to an administrator."""

    def __init__(self, routines: RoutineRepository) -> None:
        self._routines = routines

    async def execute(self, actor: ActorDTO) -> tuple[AdminRoutineSummaryDTO, ...]:
        require_admin(actor)
        routines = await self._routines.list_all()
        return tuple(AdminRoutineSummaryDTO.from_entity(routine) for routine in routines)
