"""DTO for a trainer-authorized training program selector entry."""

from __future__ import annotations

from dataclasses import dataclass

from app.domain.entities.workout_program import WorkoutProgram


@dataclass(frozen=True)
class AuthorizedTrainingProgramDTO:
    """Minimal program identity exposed to an authorized trainer."""

    id_workout_program: int
    name: str

    @classmethod
    def from_entity(cls, program: WorkoutProgram) -> "AuthorizedTrainingProgramDTO":
        if program.id_workout_program is None:
            raise ValueError("An authorized program must have a persisted identifier.")
        return cls(id_workout_program=program.id_workout_program, name=program.name)
