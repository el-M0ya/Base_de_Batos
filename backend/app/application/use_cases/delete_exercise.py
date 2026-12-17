"""Use case: delete an exercise from the bank (administrator only).

The operation is rejected when the exercise does not exist or when a routine
references it (FK in ``contains``); the repository translates that latter case
into a ``BusinessRuleViolation``.
"""

from __future__ import annotations

from app.application.dto.exercise_dto import (
    DeleteExerciseInputDTO,
    ExerciseOutputDTO,
)
from app.application.exceptions import ResourceNotFound
from app.application.services.authorization import require_admin
from app.domain.repositories.exercise_repository import ExerciseRepository


class DeleteExerciseUseCase:
    """Delete an exercise only when no relation references it."""

    def __init__(self, exercise_repository: ExerciseRepository) -> None:
        self._exercises = exercise_repository

    async def execute(self, input_dto: DeleteExerciseInputDTO) -> ExerciseOutputDTO:
        require_admin(input_dto.actor, "delete exercises")

        current = await self._exercises.get_by_id(input_dto.id_exercise)
        if current is None:
            raise ResourceNotFound("exercise", input_dto.id_exercise)

        deleted = await self._exercises.delete(input_dto.id_exercise)
        return ExerciseOutputDTO.from_entity(deleted)
