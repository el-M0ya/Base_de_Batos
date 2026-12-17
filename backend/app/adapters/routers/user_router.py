"""FastAPI routes for administrator-managed users."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel

from app.adapters.schemas.user_schemas import (
    ClientProfileRequest,
    ClientProfileResponse,
    CreateUserRequest,
    TrainerProfileRequest,
    TrainerProfileResponse,
    UpdateUserRequest,
    UserResponse,
)
from app.adapters.routers._errors import to_http_exception
from app.application.dto.actor import ActorDTO
from app.application.dto.user_dto import (
    ClientProfileInputDTO,
    CreateUserInputDTO,
    TrainerProfileInputDTO,
    UpdateUserInputDTO,
    UserOutputDTO,
)
from app.application.exceptions import (
    ApplicationError,
    BusinessRuleViolation,
    DuplicateResource,
    InvalidInput,
    PermissionDenied,
    ResourceNotFound,
)
from app.application.use_cases.user.activate_user import ActivateUserUseCase
from app.application.use_cases.user.create_user import CreateUserUseCase
from app.application.use_cases.user.deactivate_user import DeactivateUserUseCase
from app.application.use_cases.user.list_users import ListUsersUseCase
from app.application.use_cases.user.update_user import UpdateUserUseCase
from app.domain.entities.user import User
from app.domain.repositories.user_repository import UserRepository
from app.domain.value_objects.user_role import UserRole

ActorDependency = Callable[..., Awaitable[ActorDTO]]
RepositoryDependency = Callable[..., Awaitable[UserRepository]]
PasswordHasher = Callable[[str], str]


class UserNameResponse(BaseModel):
    id_user: int
    name: str
    role: str


def _filter_visible_users(
    actor: ActorDTO,
    by_id: dict[int, User],
    requested_order: list[int],
) -> list[User]:
    """Return users from `by_id` that the `actor` is allowed to see, in `requested_order`."""
    visible: list[User] = []
    for user_id in requested_order:
        user = by_id.get(user_id)
        if user is None or user.id_user is None:
            # Unknown IDs are silently dropped (per spec)
            continue

        # Visibility rules:
        # - ADMIN: sees everyone
        # - TRAINER: sees ADMIN, TRAINER, CLIENT (everyone)
        # - CLIENT: sees ADMIN, TRAINER, and ONLY THEMSELF (not other clients)
        if actor.is_admin() or actor.is_trainer():
            visible.append(user)
        elif actor.is_client():
            if user.role == UserRole.ADMIN or user.role == UserRole.TRAINER:
                visible.append(user)
            elif user.role == UserRole.CLIENT and user.id_user == actor.id_user:
                # Clients can only see their own client account
                visible.append(user)
            # Other clients are filtered out
    return visible


def build_user_router(
    get_actor: ActorDependency,
    get_repository: RepositoryDependency,
    hash_password: PasswordHasher,
) -> APIRouter:
    """Build the user router with authentication and persistence dependencies."""
    router = APIRouter(prefix="/users", tags=["Users"])

    @router.post(
        "",
        response_model=UserResponse,
        status_code=status.HTTP_201_CREATED,
    )
    async def create_user(
        request: CreateUserRequest,
        actor: ActorDTO = Depends(get_actor),
        repository: UserRepository = Depends(get_repository),
    ) -> UserResponse:
        try:
            output = await CreateUserUseCase(repository).execute(
                CreateUserInputDTO(
                    actor=actor,
                    name=request.name,
                    email=request.email,
                    password_hash=hash_password(request.password),
                    role=request.role,
                    trainer=_trainer_input(request.trainer),
                    client=_client_input(request.client),
                )
            )
            return _response_from_output(output)
        except ApplicationError as error:
            raise to_http_exception(error) from error

    @router.get("", response_model=tuple[UserResponse, ...])
    async def list_users(
        actor: ActorDTO = Depends(get_actor),
        repository: UserRepository = Depends(get_repository),
    ) -> tuple[UserResponse, ...]:
        try:
            outputs = await ListUsersUseCase(repository).execute(actor)
            return tuple(_response_from_output(output) for output in outputs)
        except ApplicationError as error:
            raise to_http_exception(error) from error

    @router.get("/names", response_model=tuple[UserNameResponse, ...])
    async def list_user_names(
        actor: ActorDTO = Depends(get_actor),
        repository: UserRepository = Depends(get_repository),
        ids: str = Query(..., min_length=1, max_length=1000),
    ) -> tuple[UserNameResponse, ...]:
        """Resolve a bounded set of visible account IDs to display names."""
        try:
            requested = list(
                dict.fromkeys(int(value.strip()) for value in ids.split(","))
            )
            if (
                not requested
                or len(requested) > 100
                or any(value <= 0 for value in requested)
            ):
                raise ValueError
        except ValueError as error:
            raise _http_error(
                InvalidInput(
                    "ids must be a comma-separated list of up to 100 positive integers."
                )
            ) from error

        users = await repository.list_users()
        by_id = {user.id_user: user for user in users if user.id_user in requested}

        # Apply visibility rules based on the caller's role
        visible_users = _filter_visible_users(actor, by_id, requested)

        return tuple(
            UserNameResponse(
                id_user=user.id_user,
                name=user.name,
                role=user.role.value,
            )
            for user in visible_users
        )

    @router.get("/{id_user}", response_model=UserResponse)
    async def get_user(
        id_user: int,
        actor: ActorDTO = Depends(get_actor),
        repository: UserRepository = Depends(get_repository),
    ) -> UserResponse:
        try:
            if not actor.is_admin():
                raise PermissionDenied("only administrators can manage user accounts.")
            user = await repository.get_by_id(id_user)
            if user is None:
                raise ResourceNotFound("user", id_user)
            profile = await repository.get_profile(id_user)
            return _response_from_output(UserOutputDTO.from_entity(user, profile))
        except ApplicationError as error:
            raise to_http_exception(error) from error

    @router.patch("/{id_user}", response_model=UserResponse)
    async def update_user(
        id_user: int,
        request: UpdateUserRequest,
        actor: ActorDTO = Depends(get_actor),
        repository: UserRepository = Depends(get_repository),
    ) -> UserResponse:
        try:
            output = await UpdateUserUseCase(repository).execute(
                UpdateUserInputDTO(
                    actor=actor,
                    id_user=id_user,
                    name=request.name,
                    email=request.email,
                    password_hash=(
                        hash_password(request.password)
                        if request.password is not None
                        else None
                    ),
                    role=request.role,
                    active=request.active,
                    trainer=_trainer_input(request.trainer),
                    client=_client_input(request.client),
                )
            )
            return _response_from_output(output)
        except ApplicationError as error:
            raise to_http_exception(error) from error

    @router.delete("/{id_user}", response_model=UserResponse)
    async def deactivate_user(
        id_user: int,
        actor: ActorDTO = Depends(get_actor),
        repository: UserRepository = Depends(get_repository),
    ) -> UserResponse:
        try:
            output = await DeactivateUserUseCase(repository).execute(
                UpdateUserInputDTO(actor=actor, id_user=id_user)
            )
            return _response_from_output(output)
        except ApplicationError as error:
            raise to_http_exception(error) from error

    @router.patch("/{id_user}/activate", response_model=UserResponse)
    async def activate_user(
        id_user: int,
        actor: ActorDTO = Depends(get_actor),
        repository: UserRepository = Depends(get_repository),
    ) -> UserResponse:
        try:
            output = await ActivateUserUseCase(repository).execute(
                UpdateUserInputDTO(actor=actor, id_user=id_user)
            )
            return _response_from_output(output)
        except ApplicationError as error:
            raise to_http_exception(error) from error

    return router


def _trainer_input(
    request: TrainerProfileRequest | None,
) -> TrainerProfileInputDTO | None:
    return (
        TrainerProfileInputDTO(specialty=request.specialty)
        if request is not None
        else None
    )


def _client_input(
    request: ClientProfileRequest | None,
) -> ClientProfileInputDTO | None:
    return (
        ClientProfileInputDTO(age=request.age, id_site=request.id_site)
        if request is not None
        else None
    )


def _response_from_output(output: UserOutputDTO) -> UserResponse:
    return UserResponse(
        id_user=output.id_user,
        name=output.name,
        email=output.email,
        role=output.role,
        active=output.active,
        created_at=output.created_at,
        trainer=(
            TrainerProfileResponse.model_validate(output.trainer)
            if output.trainer is not None
            else None
        ),
        client=(
            ClientProfileResponse.model_validate(output.client)
            if output.client is not None
            else None
        ),
    )


def _http_error(error: ApplicationError) -> HTTPException:
    """Convert an application error to an HTTP exception."""
    return to_http_exception(error)