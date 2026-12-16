"""Use case: retrieve the completed validations of a routine (RF-25, RI-20).

The history is returned in reverse chronological order, matching the
repository contract. Trainers who can generate or validate routines for the
program may read the review history, because both roles need that context.
"""

from __future__ import annotations

from datetime import date

from app.application.dto.routine_review_dto import (
    ListRoutineValidationsInputDTO,
    RoutineValidationOutputDTO,
)
from app.application.exceptions import PermissionDenied, ResourceNotFound
from app.domain.repositories.authorisation_repository import AuthorisationRepository
from app.domain.repositories.routine_repository import RoutineRepository


class ListRoutineValidationsUseCase:
    """Return the validation history of a routine."""

    def __init__(
        self,
        routine_repository: RoutineRepository,
        authorisation_repository: AuthorisationRepository,
    ) -> None:
        self._routines = routine_repository
        self._authorisations = authorisation_repository

    async def execute(
        self, input_dto: ListRoutineValidationsInputDTO
    ) -> list[RoutineValidationOutputDTO]:
        """Load the routine, authorise the actor, and map its validation rows."""
        loaded = await self._routines.get_complete(input_dto.id_routine)
        if loaded is None:
            raise ResourceNotFound("routine", input_dto.id_routine)

        routine, _structure = loaded

        actor = input_dto.actor
        if actor.is_admin():
            pass
        elif actor.is_trainer() and actor.id_user == routine.id_trainer_creator:
            # The creator can always read their own routine's review history.
            pass
        else:
            await self._require_program_read_authorisation(
                actor, routine.id_workout_program
            )

        validations = await self._routines.list_validations(input_dto.id_routine)
        return [
            RoutineValidationOutputDTO.from_entity(validation)
            for validation in validations
        ]

    async def _require_program_read_authorisation(
        self, actor: ActorDTO, id_workout_program: int
    ) -> None:
        """Require an effective ``can_generate`` or ``can_validate`` grant."""
        if not actor.is_trainer():
            raise PermissionDenied(
                "only trainers with an effective can_generate or can_validate "
                "authorisation for the routine's program can perform this operation; "
                f"the actor has the role {actor.role.value}."
            )

        can_generate = await self._authorisations.allows(
            actor.id_user, id_workout_program, "generate", date.today()
        )
        if can_generate:
            return

        can_validate = await self._authorisations.allows(
            actor.id_user, id_workout_program, "validate", date.today()
        )
        if can_validate:
            return

        raise PermissionDenied(
            "the actor has no effective can_generate or can_validate authorisation "
            f"for the workout program {id_workout_program} on {date.today().isoformat()}."
        )
