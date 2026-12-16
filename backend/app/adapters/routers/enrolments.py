"""API endpoints for client enrollments in workout programs."""

from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, Path, Query, status
from pydantic import BaseModel, ConfigDict, Field

from app.adapters.dependencies import get_authorisation_repository, get_current_actor
from app.adapters.routers._errors import to_http_exception
from app.application.dto.actor import ActorDTO
from app.application.dto.enrolment_dto import (
    CreateEnrolmentInputDTO,
    EnrolmentOutputDTO,
)
from app.application.exceptions import (
    ApplicationError,
    DuplicateResource,
    InvalidInput,
    ResourceNotFound,
)
from app.application.use_cases.create_enrolment import CreateEnrolmentUseCase
from app.application.use_cases.delete_enrolment import DeleteEnrolmentUseCase
from app.application.use_cases.list_client_enrolments import ListClientEnrolmentsUseCase
from app.application.use_cases.list_enrolments import ListEnrolmentsUseCase
from app.application.use_cases.update_enrolment import UpdateEnrolmentUseCase
from app.domain.exceptions.domain_exceptions import DomainException
from app.domain.repositories.authorisation_repository import AuthorisationRepository
from app.infrastructure.persistence.connection import get_db_connection
from app.infrastructure.persistence.repositories.enrolment_repository_sql import (
    EnrolmentRepositorySql,
)

router = APIRouter(prefix="/enrolments", tags=["enrolments"])


class CreateEnrolmentRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id_client: int = Field(ge=1)
    id_workout_program: int = Field(ge=1)
    enrollment_date: date = Field(default_factory=date.today)


class UpdateEnrolmentRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    enrollment_date: Optional[date] = None


async def _repository(connection=Depends(get_db_connection)) -> EnrolmentRepositorySql:
    return EnrolmentRepositorySql(connection)


@router.post("", response_model=EnrolmentOutputDTO, status_code=status.HTTP_201_CREATED)
async def create_enrolment(
    request: CreateEnrolmentRequest,
    actor: ActorDTO = Depends(get_current_actor),
    repository: EnrolmentRepositorySql = Depends(_repository),
    authorisations: AuthorisationRepository = Depends(get_authorisation_repository),
) -> EnrolmentOutputDTO:
    """Enroll a client in a workout program. Admins or authorized trainers."""
    use_case = CreateEnrolmentUseCase(repository, authorisations)
    try:
        return await use_case.execute(
            CreateEnrolmentInputDTO(
                actor=actor,
                id_client=request.id_client,
                id_workout_program=request.id_workout_program,
                enrollment_date=request.enrollment_date,
            )
        )
    except (ApplicationError, DomainException) as error:
        raise to_http_exception(error) from error


@router.get("", response_model=list[EnrolmentOutputDTO])
async def list_enrolments(
    id_client: Optional[int] = Query(default=None, ge=1),
    id_workout_program: Optional[int] = Query(default=None, ge=1),
    actor: ActorDTO = Depends(get_current_actor),
    repository: EnrolmentRepositorySql = Depends(_repository),
    authorisations: AuthorisationRepository = Depends(get_authorisation_repository),
) -> list[EnrolmentOutputDTO]:
    """List enrollments. Admins see all; trainers see only their authorized programs."""
    use_case = ListEnrolmentsUseCase(repository, authorisations)
    try:
        return await use_case.execute(
            actor=actor,
            id_client=id_client,
            id_workout_program=id_workout_program,
        )
    except (ApplicationError, DomainException) as error:
        raise to_http_exception(error) from error


@router.get("/client/{id_client}", response_model=list[EnrolmentOutputDTO])
async def list_client_enrolments(
    id_client: int = Path(ge=1),
    actor: ActorDTO = Depends(get_current_actor),
    repository: EnrolmentRepositorySql = Depends(_repository),
    authorisations: AuthorisationRepository = Depends(get_authorisation_repository),
) -> list[EnrolmentOutputDTO]:
    """List a client's enrollments. Admins see all; trainers see authorized programs only."""
    use_case = ListClientEnrolmentsUseCase(repository, authorisations)
    try:
        return list(await use_case.execute(actor=actor, id_client=id_client))
    except (ApplicationError, DomainException) as error:
        raise to_http_exception(error) from error


@router.put(
    "/{id_client}/{id_workout_program}",
    response_model=EnrolmentOutputDTO,
)
async def update_enrolment(
    id_client: int = Path(ge=1),
    id_workout_program: int = Path(ge=1),
    request: UpdateEnrolmentRequest = UpdateEnrolmentRequest(),
    actor: ActorDTO = Depends(get_current_actor),
    repository: EnrolmentRepositorySql = Depends(_repository),
    authorisations: AuthorisationRepository = Depends(get_authorisation_repository),
) -> EnrolmentOutputDTO:
    """Update an enrollment's date. Admins or authorized trainers."""
    use_case = UpdateEnrolmentUseCase(repository, authorisations)
    try:
        return await use_case.execute(
            actor=actor,
            id_client=id_client,
            id_workout_program=id_workout_program,
            enrollment_date=request.enrollment_date,
        )
    except (ApplicationError, DomainException) as error:
        raise to_http_exception(error) from error


@router.delete(
    "/{id_client}/{id_workout_program}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_enrolment(
    id_client: int = Path(ge=1),
    id_workout_program: int = Path(ge=1),
    actor: ActorDTO = Depends(get_current_actor),
    repository: EnrolmentRepositorySql = Depends(_repository),
    authorisations: AuthorisationRepository = Depends(get_authorisation_repository),
) -> None:
    """Remove an enrollment. Admins or authorized trainers."""
    use_case = DeleteEnrolmentUseCase(repository, authorisations)
    try:
        await use_case.execute(
            actor=actor,
            id_client=id_client,
            id_workout_program=id_workout_program,
        )
    except (ApplicationError, DomainException) as error:
        raise to_http_exception(error) from error
