"""DTO for a trainer-authorized training program selector entry."""

from __future__ import annotations

from dataclasses import dataclass

from app.domain.entities.workout_program import WorkoutProgram


@dataclass(frozen=True)
class AuthorizedTrainingProgramDTO:
    """Minimal program identity exposed to an authorized trainer."""

    id_workout_program: int
    name: str
    can_generate: bool = False
    can_validate: bool = False

    @classmethod
    def from_entity(
        cls,
        program: WorkoutProgram,
        *,
        can_generate: bool = False,
        can_validate: bool = False,
    ) -> "AuthorizedTrainingProgramDTO":
        if program.id_workout_program is None:
            raise ValueError("An authorized program must have a persisted identifier.")
        return cls(
            id_workout_program=program.id_workout_program,
            name=program.name,
            can_generate=can_generate,
            can_validate=can_validate,
        )
