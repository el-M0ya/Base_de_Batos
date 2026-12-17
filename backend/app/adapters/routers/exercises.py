"""HTTP endpoints for the exercise bank.

Only the reclassification operation belongs to issue E5-01. The endpoint is
mounted under ``/api/v1`` by the application factory.
"""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, Path, status
from pydantic import BaseModel, ConfigDict, Field

from app.adapters.dependencies import (
    get_current_actor,
    get_delete_exercise_use_case,
    get_reclassify_exercise_use_case,
    get_update_exercise_use_case,
)
from app.adapters.routers._errors import to_http_exception
from app.application.dto.actor import ActorDTO
from app.application.dto.exercise_dto import (
    DeleteExerciseInputDTO,
    ExerciseOutputDTO,
    ReclassifyExerciseInputDTO,
    UpdateExerciseInputDTO,
)
from app.application.exceptions import ApplicationError
from app.application.use_cases.delete_exercise import DeleteExerciseUseCase
from app.application.use_cases.reclassify_exercise import ReclassifyExerciseUseCase
from app.application.use_cases.update_exercise import UpdateExerciseUseCase
from app.domain.exceptions.domain_exceptions import DomainException

router = APIRouter(prefix="/exercises", tags=["exercises"])


class ReclassifyExerciseRequest(BaseModel):
    """Body accepted by the reclassification endpoint."""

    model_config = ConfigDict(extra="forbid")

    exercise_type: str = Field(min_length=1, max_length=50)
    muscle_group_id: int = Field(ge=1)


@router.put(
    "/{id_exercise}/classification",
    response_model=ExerciseOutputDTO,
    status_code=status.HTTP_200_OK,
    summary="Reclassify an exercise",
    description=(
        "Changes the exercise type and muscle group of an exercise. "
        "Only the trainer that created the exercise can perform this operation."
    ),
)
async def reclassify_exercise(
    body: ReclassifyExerciseRequest,
    id_exercise: int = Path(ge=1),
    actor: ActorDTO = Depends(get_current_actor),
    use_case: ReclassifyExerciseUseCase = Depends(get_reclassify_exercise_use_case),
) -> ExerciseOutputDTO:
    """Reclassify an exercise, translating application errors to HTTP errors."""
    try:
        return await use_case.execute(
            ReclassifyExerciseInputDTO(
                actor=actor,
                id_exercise=id_exercise,
                exercise_type=body.exercise_type,
                muscle_group_id=body.muscle_group_id,
            )
        )
    except (ApplicationError, DomainException) as error:
        raise to_http_exception(error) from error


class UpdateExerciseRequest(BaseModel):
    """Body accepted when updating an exercise name and description."""

    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=150)
    description: Optional[str] = None


@router.put(
    "/{id_exercise}",
    response_model=ExerciseOutputDTO,
    status_code=status.HTTP_200_OK,
    summary="Update an exercise name and description",
    description=(
        "Changes the name and optional description of an exercise. "
        "Only the trainer who created the exercise can perform this operation. "
        "The exercise type and muscle group are preserved."
    ),
)
async def update_exercise(
    body: UpdateExerciseRequest,
    id_exercise: int = Path(ge=1),
    actor: ActorDTO = Depends(get_current_actor),
    use_case: UpdateExerciseUseCase = Depends(get_update_exercise_use_case),
) -> ExerciseOutputDTO:
    """Update an exercise's name and description."""
    try:
        return await use_case.execute(
            UpdateExerciseInputDTO(
                actor=actor,
                id_exercise=id_exercise,
                name=body.name,
                description=body.description,
            )
        )
    except (ApplicationError, DomainException) as error:
        raise to_http_exception(error) from error


@router.delete(
    "/{id_exercise}",
    response_model=ExerciseOutputDTO,
    status_code=status.HTTP_200_OK,
    summary="Delete an exercise",
    description=(
        "Removes an exercise from the bank. Only an administrator can perform "
        "this operation, and only when no routine references the exercise."
    ),
)
async def delete_exercise(
    id_exercise: int = Path(ge=1),
    actor: ActorDTO = Depends(get_current_actor),
    use_case: DeleteExerciseUseCase = Depends(get_delete_exercise_use_case),
) -> ExerciseOutputDTO:
    """Delete an exercise, translating application errors to HTTP errors."""
    try:
        return await use_case.execute(
            DeleteExerciseInputDTO(actor=actor, id_exercise=id_exercise)
        )
    except (ApplicationError, DomainException) as error:
        raise to_http_exception(error) from error
