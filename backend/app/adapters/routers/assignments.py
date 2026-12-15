"""FastAPI routes for routine assignments (issue E8-02).

Exposes:

* ``POST /assignments`` — creates a routine assignment (administrators only).
* ``GET /assignments/client/{id_client}`` — lists a client's active assignments.
* ``GET /assignments/clients/{id_client}/active-routine`` — returns the
  client's active routine with parameters, composition and JSONB structure
  through an optimized single JOIN query.

Administrators can manage assignments. Clients can access only their own
assigned routines. Domain and application errors are translated to the uniform
API error format through ``to_http_exception``. No business rules are placed
in the controller; all decisions are delegated to the application use cases.
"""

from __future__ import annotations

from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, Path, status
from pydantic import BaseModel, ConfigDict, Field

from app.adapters.dependencies import (
    get_assign_routine_use_case,
    get_client_active_routine_use_case,
    get_current_actor,
    get_routine_repository,
    get_transaction_manager,
    require_admin,
)
from app.adapters.routers._errors import to_http_exception
from app.application.dto.actor import ActorDTO
from app.application.dto.client_routine_dto import (
    ClientActiveRoutineOutputDTO,
    GetClientActiveRoutineInputDTO,
)
from app.application.dto.routine_assignment_dto import (
    AssignRoutineInputDTO,
    AssignmentOutputDTO,
)
from app.application.exceptions import ApplicationError, PermissionDenied
from app.application.use_cases.assign_routine import AssignRoutineUseCase
from app.application.use_cases.get_client_active_routine import (
    GetClientActiveRoutineUseCase,
)
from app.domain.entities.routine_parameters import RoutineParameters
from app.domain.entities.routine_structure import RoutineStructure
from app.domain.exceptions.domain_exceptions import DomainException
from app.infrastructure.persistence.repositories.assignment_repository_sql import (
    AssignmentRepositorySql,
)
from app.infrastructure.persistence.transaction import PsqlTransactionManager

router = APIRouter(prefix="/assignments", tags=["assignments"])


# ---------------------------------------------------------------------------
# Request / response schemas
# ---------------------------------------------------------------------------

class CreateAssignmentRequest(BaseModel):
    """HTTP body for creating a routine assignment."""

    model_config = ConfigDict(extra="forbid")

    id_routine: int = Field(ge=1)
    id_client: int = Field(ge=1)
    assignment_date: Optional[date] = None
    end_date: Optional[date] = None


class AssignmentResponse(BaseModel):
    """Public representation of a persisted routine assignment."""

    model_config = ConfigDict(extra="forbid")

    id_assignment: int
    id_routine: int
    id_client: int
    assignment_date: date
    end_date: Optional[date] = None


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


class ActiveRoutineResponse(BaseModel):
    """Client's active routine with parameters, composition and JSONB."""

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


# ---------------------------------------------------------------------------
# Mapping helpers
# ---------------------------------------------------------------------------

def _map_assignment_to_response(dto: AssignmentOutputDTO) -> AssignmentResponse:
    return AssignmentResponse(
        id_assignment=dto.id_assignment,
        id_routine=dto.id_routine,
        id_client=dto.id_client,
        assignment_date=dto.assignment_date,
        end_date=dto.end_date,
    )


def _map_active_routine_to_response(
    dto: ClientActiveRoutineOutputDTO,
) -> ActiveRoutineResponse:
    parameters = dto.parameters
    composition: list[CompositionEntry] = []
    for entry in dto.composition:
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

    return ActiveRoutineResponse(
        id_routine=dto.id_routine,
        name=dto.name,
        id_workout_program=dto.id_workout_program,
        id_trainer_creator=dto.id_trainer_creator,
        creation_date=dto.creation_date,
        status=dto.status,
        parameters=ParametersResponse(
            total_exercises=parameters.total_exercises,
            intensity_level=parameters.intensity_level.value,
            cardio_ratio=str(parameters.cardio_ratio),
            strength_ratio=str(parameters.strength_ratio),
            flexibility_ratio=str(parameters.flexibility_ratio),
            covered_muscle_group_ids=parameters.covered_muscle_group_ids,
        ),
        composition=composition,
        structure=dto.structure.to_dict(),
    )


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@router.post(
    "",
    response_model=AssignmentResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Assign a routine to a client (administrators only)",
)
async def create_assignment(
    request: CreateAssignmentRequest,
    actor: ActorDTO = Depends(require_admin),
    use_case: AssignRoutineUseCase = Depends(get_assign_routine_use_case),
) -> AssignmentResponse:
    """Create a routine assignment. Only administrators may create assignments."""
    try:
        result = await use_case.execute(
            AssignRoutineInputDTO(
                actor=actor,
                id_routine=request.id_routine,
                id_client=request.id_client,
                assignment_date=request.assignment_date or date.today(),
                end_date=request.end_date,
            )
        )
    except (ApplicationError, DomainException) as error:
        raise to_http_exception(error) from error

    return _map_assignment_to_response(result)


@router.get(
    "/client/{id_client}",
    response_model=list[AssignmentResponse],
    summary="List a client's active assignments",
)
async def list_client_assignments(
    id_client: int = Path(ge=1),
    actor: ActorDTO = Depends(get_current_actor),
    tm: PsqlTransactionManager = Depends(get_transaction_manager),
) -> list[AssignmentResponse]:
    """List active assignments for a client.

    Clients can only list their own assignments; administrators can list any
    client's assignments.
    """
    if not actor.is_admin() and actor.id_user != id_client:
        raise to_http_exception(
            PermissionDenied("clients can only consult their own assignments")
        )

    try:
        repo = AssignmentRepositorySql(tm)
        assignments = await repo.list_active_for_client(id_client)
        return [
            _map_assignment_to_response(
                AssignmentOutputDTO.from_entity(assignment)
            )
            for assignment in assignments
        ]
    except (ApplicationError, DomainException) as error:
        raise to_http_exception(error) from error


@router.get(
    "/clients/{id_client}/active-routine",
    response_model=ActiveRoutineResponse,
    summary="Retrieve a client's active routine with full composition",
)
async def get_client_active_routine(
    id_client: int = Path(ge=1),
    on_date: Optional[date] = None,
    actor: ActorDTO = Depends(get_current_actor),
    use_case: GetClientActiveRoutineUseCase = Depends(
        get_client_active_routine_use_case
    ),
) -> ActiveRoutineResponse:
    """Return the client's active routine including parameters, composition
    and the nested JSONB structure through an optimized query.

    Clients can only retrieve their own active routine; administrators can
    retrieve any client's active routine.
    """
    try:
        result = await use_case.execute(
            GetClientActiveRoutineInputDTO(
                actor=actor, id_client=id_client, on_date=on_date
            )
        )
    except (ApplicationError, DomainException) as error:
        raise to_http_exception(error) from error

    return _map_active_routine_to_response(result)
