"""Use case: update an exercise name and description.

Only the trainer who created the exercise may change its name and description.
The use case validates permissions, duplicate-free name (U-12), and preserves
classification, author, and registration date.
"""

from __future__ import annotations

from dataclasses import replace

from app.application.dto.exercise_dto import (
    ExerciseOutputDTO,
    UpdateExerciseInputDTO,
)
from app.application.exceptions import (
    DuplicateResource,
    InvalidInput,
    PermissionDenied,
    ResourceNotFound,
)
from app.domain.exceptions.domain_exceptions import DomainException
from app.domain.repositories.exercise_repository import ExerciseRepository
from app.domain.value_objects.user_role import UserRole


class UpdateExerciseUseCase:
    """Change the name and/or description of an exercise authored by the actor."""

    def __init__(self, exercise_repository: ExerciseRepository) -> None:
        self._exercises = exercise_repository

    async def execute(self, input_dto: UpdateExerciseInputDTO) -> ExerciseOutputDTO:
        actor = input_dto.actor

        # Only trainers can modify exercises they authored.
        if actor.role is not UserRole.TRAINER:
            raise PermissionDenied(
                "only the trainer who created the exercise can update it; "
                f"the actor has the role {actor.role.value}."
            )

        exercise = await self._exercises.get_by_id(input_dto.id_exercise)
        if exercise is None:
            raise ResourceNotFound("exercise", input_dto.id_exercise)

        # RF-15 analog: only the author may modify.
        if not exercise.is_authored_by(actor.id_user):
            raise PermissionDenied(
                "only the trainer who created the exercise can update it."
            )

        # Validate the new name through the domain entity (cleaning, length,
        # non-empty). Build a temporary entity to validate the name without
        # changing classification.
        from app.domain.entities.exercise import Exercise
        from app.domain.entities.muscle_group import MuscleGroup
        from app.domain.value_objects.exercise_type import ExerciseType

        try:
            validated = Exercise(
                name=input_dto.name,
                exercise_type=ExerciseType.from_value(exercise.exercise_type.value),
                muscle_group=MuscleGroup(
                    id_muscle_group=exercise.muscle_group.id_muscle_group,
                    name=exercise.muscle_group.name,
                ),
                id_trainer_creator=exercise.id_trainer_creator,
                id_exercise=exercise.id_exercise,
                description=input_dto.description,
                registration_date=exercise.registration_date,
            )
        except DomainException as error:
            raise InvalidInput(str(error)) from error

        # Duplicate check on the new name within the same muscle group.
        duplicate = await self._exercises.find_duplicate(
            validated.normalized_name,
            exercise.muscle_group.id_muscle_group,
            exclude_id=exercise.id_exercise,
        )
        if duplicate is not None:
            raise DuplicateResource(
                "exercise",
                "an exercise with the same name already exists in the muscle "
                f"group {exercise.muscle_group.name!r} "
                f"(id_exercise={duplicate.id_exercise}, name={duplicate.name!r}).",
                existing=duplicate,
            )

        # Update the existing entity via replace (preserves id_exercise).
        updated = replace(
            exercise,
            name=validated.name,
            description=validated.description,
        )
        saved = await self._exercises.save(updated)
        return ExerciseOutputDTO.from_entity(saved)
