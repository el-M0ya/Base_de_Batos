"""Administrative API for trainer-program authorizations."""

from datetime import date

from fastapi import APIRouter, Depends, Path, Query, status
from pydantic import BaseModel, ConfigDict, Field

from app.adapters.dependencies import get_transaction_manager, require_admin
from app.adapters.routers._errors import to_http_exception
from app.application.exceptions import (
    DuplicateResource,
    InvalidInput,
    ResourceNotFound,
)
from app.domain.entities.authorisation import Authorisation
from app.domain.exceptions.domain_exceptions import DomainException
from app.infrastructure.persistence.repositories.authorisation_repository_sql import AuthorisationRepositorySql

router = APIRouter(
    prefix="/authorisations",
    tags=["authorisations"],
    dependencies=[Depends(require_admin)],
)


class AuthorisationInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id_trainer: int
    id_workout_program: int
    can_generate: bool = False
    can_validate: bool = False
    start_date: date = Field(default_factory=date.today)
    end_date: date | None = None


class AuthorisationOutput(AuthorisationInput):
    id_trainer: int
    id_workout_program: int


async def _repo(tm=Depends(get_transaction_manager)):
    return AuthorisationRepositorySql(tm)


def _entity(id_trainer: int, id_workout_program: int, data: AuthorisationInput) -> Authorisation:
    return Authorisation(id_trainer, id_workout_program, data.can_generate,
                         data.can_validate, data.start_date, data.end_date)


@router.post("", response_model=AuthorisationOutput, status_code=status.HTTP_201_CREATED)
async def create_authorisation(data: AuthorisationInput, repo=Depends(_repo)):
    try:
        saved = await repo.create(_entity(data.id_trainer, data.id_workout_program, data))
    except (DuplicateResource, InvalidInput, DomainException) as error:
        raise to_http_exception(error) from error
    return AuthorisationOutput.model_validate(saved.__dict__)


@router.get("", response_model=list[AuthorisationOutput])
async def list_authorisations(id_trainer: int | None = Query(default=None, ge=1),
                              id_workout_program: int | None = Query(default=None, ge=1),
                              repo=Depends(_repo)):
    return [AuthorisationOutput.model_validate(item.__dict__)
            for item in await repo.list(id_trainer, id_workout_program)]


@router.get("/{id_trainer}/{id_workout_program}", response_model=AuthorisationOutput)
async def get_authorisation(id_trainer: int = Path(ge=1), id_workout_program: int = Path(ge=1), repo=Depends(_repo)):
    item = await repo.get(id_trainer, id_workout_program)
    if item is None:
        raise to_http_exception(
            ResourceNotFound("authorization", f"{id_trainer}/{id_workout_program}")
        ) from None
    return AuthorisationOutput.model_validate(item.__dict__)


@router.get("/{id_trainer}/{id_workout_program}/allows/{operation}")
async def check_authorisation(id_trainer: int = Path(ge=1),
                              id_workout_program: int = Path(ge=1),
                              operation: str = Path(pattern="^(generate|validate)$"),
                              on_date: date | None = Query(default=None), repo=Depends(_repo)):
    """Check the requested capability for this program on a given date (today by default)."""
    allowed = await repo.allows(id_trainer, id_workout_program, operation, on_date or date.today())
    return {"allowed": allowed}


@router.put("/{id_trainer}/{id_workout_program}", response_model=AuthorisationOutput)
async def update_authorisation(data: AuthorisationInput, id_trainer: int = Path(ge=1),
                               id_workout_program: int = Path(ge=1), repo=Depends(_repo)):
    try:
        item = _entity(id_trainer, id_workout_program, data)
        saved = await repo.update(item)
    except (InvalidInput, DomainException) as error:
        raise to_http_exception(error) from error
    if saved is None:
        raise to_http_exception(
            ResourceNotFound("authorization", f"{id_trainer}/{id_workout_program}")
        ) from None
    return AuthorisationOutput.model_validate(saved.__dict__)


@router.delete("/{id_trainer}/{id_workout_program}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_authorisation(id_trainer: int = Path(ge=1), id_workout_program: int = Path(ge=1), repo=Depends(_repo)):
    if not await repo.delete(id_trainer, id_workout_program):
        raise to_http_exception(
            ResourceNotFound("authorization", f"{id_trainer}/{id_workout_program}")
        ) from None
