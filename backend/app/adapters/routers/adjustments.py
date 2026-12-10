"""Endpoints for the routine adjustment request and resolution workflow (E8-07).

Endpoints:
    POST /api/v1/adjustments/request
    POST /api/v1/adjustments/{id_request}/resolve
"""

from datetime import date

from fastapi import APIRouter, Depends, Path, status
from pydantic import BaseModel, ConfigDict, Field

from app.adapters.dependencies import (
    get_create_adjustment_request_use_case,
    get_current_actor,
    get_resolve_adjustment_request_use_case,
)
from app.adapters.routers._errors import to_http_exception
from app.application.dto.adjustment_dto import (
    CreateAdjustmentRequestInputDTO,
    CreateAdjustmentRequestOutputDTO,
    ResolveAdjustmentRequestInputDTO,
    ResolveAdjustmentRequestOutputDTO,
)
from app.application.dto.actor import ActorDTO
from app.application.exceptions import ApplicationError
from app.application.use_cases.create_adjustment_request import (
    CreateAdjustmentRequestUseCase,
)
from app.application.use_cases.resolve_adjustment_request import (
    ResolveAdjustmentRequestUseCase,
)
from app.domain.entities.adjustment_request import RequestStatus
from app.domain.exceptions.domain_exceptions import DomainException

router = APIRouter(prefix="/adjustments", tags=["adjustments"])


class AdjustmentRequestRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id_routine: int = Field(gt=0)
    id_trainer: int = Field(gt=0)
    reason: str = Field(min_length=1, max_length=1000)
    request_date: date = Field(default_factory=date.today)


class AdjustmentRequestResponse(BaseModel):
    id_request: int
    id_client: int
    id_routine: int
    id_trainer: int
    reason: str
    request_date: date
    status: RequestStatus


class AdjustmentResolveRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    adjustment_description: str = Field(min_length=1, max_length=2000)
    id_routine_resulting: int | None = Field(default=None, gt=0)
    response_date: date = Field(default_factory=date.today)


class AdjustmentResolveResponse(BaseModel):
    id_request: int
    id_trainer_resolver: int
    adjustment_description: str
    response_date: date
    id_routine_resulting: int | None


@router.post(
    "/request",
    response_model=AdjustmentRequestResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Request an adjustment to an assigned routine",
)
async def create_adjustment_request(
    request: AdjustmentRequestRequest,
    actor: ActorDTO = Depends(get_current_actor),
    use_case: CreateAdjustmentRequestUseCase = Depends(
        get_create_adjustment_request_use_case
    ),
) -> AdjustmentRequestResponse:
    try:
        result = await use_case.execute(
            CreateAdjustmentRequestInputDTO(
                actor=actor,
                id_routine=request.id_routine,
                id_trainer=request.id_trainer,
                reason=request.reason,
                request_date=request.request_date,
            )
        )
    except (ApplicationError, DomainException) as error:
        raise to_http_exception(error) from error

    return AdjustmentRequestResponse(
        id_request=result.id_request,
        id_client=result.id_client,
        id_routine=result.id_routine,
        id_trainer=result.id_trainer,
        reason=result.reason,
        request_date=result.request_date,
        status=result.status,
    )


@router.post(
    "/{id_request}/resolve",
    response_model=AdjustmentResolveResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Resolve an adjustment request with a trainer's result",
)
async def resolve_adjustment_request(
    request: AdjustmentResolveRequest,
    id_request: int = Path(ge=1),
    actor: ActorDTO = Depends(get_current_actor),
    use_case: ResolveAdjustmentRequestUseCase = Depends(
        get_resolve_adjustment_request_use_case
    ),
) -> AdjustmentResolveResponse:
    try:
        result = await use_case.execute(
            ResolveAdjustmentRequestInputDTO(
                actor=actor,
                id_request=int(id_request),
                adjustment_description=request.adjustment_description,
                id_routine_resulting=request.id_routine_resulting,
                response_date=request.response_date,
            )
        )
    except (ApplicationError, DomainException) as error:
        raise to_http_exception(error) from error

    return AdjustmentResolveResponse(
        id_request=result.id_request,
        id_trainer_resolver=result.id_trainer_resolver,
        adjustment_description=result.adjustment_description,
        response_date=result.response_date,
        id_routine_resulting=result.id_routine_resulting,
    )
