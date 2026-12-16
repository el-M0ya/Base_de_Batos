"""Use case: retrieve the completed validations of a routine (RF-25, RI-20).

The history is returned in reverse chronological order, matching the
repository contract. A trainer needs an effective ``can_validate`` or
``can_generate`` authorisation for the routine's workout program that is
effective today because the records contain review decisions and observations.
"""

from __future__ import annotations

from datetime import date

from app.application.dto.routine_review_dto import (
    ListRoutineValidationsInputDTO,
    RoutineValidationOutputDTO,
)
from app.application.exceptions import PermissionDenied, ResourceNotFound
from app.application.services.authorization import require_validation_authorisation
from app.domain.repositories.authorisation_repository import AuthorisationRepository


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
            pass
        else:
            # Accept trainers with either can_generate or can_validate on the program.
            generate_allowed = False
            validate_allowed = False
            try:
                generate_allowed = await (
                    self._authorisations.allows(
                        actor.id_user,
                        routine.id_workout_program,
                        "generate",
                        date.today(),
                    )
                )
            except Exception:
                pass
            if not generate_allowed:
                try:
                    validate_allowed = await (
                        self._authorisations.allows(
                            actor.id_user,
                            routine.id_workout_program,
                            "validate",
                            date.today(),
                        )
                    )
                except Exception:
                    pass
            if not generate_allowed and not validate_allowed:
                raise PermissionDenied(
                    "the actor has no effective can_generate or can_validate "
                    f"authorisation for the workout program "
                    f"{routine.id_workout_program} on {date.today().isoformat()}."
                )

        validations = await self._routines.list_validations(input_dto.id_routine)
        return [
            RoutineValidationOutputDTO.from_entity(validation)
            for validation in validations
        ]
