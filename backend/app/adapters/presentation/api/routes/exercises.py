"""Exercise HTTP routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query, status

from app.adapters.dependencies import get_current_actor
from app.adapters.presentation.api.dependencies import get_exercise_dependencies
from app.adapters.presentation.api.schemas.exercise_schema import (
    CreateExerciseRequest,
    ExerciseResponse,
)
from app.adapters.routers._errors import to_http_exception
from app.application.dto.actor import ActorDTO
from app.application.dto.exercise_dto import (
    CreateExerciseInputDTO,
    ListExercisesInputDTO,
)
from app.application.exceptions import ApplicationError
from app.domain.exceptions.domain_exceptions import DomainException
from app.infrastructure.dependencies import ExerciseDependencies

router = APIRouter(prefix="/exercises", tags=["Exercises"])


@router.post("", response_model=ExerciseResponse, status_code=status.HTTP_201_CREATED)
async def create_exercise(
    payload: CreateExerciseRequest,
    actor: ActorDTO = Depends(get_current_actor),
    dependencies: ExerciseDependencies = Depends(get_exercise_dependencies),
) -> ExerciseResponse:
    try:
        result = await dependencies.create_exercise.execute(
            CreateExerciseInputDTO(
                actor=actor,
                name=payload.name,
                exercise_type=payload.exercise_type,
                muscle_group_id=payload.muscle_group_id,
                description=payload.description,
                registration_date=payload.registration_date,
            )
        )
    except (ApplicationError, DomainException) as error:
        raise to_http_exception(error) from error
    return ExerciseResponse.from_dto(result)


@router.get("", response_model=list[ExerciseResponse])
async def list_exercises(
    muscle_group_id: int | None = Query(default=None, gt=0),
    exercise_type: str | None = None,
    order_by: str = "name",
    descending: bool = False,
    actor: ActorDTO = Depends(get_current_actor),
    dependencies: ExerciseDependencies = Depends(get_exercise_dependencies),
) -> list[ExerciseResponse]:
    result = await dependencies.list_exercises.execute(
        ListExercisesInputDTO(
            actor=actor,
            muscle_group_id=muscle_group_id,
            exercise_type=exercise_type,
            order_by=order_by,
            descending=descending,
        )
    )
    return [ExerciseResponse.from_dto(item) for item in result]
