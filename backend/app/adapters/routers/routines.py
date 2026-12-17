"""FastAPI routes for routine generation and retrieval.

Exposes:

* ``GET /routines?creator=me`` — lists every routine created by the
  authenticated trainer, with optional status and program filters (issue #233).
* ``POST /routines`` — accepts generation parameters and returns the created
  routine with identifier, program, creator, date, status, parameters and
  composition (issue E6-03).
* ``GET /routines/{id_routine}`` — returns a complete routine by identifier,
  including its nested JSONB structure.

All endpoints are protected with authentication (``get_current_actor``) and
program-level authorization enforced by the application use cases. Domain and
application errors are translated to the uniform API error format through
``to_http_exception``.
"""

from __future__ import annotations

from datetime import date
from decimal import Decimal
from typing import Any, Literal

from fastapi import APIRouter, Depends, Path, Query, status
from pydantic import BaseModel, ConfigDict, Field

from app.adapters.dependencies import (
    get_current_actor,
    get_generate_routine_use_case,
    get_get_routine_use_case,
    get_list_all_routines_use_case,
    get_list_my_routines_use_case,
    get_resubmit_routine_use_case,
    get_list_routine_validations_use_case,
    get_submit_routine_for_review_use_case,
)
from app.adapters.routers._errors import to_http_exception
from app.application.dto.actor import ActorDTO
from app.application.dto.routine_dto import (
    AdminRoutineSummaryDTO,
    ListMyRoutinesInputDTO,
    RoutineSummaryDTO,
)
from app.application.dto.routine_generation_dto import (
    GenerateRoutineInputDTO,
    GeneratedRoutineOutputDTO,
)
from app.application.dto.routine_review_dto import RoutineValidationOutputDTO
from app.application.dto.routine_retrieval_dto import GetRoutineInputDTO
from app.application.exceptions import ApplicationError
from app.application.exceptions import PermissionDenied
from app.application.use_cases.generate_routine import GenerateRoutineUseCase
from app.application.use_cases.get_routine import GetRoutineUseCase
from app.application.use_cases.list_all_routines import ListAllRoutinesUseCase
from app.application.use_cases.list_my_routines import ListMyRoutinesUseCase
from app.application.use_cases.resubmit_routine import ResubmitRoutineUseCase
from app.application.use_cases.submit_routine_for_review import (
    SubmitRoutineForReviewUseCase,
)
from app.domain.entities.routine import RoutineStatus
from app.domain.exceptions.domain_exceptions import DomainException

router = APIRouter(prefix="/routines", tags=["routines"])


class ResubmitRoutineRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    observations: str | None = Field(default=None, max_length=2000)


class ResubmitRoutineResponse(BaseModel):
    id_routine: int
    status: str


class SubmitRoutineForReviewRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")


class SubmitRoutineForReviewResponse(BaseModel):
    id_routine: int
    status: str


@router.get(
    "",
    response_model=tuple[AdminRoutineSummaryDTO | RoutineSummaryDTO, ...],
    summary="List routines for an administrator or the authenticated trainer",
)
async def list_routines(
    creator: Literal["me"] | None = Query(default=None),
    status_filter: RoutineStatus | None = Query(default=None, alias="status"),
    program_id: int | None = Query(default=None, ge=1),
    id_workout_program: int | None = Query(default=None, ge=1),
    actor: ActorDTO = Depends(get_current_actor),
    all_routines: ListAllRoutinesUseCase = Depends(get_list_all_routines_use_case),
    my_routines: ListMyRoutinesUseCase = Depends(get_list_my_routines_use_case),
) -> tuple[AdminRoutineSummaryDTO | RoutineSummaryDTO, ...]:
    try:
        selected_program = program_id if program_id is not None else id_workout_program
        if actor.is_admin():
            return await all_routines.execute(
                actor, id_workout_program=selected_program, status=status_filter
            )
        if creator != "me":
            raise PermissionDenied("trainers must use creator=me to list their routines.")
        return await my_routines.execute(
            ListMyRoutinesInputDTO(
                actor=actor,
                status=status_filter,
                id_workout_program=selected_program,
            )
        )
    except (ApplicationError, DomainException) as error:
        raise to_http_exception(error) from error


# ---------------------------------------------------------------------------
# Request / response schemas
# ---------------------------------------------------------------------------

class CompositionEntry(BaseModel):
    """One exercised item inside a routine's composition."""

    model_config = ConfigDict(extra="forbid")

    id_exercise: int
    execution_order: int
    sets: int
    repetitions: int
    rest_seconds: int


class ParametersResponse(BaseModel):
    """Generation-parameter snapshot attached to a routine."""

    model_config = ConfigDict(extra="forbid")

    total_exercises: int
    intensity_level: str
    cardio_ratio: str
    strength_ratio: str
    flexibility_ratio: str
    covered_muscle_group_ids: list[int]


class RoutineResponse(BaseModel):
    """Complete routine exposed through the API."""

    model_config = ConfigDict(extra="forbid")

    id_routine: int
    name: str
    id_workout_program: int
    id_trainer_creator: int
    creation_date: date
    status: str
    parameters: ParametersResponse
    composition: list[CompositionEntry]
    structure: dict
    # Lineage (RF-27): the routine this one derives from (replaced or adjusted)
    # and the routine that replaced this one.
    id_routine_origin: int | None = None
    id_successor_routine: int | None = None


class GenerateRoutineRequest(BaseModel):
    """Parameters to request automatic routine generation."""

    model_config = ConfigDict(extra="forbid")

    id_workout_program: int = Field(ge=1)
    # Kept optional here so a missing/blank name is reported as INVALID_INPUT
    # by the application DTO rather than as a generic schema error.
    name: str | None = Field(
        default=None,
        description="Trainer-chosen routine name (1-100 characters after trimming).",
    )
    strategy_name: str = Field(default="balanced", min_length=1, max_length=100)
    total_exercises: int = Field(gt=0)
    target_intensity: str = Field(min_length=1, max_length=50)
    exercise_type_proportions: dict[str, Decimal]
    generation_date: date = Field(default_factory=date.today)
    id_routine_origin: int | None = Field(default=None, ge=1)


# ---------------------------------------------------------------------------
# Mapping helpers
# ---------------------------------------------------------------------------

def _map_output_to_response(output: GeneratedRoutineOutputDTO) -> RoutineResponse:
    """Map a generation/retrieval output DTO to the public response model.

    Shared by both endpoints so generation and retrieval expose the exact same
    response shape (DRY).
    """
    routine = output.routine
    parameters = output.parameters

    composition: list[CompositionEntry] = []
    for entry in output.composition:
        if isinstance(entry, dict):
            composition.append(
                CompositionEntry(
                    id_exercise=entry["id_exercise"],
                    execution_order=entry["execution_order"],
                    sets=entry["sets"],
                    repetitions=entry["repetitions"],
                    rest_seconds=entry["rest_seconds"],
                )
            )
        else:
            # GeneratedExercise coming from the generation use case.
            composition.append(
                CompositionEntry(
                    id_exercise=entry.exercise.id_exercise,
                    execution_order=entry.order,
                    sets=entry.sets,
                    repetitions=entry.repetitions,
                    rest_seconds=entry.rest_seconds,
                )
            )

    return RoutineResponse(
        id_routine=routine.id_routine,
        name=routine.name,
        id_workout_program=routine.id_workout_program,
        id_trainer_creator=routine.id_trainer_creator,
        creation_date=routine.creation_date,
        status=routine.status.value,
        parameters=ParametersResponse(
            total_exercises=parameters.total_exercises,
            intensity_level=parameters.intensity_level.value,
            cardio_ratio=str(parameters.cardio_ratio),
            strength_ratio=str(parameters.strength_ratio),
            flexibility_ratio=str(parameters.flexibility_ratio),
            covered_muscle_group_ids=parameters.covered_muscle_group_ids,
        ),
        composition=composition,
        structure=output.structure.to_dict(),
        id_routine_origin=routine.id_routine_origin,
        id_successor_routine=output.id_successor_routine,
    )


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@router.post(
    "",
    response_model=RoutineResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Generate a training routine automatically",
)
async def generate_routine(
    request: GenerateRoutineRequest,
    actor: ActorDTO = Depends(get_current_actor),
    use_case: GenerateRoutineUseCase = Depends(get_generate_routine_use_case),
) -> RoutineResponse:
    """Generate and persist a routine for the requested program.

    The authenticated trainer must hold an effective ``can_generate``
    authorisation for the program. Invalid parameters are rejected before the
    strategy is invoked, so no row is written for a bad request.
    """
    try:
        result = await use_case.execute(
            GenerateRoutineInputDTO(
                actor=actor,
                id_workout_program=request.id_workout_program,
                name=request.name,
                strategy_name=request.strategy_name,
                total_exercises=request.total_exercises,
                target_intensity=request.target_intensity,
                exercise_type_proportions=request.exercise_type_proportions,
                generation_date=request.generation_date,
                id_routine_origin=request.id_routine_origin,
            )
        )
    except (ApplicationError, DomainException) as error:
        raise to_http_exception(error) from error

    return _map_output_to_response(result)


@router.get(
    "/{id_routine}",
    response_model=RoutineResponse,
    summary="Retrieve a complete routine by identifier",
)
async def get_routine(
    id_routine: int = Path(ge=1),
    actor: ActorDTO = Depends(get_current_actor),
    use_case: GetRoutineUseCase = Depends(get_get_routine_use_case),
) -> RoutineResponse:
    """Return the complete routine including its nested JSONB structure.

    The authenticated trainer must hold an effective ``can_generate``
    authorisation for the routine's program. The JSONB structure is returned
    deserialized, without information loss.
    """
    try:
        result = await use_case.execute(
            GetRoutineInputDTO(actor=actor, id_routine=id_routine)
        )
    except (ApplicationError, DomainException) as error:
        raise to_http_exception(error) from error

    return _map_output_to_response(result)


@router.get(
    "/{id_routine}/validations",
    response_model=list[RoutineValidationOutputDTO],
    summary="List validations for a routine",
)
async def list_routine_validations(
    id_routine: int = Path(ge=1),
    actor: ActorDTO = Depends(get_current_actor),
    use_case: ListRoutineValidationsUseCase = Depends(get_list_routine_validations_use_case),
) -> list[RoutineValidationOutputDTO]:
    """Return the validation history of a routine.

    The authenticated trainer must hold an effective ``can_generate`` or
    ``can_validate`` authorisation for the routine's workout program.
    Validations are ordered newest-first (most recent decision first).
    """
    try:
        result = await use_case.execute(
            ListRoutineValidationsInputDTO(actor=actor, id_routine=id_routine)
        )
    except (ApplicationError, DomainException) as error:
        raise to_http_exception(error) from error

    return result


@router.post(
    "/{id_routine}/resubmit",
    response_model=ResubmitRoutineResponse,
    summary="Resubmit a rejected routine for review",
)
async def resubmit_routine(
    request: ResubmitRoutineRequest,
    id_routine: int = Path(ge=1),
    actor: ActorDTO = Depends(get_current_actor),
    use_case: ResubmitRoutineUseCase = Depends(get_resubmit_routine_use_case),
) -> ResubmitRoutineResponse:
    """Return a creator-owned rejected routine to the review queue."""
    del request  # The current domain has no persisted resubmission note field.
    try:
        result = await use_case.execute(actor, id_routine)
    except (ApplicationError, DomainException) as error:
        raise to_http_exception(error) from error
    return ResubmitRoutineResponse(**result)


@router.post(
    "/{id_routine}/submit-for-review",
    response_model=SubmitRoutineForReviewResponse,
    status_code=status.HTTP_200_OK,
    summary="Submit a draft routine for review",
)
async def submit_routine_for_review(
    id_routine: int = Path(ge=1),
    actor: ActorDTO = Depends(get_current_actor),
    use_case: SubmitRoutineForReviewUseCase = Depends(
        get_submit_routine_for_review_use_case
    ),
) -> SubmitRoutineForReviewResponse:
    """Send a creator-owned draft routine to the review queue."""
    try:
        result = await use_case.execute(actor, id_routine)
    except (ApplicationError, DomainException) as error:
        raise to_http_exception(error) from error
    return SubmitRoutineForReviewResponse(**result)
