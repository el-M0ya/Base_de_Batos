"""Use case for listing programs authorized for the current trainer."""

from __future__ import annotations

from datetime import date

from app.application.dto.actor import ActorDTO
from app.application.dto.authorized_training_program_dto import (
    AuthorizedTrainingProgramDTO,
)
from app.application.exceptions import PermissionDenied
from app.domain.repositories.workout_program_repository import (
    WorkoutProgramRepository,
)
from app.domain.value_objects.user_role import UserRole


class ListAuthorizedTrainingProgramsUseCase:
    """Return only active programs authorized to the authenticated trainer."""

    def __init__(self, programs: WorkoutProgramRepository) -> None:
        self._programs = programs

    async def execute(
        self, actor: ActorDTO
    ) -> list[AuthorizedTrainingProgramDTO]:
        if actor.role is not UserRole.TRAINER:
            raise PermissionDenied("only trainers can list their authorized programs")

        programs = await self._programs.list_authorized(actor.id_user, date.today())
        results: list[AuthorizedTrainingProgramDTO] = []
        for program in programs:
            if program.id_workout_program is None:
                continue
            authorization = await self._programs.get_authorisation(
                actor.id_user, program.id_workout_program
            )
            if authorization is None or not authorization.is_active_on(date.today()):
                continue
            results.append(
                AuthorizedTrainingProgramDTO.from_entity(
                    program,
                    can_generate=authorization.can_generate,
                    can_validate=authorization.can_validate,
                )
            )
        return results
