"""Use case: list active assignments for a client with role-based filtering."""

from __future__ import annotations

from datetime import date

from app.application.dto.actor import ActorDTO
from app.application.dto.routine_assignment_dto import AssignmentOutputDTO
from app.application.exceptions import PermissionDenied
from app.application.services.authorization import list_authorized_program_ids
from app.domain.repositories.assignment_repository import AssignmentRepository
from app.domain.repositories.authorisation_repository import AuthorisationRepository
from app.domain.repositories.routine_repository import RoutineRepository


class ListClientAssignmentsUseCase:
    def __init__(
        self,
        assignments: AssignmentRepository,
        routines: RoutineRepository,
        authorisations: AuthorisationRepository,
    ) -> None:
        self._assignments = assignments
        self._routines = routines
        self._authorisations = authorisations

    async def execute(self, *, actor: ActorDTO, id_client: int, on_date: date | None = None) -> list[AssignmentOutputDTO]:
        if actor.is_admin():
            allowed = None
        elif actor.is_trainer():
            allowed = await list_authorized_program_ids(actor, self._authorisations, on_date=on_date or date.today())
        elif actor.id_user == id_client:
            allowed = None
        else:
            raise PermissionDenied("clients can only consult their own assignments")

        items = await self._assignments.list_active_for_client(id_client, on_date)
        result: list[AssignmentOutputDTO] = []
        for assignment in items:
            if allowed is not None:
                loaded = await self._routines.get_complete(assignment.id_routine)
                if loaded is None:
                    continue
                routine, _ = loaded
                if routine.id_workout_program not in allowed:
                    continue
            result.append(AssignmentOutputDTO.from_entity(assignment))
        return result
