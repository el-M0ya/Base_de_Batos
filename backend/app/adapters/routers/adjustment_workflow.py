"""Client and trainer API contract for routine adjustment requests."""

from __future__ import annotations

from datetime import date

from fastapi import APIRouter, Depends, Path, status
from pydantic import BaseModel, ConfigDict, Field

from app.adapters.dependencies import (
    get_create_adjustment_request_use_case,
    get_current_actor,
    get_adjustment_repository,
    get_resolve_adjustment_composition_use_case,
)
from app.adapters.routers._errors import to_http_exception
from app.application.dto.actor import ActorDTO
from app.application.dto.adjustment_dto import CreateAdjustmentRequestInputDTO
from app.application.exceptions import (
    AdjustmentWorkflowError,
    ApplicationError,
)
from app.application.use_cases.create_adjustment_request import CreateAdjustmentRequestUseCase
from app.application.use_cases.resolve_adjustment_composition import (
    ResolveAdjustmentCompositionUseCase,
)
from app.domain.exceptions.domain_exceptions import DomainException
from app.infrastructure.persistence.repositories.adjustment_repository_sql import (
    AdjustmentRepositorySql,
)

router = APIRouter(prefix="/adjustment-requests", tags=["adjustment requests"])


class CompositionEntryRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id_exercise: int = Field(gt=0)
    execution_order: int = Field(gt=0)
    sets: int = Field(gt=0)
    repetitions: int = Field(gt=0)
    rest_seconds: int = Field(ge=0)


class AdjustmentCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id_client: int = Field(gt=0)
    id_routine: int = Field(gt=0)
    id_trainer: int = Field(gt=0)
    reason: str = Field(min_length=1, max_length=1000)


class AdjustmentResolveRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id_trainer_resolver: int = Field(gt=0)
    adjustment_description: str = Field(min_length=1, max_length=2000)
    composition: list[CompositionEntryRequest] = Field(min_length=1)


class AdjustmentResultResponse(BaseModel):
    adjustment_description: str
    response_date: date
    id_trainer_resolver: int
    trainer_resolver_name: str
    id_routine_resulting: int | None
    routine_resulting_name: str


class AdjustmentRequestResponse(BaseModel):
    id_request: int
    id_client: int
    client_name: str
    id_routine: int
    routine_name: str
    id_workout_program: int | None = None
    program_name: str | None = None
    id_trainer: int
    trainer_name: str
    reason: str
    request_date: date
    status: str
    result: AdjustmentResultResponse | None = None


class CompositionEntryResponse(BaseModel):
    id_exercise: int
    exercise_name: str
    execution_order: int
    sets: int
    repetitions: int
    rest_seconds: int


def _request_response(row: dict) -> AdjustmentRequestResponse:
    result = None
    if row["result_description"] is not None:
        result = AdjustmentResultResponse(
            adjustment_description=row["result_description"],
            response_date=row["result_response_date"],
            id_trainer_resolver=row["result_resolver_id"],
            trainer_resolver_name=row["result_resolver_name"] or "",
            id_routine_resulting=row["result_routine_id"],
            routine_resulting_name=row["result_routine_name"] or "",
        )
    return AdjustmentRequestResponse(
        id_request=row["id_request"],
        id_client=row["id_client"],
        client_name=row["client_name"],
        id_routine=row["id_routine"],
        routine_name=row["routine_name"],
        id_workout_program=row.get("id_workout_program"),
        program_name=row.get("program_name"),
        id_trainer=row["id_trainer"],
        trainer_name=row["trainer_name"],
        reason=row["reason"],
        request_date=row["request_date"],
        status=row["status"],
        result=result,
    )


def _require_client(actor: ActorDTO, id_client: int) -> None:
    if not actor.is_client() or actor.id_user != id_client:
        raise AdjustmentWorkflowError(
            "PERMISSION_DENIED", 403, "Clients can only access their own adjustment requests."
        )


def _require_trainer(actor: ActorDTO, id_trainer: int) -> None:
    if not actor.is_trainer() or actor.id_user != id_trainer:
        raise AdjustmentWorkflowError(
            "PERMISSION_DENIED", 403, "Trainers can only access their own adjustment requests."
        )


@router.get("/client/{id_client}", response_model=list[AdjustmentRequestResponse])
async def list_client_requests(
    id_client: int = Path(gt=0),
    actor: ActorDTO = Depends(get_current_actor),
    repository: AdjustmentRepositorySql = Depends(get_adjustment_repository),
) -> list[AdjustmentRequestResponse]:
    try:
        _require_client(actor, id_client)
        rows = await repository.list_workflow_requests(id_client=id_client)
        return [_request_response(row) for row in rows]
    except (ApplicationError, DomainException) as error:
        raise to_http_exception(error) from error


@router.get("/trainer/{id_trainer}", response_model=list[AdjustmentRequestResponse])
async def list_trainer_requests(
    id_trainer: int = Path(gt=0),
    actor: ActorDTO = Depends(get_current_actor),
    repository: AdjustmentRepositorySql = Depends(get_adjustment_repository),
) -> list[AdjustmentRequestResponse]:
    try:
        _require_trainer(actor, id_trainer)
        rows = await repository.list_workflow_requests(id_trainer=id_trainer)
        return [_request_response(row) for row in rows]
    except (ApplicationError, DomainException) as error:
        raise to_http_exception(error) from error


@router.get("/client/{id_client}/options")
async def get_client_options(
    id_client: int = Path(gt=0),
    actor: ActorDTO = Depends(get_current_actor),
    repository: AdjustmentRepositorySql = Depends(get_adjustment_repository),
) -> dict[str, list[dict]]:
    try:
        _require_client(actor, id_client)
        return await repository.get_request_options(id_client)
    except (ApplicationError, DomainException) as error:
        raise to_http_exception(error) from error


@router.get("/{id_request}/original-composition", response_model=list[CompositionEntryResponse])
async def get_original_composition(
    id_request: int = Path(gt=0),
    actor: ActorDTO = Depends(get_current_actor),
    repository: AdjustmentRepositorySql = Depends(get_adjustment_repository),
) -> list[CompositionEntryResponse]:
    try:
        if not actor.is_trainer():
            raise AdjustmentWorkflowError("PERMISSION_DENIED", 403, "A trainer session is required.")
        request = await repository.find_by_id(id_request)
        if request is None:
            raise AdjustmentWorkflowError("REQUEST_NOT_FOUND", 404, "Adjustment request not found.")
        _require_trainer(actor, request.id_trainer)
        rows = await repository.get_original_composition(id_request)
        return [CompositionEntryResponse(**row) for row in rows]
    except (ApplicationError, DomainException) as error:
        raise to_http_exception(error) from error


@router.post(
    "",
    response_model=AdjustmentRequestResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_request(
    request: AdjustmentCreateRequest,
    actor: ActorDTO = Depends(get_current_actor),
    use_case: CreateAdjustmentRequestUseCase = Depends(get_create_adjustment_request_use_case),
    repository: AdjustmentRepositorySql = Depends(get_adjustment_repository),
) -> AdjustmentRequestResponse:
    try:
        _require_client(actor, request.id_client)
        created = await use_case.execute(
            CreateAdjustmentRequestInputDTO(
                actor=actor,
                id_routine=request.id_routine,
                id_trainer=request.id_trainer,
                reason=request.reason,
            )
        )
        record = await repository.get_workflow_request(created.id_request)
        if record is None:
            raise AdjustmentWorkflowError("REQUEST_NOT_FOUND", 404, "Adjustment request not found.")
        return _request_response(record)
    except (ApplicationError, DomainException) as error:
        raise to_http_exception(error) from error


@router.post("/{id_request}/result", response_model=AdjustmentRequestResponse)
async def resolve_request(
    request: AdjustmentResolveRequest,
    id_request: int = Path(gt=0),
    actor: ActorDTO = Depends(get_current_actor),
    use_case: ResolveAdjustmentCompositionUseCase = Depends(
        get_resolve_adjustment_composition_use_case
    ),
    repository: AdjustmentRepositorySql = Depends(get_adjustment_repository),
) -> AdjustmentRequestResponse:
    try:
        await use_case.execute(
            actor=actor,
            id_request=id_request,
            id_trainer_resolver=request.id_trainer_resolver,
            description=request.adjustment_description,
            composition=[entry.model_dump() for entry in request.composition],
        )
        record = await repository.get_workflow_request(id_request)
        if record is None:
            raise AdjustmentWorkflowError("REQUEST_NOT_FOUND", 404, "Adjustment request not found.")
        return _request_response(record)
    except (ApplicationError, DomainException) as error:
        raise to_http_exception(error) from error
