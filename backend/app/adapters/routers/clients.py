"""FastAPI routes for listing active clients (admin/trainer)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, ConfigDict

from app.adapters.dependencies import get_current_actor, get_list_clients_use_case
from app.adapters.routers._errors import to_http_exception
from app.application.dto.actor import ActorDTO
from app.application.exceptions import ApplicationError
from app.application.use_cases.list_clients import ListClientsUseCase
from app.domain.exceptions.domain_exceptions import DomainException

router = APIRouter(prefix="/clients", tags=["clients"])


class ClientListItemResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id_user: int
    name: str
    email: str


@router.get("", response_model=list[ClientListItemResponse], summary="List active clients")
async def list_clients(
    id_workout_program: int | None = Query(default=None, ge=1),
    actor: ActorDTO = Depends(get_current_actor),
    use_case: ListClientsUseCase = Depends(get_list_clients_use_case),
) -> list[ClientListItemResponse]:
    """Return active client accounts. Admins and trainers only."""
    try:
        items = await use_case.execute(actor=actor, id_workout_program=id_workout_program)
        return [ClientListItemResponse(id_user=i.id_user, name=i.name, email=i.email) for i in items]
    except (ApplicationError, DomainException) as error:
        raise to_http_exception(error) from error
