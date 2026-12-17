"""FastAPI dependency providers.

Wires transaction boundaries, repositories, security adapters, catalog use cases
and site use cases together. Routers depend on these providers instead of
constructing infrastructure objects directly.
"""

from __future__ import annotations

from functools import lru_cache
from typing import AsyncGenerator

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.adapters.routers._errors import to_http_exception
from app.adapters.routers.user_router import build_user_router
from app.application.dto.actor import ActorDTO
from app.application.use_cases.list_authorized_training_programs import (
    ListAuthorizedTrainingProgramsUseCase,
)
from app.application.dto.auth_dto import UserSessionDTO
from app.application.exceptions import InvalidInput, InvalidToken
from app.application.ports.password_hasher import PasswordHasher
from app.application.ports.token_service import TokenService
from app.application.ports.informational_performance_reports import (
    InformationalPerformanceReportsQuery,
)
from app.application.ports.informational_reports import InformationalReportsQuery
from app.application.services.muscle_group_resolver import MuscleGroupResolver
from app.application.services.user_session_service import UserSessionService
from app.application.use_cases.authenticate_user import AuthenticateUserUseCase
from app.application.use_cases.change_password import ChangePasswordUseCase
from app.application.use_cases.create_adjustment_request import (
    CreateAdjustmentRequestUseCase,
)
from app.application.use_cases.create_muscle_group import CreateMuscleGroupUseCase
from app.application.use_cases.create_site import CreateSiteUseCase
from app.application.use_cases.create_training_program import (
    CreateTrainingProgramUseCase,
)
from app.application.use_cases.deactivate_site import DeactivateSiteUseCase
from app.application.use_cases.delete_exercise import DeleteExerciseUseCase
from app.application.use_cases.delete_muscle_group import DeleteMuscleGroupUseCase
from app.application.use_cases.delete_training_program import (
    DeleteTrainingProgramUseCase,
)
from app.application.use_cases.get_muscle_group import GetMuscleGroupUseCase
from app.application.use_cases.get_site import GetSiteUseCase
from app.application.use_cases.get_training_program import (
    GetTrainingProgramUseCase,
)
from app.application.use_cases.list_muscle_groups import ListMuscleGroupsUseCase
from app.application.use_cases.list_my_routines import ListMyRoutinesUseCase
from app.application.use_cases.list_pending_reviews import ListPendingReviewsUseCase
from app.application.use_cases.list_routine_validations import ListRoutineValidationsUseCase
from app.application.use_cases.list_all_routines import ListAllRoutinesUseCase
from app.application.use_cases.list_client_assignments import ListClientAssignmentsUseCase
from app.application.use_cases.list_clients import ListClientsUseCase
from app.application.use_cases.list_routines_for_trainer import (
    ListRoutinesForTrainerUseCase,
)
from app.application.use_cases.review_routine import ReviewRoutineUseCase
from app.application.use_cases.list_sites import ListSitesUseCase
from app.application.use_cases.list_training_programs import (
    ListTrainingProgramsUseCase,
)
from app.application.use_cases.list_training_sessions import (
    ListTrainingSessionsUseCase,
)
from app.application.use_cases.register_training_session import (
    RegisterTrainingSessionUseCase,
)
from app.application.use_cases.resolve_session import ResolveSessionUseCase
from app.application.use_cases.reclassify_exercise import ReclassifyExerciseUseCase
from app.application.use_cases.update_exercise import UpdateExerciseUseCase
from app.application.use_cases.generate_routine import GenerateRoutineUseCase
from app.application.use_cases.assign_routine import AssignRoutineUseCase
from app.application.use_cases.get_client_active_routine import (
    GetClientActiveRoutineUseCase,
)
from app.application.use_cases.get_routine import GetRoutineUseCase
from app.application.use_cases.get_informational_reports import (
    GetInformationalReportsUseCase,
)
from app.application.use_cases.replace_routine import ReplaceRoutineUseCase
from app.application.use_cases.resubmit_routine import ResubmitRoutineUseCase
from app.application.use_cases.submit_routine_for_review import (
    SubmitRoutineForReviewUseCase,
)
from app.application.use_cases.resolve_adjustment_request import (
    ResolveAdjustmentRequestUseCase,
)
from app.application.use_cases.resolve_adjustment_composition import (
    ResolveAdjustmentCompositionUseCase,
)
from app.application.use_cases.set_training_program_muscle_groups import (
    SetTrainingProgramMuscleGroupsUseCase,
)
from app.application.use_cases.update_muscle_group import UpdateMuscleGroupUseCase
from app.application.use_cases.update_site import UpdateSiteUseCase
from app.application.use_cases.update_training_program import (
    UpdateTrainingProgramUseCase,
)
from app.application.use_cases.user.create_user import CreateUserUseCase
from app.application.use_cases.user.deactivate_user import DeactivateUserUseCase
from app.application.use_cases.user.list_users import ListUsersUseCase
from app.application.use_cases.user.update_user import UpdateUserUseCase
from app.core.config import get_settings
from app.domain.exceptions.domain_exceptions import DomainException
from app.domain.repositories.authorisation_repository import AuthorisationRepository
from app.domain.repositories.user_repository import UserRepository
from app.domain.strategies.balanced_strategy import BalancedRoutineGenerationStrategy
from app.domain.strategies.strategy_registry import StrategyRegistry
from app.domain.value_objects.user_role import UserRole
from app.infrastructure.persistence.queries.informational_performance_reports_sql import (
    InformationalPerformanceReportsSql,
)
from app.infrastructure.persistence.queries.informational_reports_sql import (
    InformationalReportsSql,
)
from app.infrastructure.persistence.repositories.assignment_repository_sql import (
    AssignmentRepositorySql,
)
from app.infrastructure.persistence.repositories.authorisation_repository_sql import (
    AuthorisationRepositorySql,
)
from app.infrastructure.persistence.repositories.adjustment_repository_sql import (
    AdjustmentRepositorySql,
)
from app.infrastructure.persistence.repositories.catalog_repository_sql import (
    CatalogRepositorySql,
)
from app.infrastructure.persistence.repositories.exercise_repository_sql import (
    ExerciseRepositorySql,
)
from app.infrastructure.persistence.repositories.enrolment_repository_sql import (
    EnrolmentRepositorySql,
)
from app.infrastructure.persistence.repositories.muscle_group_repository_sql import (
    MuscleGroupRepositorySql,
)
from app.infrastructure.persistence.repositories.site_repository_sql import (
    SiteRepositorySql,
)
from app.infrastructure.persistence.repositories.user_repository_sql import (
    UserRepositorySql,
)
from app.infrastructure.persistence.repositories.session_repository_sql import (
    SessionRepositorySql,
)
from app.infrastructure.persistence.repositories.workout_program_repository_sql import (
    WorkoutProgramRepositorySql,
)
from app.infrastructure.persistence.repositories.routine_repository_sql import (
    RoutineRepositorySql,
)
from app.infrastructure.persistence.repositories.routine_consultation_repository_sql import (
    RoutineConsultationRepositorySql,
)
from app.infrastructure.persistence.repositories.client_active_routine_repository_sql import (
    ClientActiveRoutineRepositorySql,
)
from app.infrastructure.persistence.transaction import PsqlTransactionManager
from app.infrastructure.security.jwt_token_service import JwtTokenService
from app.infrastructure.security.password_hasher_bcrypt import BcryptPasswordHasher

_bearer_scheme = HTTPBearer(auto_error=False)


async def get_transaction_manager() -> AsyncGenerator[PsqlTransactionManager, None]:
    """Yield a transaction manager bound to the current request."""
    tm = PsqlTransactionManager()
    async with tm:
        yield tm


def get_informational_reports_query(
    tm: PsqlTransactionManager = Depends(get_transaction_manager),
) -> InformationalReportsQuery:
    """Build the read adapter for REP-01 through REP-03."""
    return InformationalReportsSql(tm)


def get_informational_performance_reports_query(
    tm: PsqlTransactionManager = Depends(get_transaction_manager),
) -> InformationalPerformanceReportsQuery:
    """Build the read adapter for REP-04 through REP-06."""
    return InformationalPerformanceReportsSql(tm)


def get_informational_reports_use_case(
    reports: InformationalReportsQuery = Depends(get_informational_reports_query),
    performance_reports: InformationalPerformanceReportsQuery = Depends(
        get_informational_performance_reports_query
    ),
) -> GetInformationalReportsUseCase:
    """Build the report use case over request-scoped read adapters."""
    return GetInformationalReportsUseCase(reports, performance_reports)


# ---------------------------------------------------------------------------
# Persistence providers
# ---------------------------------------------------------------------------
def get_user_repository(
    tm: PsqlTransactionManager = Depends(get_transaction_manager),
) -> UserRepository:
    return UserRepositorySql(tm)


def get_authorisation_repository(
    tm: PsqlTransactionManager = Depends(get_transaction_manager),
) -> AuthorisationRepository:
    return AuthorisationRepositorySql(tm)


def get_assignment_repository(
    tm: PsqlTransactionManager = Depends(get_transaction_manager),
) -> AsyncGenerator[AssignmentRepositorySql, None]:
    """Yield an assignment repository bound to the request transaction."""
    yield AssignmentRepositorySql(tm)


def get_enrolment_repository(
    tm: PsqlTransactionManager = Depends(get_transaction_manager),
) -> EnrolmentRepositorySql:
    """Build an enrolment repository over the request-scoped connection."""
    connection = tm.connection()
    if connection is None:
        raise RuntimeError(
            "No transaction active. Use the repository inside a "
            "TransactionManager block."
        )
    return EnrolmentRepositorySql(connection)


def get_site_repository(
    tm: PsqlTransactionManager = Depends(get_transaction_manager),
) -> SiteRepositorySql:
    return SiteRepositorySql(tm)


# ---------------------------------------------------------------------------
# Security providers
# ---------------------------------------------------------------------------
@lru_cache(maxsize=1)
def _password_hasher() -> PasswordHasher:
    return BcryptPasswordHasher()


@lru_cache(maxsize=1)
def _token_service() -> TokenService:
    settings = get_settings()
    return JwtTokenService(
        secret_key=settings.jwt_secret_key.get_secret_value(),
        algorithm=settings.jwt_algorithm,
        expire_minutes=settings.jwt_access_token_expire_minutes,
    )


def get_password_hasher() -> PasswordHasher:
    return _password_hasher()


def get_token_service() -> TokenService:
    return _token_service()


def get_user_session_service(
    authorisations: AuthorisationRepository = Depends(get_authorisation_repository),
) -> UserSessionService:
    return UserSessionService(authorisations)


# ---------------------------------------------------------------------------
# Authentication use cases
# ---------------------------------------------------------------------------
def get_authenticate_user_use_case(
    users: UserRepository = Depends(get_user_repository),
    hasher: PasswordHasher = Depends(get_password_hasher),
    tokens: TokenService = Depends(get_token_service),
    sessions: UserSessionService = Depends(get_user_session_service),
) -> AuthenticateUserUseCase:
    return AuthenticateUserUseCase(users, hasher, tokens, sessions)


def get_resolve_session_use_case(
    users: UserRepository = Depends(get_user_repository),
    tokens: TokenService = Depends(get_token_service),
    sessions: UserSessionService = Depends(get_user_session_service),
) -> ResolveSessionUseCase:
    return ResolveSessionUseCase(users, tokens, sessions)


def get_change_password_use_case(
    users: UserRepository = Depends(get_user_repository),
    hasher: PasswordHasher = Depends(get_password_hasher),
) -> ChangePasswordUseCase:
    return ChangePasswordUseCase(users, hasher)


def _unauthorized(detail: str) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=detail,
        headers={"WWW-Authenticate": "Bearer"},
    )


def get_bearer_token(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
) -> str:
    """Extract the bearer token or reject the request before opening a transaction."""
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise _unauthorized("Not authenticated.")
    if not credentials.credentials:
        raise _unauthorized("Not authenticated.")
    return credentials.credentials


async def get_current_session(
    token: str = Depends(get_bearer_token),
    use_case: ResolveSessionUseCase = Depends(get_resolve_session_use_case),
) -> UserSessionDTO:
    """Return the active session behind the request's bearer token."""
    try:
        return await use_case.execute(token)
    except InvalidToken as error:
        raise _unauthorized(error.detail) from error


def get_current_actor(
    session: UserSessionDTO = Depends(get_current_session),
) -> ActorDTO:
    """Return the actor used by application use cases."""
    return session.to_actor()


def require_admin(
    actor: ActorDTO = Depends(get_current_actor),
) -> ActorDTO:
    """Allow only administrators through the protected endpoint."""
    if not actor.is_admin():
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This operation requires the administrator role.",
        )
    return actor


# ---------------------------------------------------------------------------
# Site use cases
# ---------------------------------------------------------------------------
def get_create_site_use_case(
    repo: SiteRepositorySql = Depends(get_site_repository),
) -> CreateSiteUseCase:
    return CreateSiteUseCase(repo)


def get_get_site_use_case(
    repo: SiteRepositorySql = Depends(get_site_repository),
) -> GetSiteUseCase:
    return GetSiteUseCase(repo)


def get_update_site_use_case(
    repo: SiteRepositorySql = Depends(get_site_repository),
) -> UpdateSiteUseCase:
    return UpdateSiteUseCase(repo)


def get_deactivate_site_use_case(
    repo: SiteRepositorySql = Depends(get_site_repository),
) -> DeactivateSiteUseCase:
    return DeactivateSiteUseCase(repo)


def get_list_sites_use_case(
    repo: SiteRepositorySql = Depends(get_site_repository),
) -> ListSitesUseCase:
    return ListSitesUseCase(repo)


# ---------------------------------------------------------------------------
# User account management (administrator)
# ---------------------------------------------------------------------------
def get_create_user_use_case(
    repo: UserRepository = Depends(get_user_repository),
) -> CreateUserUseCase:
    return CreateUserUseCase(repo)


def get_update_user_use_case(
    repo: UserRepository = Depends(get_user_repository),
) -> UpdateUserUseCase:
    return UpdateUserUseCase(repo)


def get_deactivate_user_use_case(
    repo: UserRepository = Depends(get_user_repository),
) -> DeactivateUserUseCase:
    return DeactivateUserUseCase(repo)


def get_list_users_use_case(
    repo: UserRepository = Depends(get_user_repository),
) -> ListUsersUseCase:
    return ListUsersUseCase(repo)


def get_user_router() -> APIRouter:
    """Build and return the administrator-managed users router."""
    return build_user_router(
        get_actor=get_current_actor,
        get_repository=get_user_repository,
        hash_password=get_password_hasher().hash,
    )


# ---------------------------------------------------------------------------
# Muscle-group catalog
# ---------------------------------------------------------------------------
async def get_muscle_group_repository(
    tm: PsqlTransactionManager = Depends(get_transaction_manager),
) -> AsyncGenerator[MuscleGroupRepositorySql, None]:
    """Yield a ``MuscleGroupRepositorySql`` using the given transaction manager."""
    yield MuscleGroupRepositorySql(tm)


async def get_create_muscle_group_use_case(
    repo: MuscleGroupRepositorySql = Depends(get_muscle_group_repository),
) -> AsyncGenerator[CreateMuscleGroupUseCase, None]:
    """Yield a ``CreateMuscleGroupUseCase``."""
    yield CreateMuscleGroupUseCase(repo)


async def get_update_muscle_group_use_case(
    repo: MuscleGroupRepositorySql = Depends(get_muscle_group_repository),
) -> AsyncGenerator[UpdateMuscleGroupUseCase, None]:
    """Yield an ``UpdateMuscleGroupUseCase``."""
    yield UpdateMuscleGroupUseCase(repo)


async def get_delete_muscle_group_use_case(
    repo: MuscleGroupRepositorySql = Depends(get_muscle_group_repository),
) -> AsyncGenerator[DeleteMuscleGroupUseCase, None]:
    """Yield a ``DeleteMuscleGroupUseCase``."""
    yield DeleteMuscleGroupUseCase(repo)


async def get_get_muscle_group_use_case(
    repo: MuscleGroupRepositorySql = Depends(get_muscle_group_repository),
) -> AsyncGenerator[GetMuscleGroupUseCase, None]:
    """Yield a ``GetMuscleGroupUseCase``."""
    yield GetMuscleGroupUseCase(repo)


async def get_list_muscle_groups_use_case(
    repo: MuscleGroupRepositorySql = Depends(get_muscle_group_repository),
) -> AsyncGenerator[ListMuscleGroupsUseCase, None]:
    """Yield a ``ListMuscleGroupsUseCase``."""
    yield ListMuscleGroupsUseCase(repo)


# ---------------------------------------------------------------------------
# Training programs and muscle-group coverage
# ---------------------------------------------------------------------------
async def get_workout_program_repository(
    tm: PsqlTransactionManager = Depends(get_transaction_manager),
) -> AsyncGenerator[WorkoutProgramRepositorySql, None]:
    """Yield a ``WorkoutProgramRepositorySql`` using the transaction manager."""
    yield WorkoutProgramRepositorySql(tm)


async def get_muscle_group_resolver(
    repo: MuscleGroupRepositorySql = Depends(get_muscle_group_repository),
) -> AsyncGenerator[MuscleGroupResolver, None]:
    """Yield a ``MuscleGroupResolver``."""
    yield MuscleGroupResolver(repo)


async def get_create_training_program_use_case(
    repo: WorkoutProgramRepositorySql = Depends(get_workout_program_repository),
    resolver: MuscleGroupResolver = Depends(get_muscle_group_resolver),
) -> AsyncGenerator[CreateTrainingProgramUseCase, None]:
    """Yield a ``CreateTrainingProgramUseCase``."""
    yield CreateTrainingProgramUseCase(repo, resolver)


async def get_update_training_program_use_case(
    repo: WorkoutProgramRepositorySql = Depends(get_workout_program_repository),
    resolver: MuscleGroupResolver = Depends(get_muscle_group_resolver),
) -> AsyncGenerator[UpdateTrainingProgramUseCase, None]:
    """Yield an ``UpdateTrainingProgramUseCase``."""
    yield UpdateTrainingProgramUseCase(repo, resolver)


async def get_delete_training_program_use_case(
    repo: WorkoutProgramRepositorySql = Depends(get_workout_program_repository),
) -> AsyncGenerator[DeleteTrainingProgramUseCase, None]:
    """Yield a ``DeleteTrainingProgramUseCase``."""
    yield DeleteTrainingProgramUseCase(repo)


async def get_get_training_program_use_case(
    repo: WorkoutProgramRepositorySql = Depends(get_workout_program_repository),
) -> AsyncGenerator[GetTrainingProgramUseCase, None]:
    """Yield a ``GetTrainingProgramUseCase``."""
    yield GetTrainingProgramUseCase(repo)


async def get_list_training_programs_use_case(
    repo: WorkoutProgramRepositorySql = Depends(get_workout_program_repository),
) -> AsyncGenerator[ListTrainingProgramsUseCase, None]:
    """Yield a ``ListTrainingProgramsUseCase``."""
    yield ListTrainingProgramsUseCase(repo)


async def get_list_authorized_training_programs_use_case(
    repo: WorkoutProgramRepositorySql = Depends(get_workout_program_repository),
) -> AsyncGenerator[ListAuthorizedTrainingProgramsUseCase, None]:
    """Yield a ``ListAuthorizedTrainingProgramsUseCase``."""
    yield ListAuthorizedTrainingProgramsUseCase(repo)


async def get_routine_consultation_repository(
    tm: PsqlTransactionManager = Depends(get_transaction_manager),
) -> AsyncGenerator[RoutineConsultationRepositorySql, None]:
    """Yield a ``RoutineConsultationRepositorySql`` using the request transaction."""
    yield RoutineConsultationRepositorySql(tm)


async def get_list_routines_for_trainer_use_case(
    repo: RoutineConsultationRepositorySql = Depends(
        get_routine_consultation_repository
    ),
) -> AsyncGenerator[ListRoutinesForTrainerUseCase, None]:
    """Yield a ``ListRoutinesForTrainerUseCase``."""
    yield ListRoutinesForTrainerUseCase(repo)


async def get_set_training_program_muscle_groups_use_case(
    repo: WorkoutProgramRepositorySql = Depends(get_workout_program_repository),
    resolver: MuscleGroupResolver = Depends(get_muscle_group_resolver),
) -> AsyncGenerator[SetTrainingProgramMuscleGroupsUseCase, None]:
    """Yield a ``SetTrainingProgramMuscleGroupsUseCase``."""
    yield SetTrainingProgramMuscleGroupsUseCase(repo, resolver)


# ---------------------------------------------------------------------------
# Exercise bank and reclassification
# ---------------------------------------------------------------------------
async def get_exercise_repository(
    tm: PsqlTransactionManager = Depends(get_transaction_manager),
) -> AsyncGenerator[ExerciseRepositorySql, None]:
    """Yield an ``ExerciseRepositorySql`` using the given transaction manager."""
    yield ExerciseRepositorySql(tm)


async def get_routine_repository(
    tm: PsqlTransactionManager = Depends(get_transaction_manager),
) -> AsyncGenerator[RoutineRepositorySql, None]:
    """Yield a routine repository bound to the request transaction."""
    yield RoutineRepositorySql(tm)


def get_list_all_routines_use_case(
    routines: RoutineRepositorySql = Depends(get_routine_repository),
) -> ListAllRoutinesUseCase:
    """Build the administrator routine-list use case."""
    return ListAllRoutinesUseCase(routines)


def get_list_client_assignments_use_case(
    assignments: AssignmentRepositorySql = Depends(get_assignment_repository),
    routines: RoutineRepositorySql = Depends(get_routine_repository),
    authorisations: AuthorisationRepository = Depends(get_authorisation_repository),
) -> ListClientAssignmentsUseCase:
    return ListClientAssignmentsUseCase(assignments, routines, authorisations)


def get_list_clients_use_case(
    tm: PsqlTransactionManager = Depends(get_transaction_manager),
) -> ListClientsUseCase:
    connection = tm.connection()
    if connection is None:
        raise RuntimeError("No transaction active. Use the repository inside a TransactionManager block.")
    return ListClientsUseCase(UserRepositorySql(tm), EnrolmentRepositorySql(connection))


def get_resubmit_routine_use_case(
    routines: RoutineRepositorySql = Depends(get_routine_repository),
) -> ResubmitRoutineUseCase:
    """Build the routine resubmission use case."""
    return ResubmitRoutineUseCase(routines)


def get_submit_routine_for_review_use_case(
    routines: RoutineRepositorySql = Depends(get_routine_repository),
) -> SubmitRoutineForReviewUseCase:
    """Build the routine-submission-for-review use case."""
    return SubmitRoutineForReviewUseCase(routines)


def get_list_routine_validations_use_case(
    routines: RoutineRepositorySql = Depends(get_routine_repository),
    authorisations: AuthorisationRepository = Depends(get_authorisation_repository),
) -> ListRoutineValidationsUseCase:
    """Build the routine validation-history use case."""
    return ListRoutineValidationsUseCase(routines, authorisations)


def get_assign_routine_use_case(
    routines: RoutineRepositorySql = Depends(get_routine_repository),
    enrolments: EnrolmentRepositorySql = Depends(get_enrolment_repository),
    assignments: AssignmentRepositorySql = Depends(get_assignment_repository),
    authorisations: AuthorisationRepository = Depends(get_authorisation_repository),
) -> AssignRoutineUseCase:
    """Build the routine-assignment flow over request-scoped repositories."""
    return AssignRoutineUseCase(routines, enrolments, assignments, authorisations)


def get_generate_routine_use_case(
    programs: WorkoutProgramRepositorySql = Depends(get_workout_program_repository),
    exercises: ExerciseRepositorySql = Depends(get_exercise_repository),
    routines: RoutineRepositorySql = Depends(get_routine_repository),
) -> GenerateRoutineUseCase:
    """Build the existing Epic 6 generation flow with the balanced strategy."""
    return GenerateRoutineUseCase(
        programs,
        exercises,
        routines,
        StrategyRegistry([BalancedRoutineGenerationStrategy()]),
    )


def get_replace_routine_use_case(
    routines: RoutineRepositorySql = Depends(get_routine_repository),
    authorisations: AuthorisationRepository = Depends(get_authorisation_repository),
    generator: GenerateRoutineUseCase = Depends(get_generate_routine_use_case),
) -> ReplaceRoutineUseCase:
    """Build the replacement flow over the same request transaction."""
    return ReplaceRoutineUseCase(routines, authorisations, generator)


async def get_adjustment_repository(
    tm: PsqlTransactionManager = Depends(get_transaction_manager),
) -> AsyncGenerator[AdjustmentRepositorySql, None]:
    """Yield an ``AdjustmentRepositorySql`` bound to the request transaction."""
    yield AdjustmentRepositorySql(tm)


def get_create_adjustment_request_use_case(
    adjustments: AdjustmentRepositorySql = Depends(get_adjustment_repository),
    assignments: AssignmentRepositorySql = Depends(get_assignment_repository),
    routines: RoutineRepositorySql = Depends(get_routine_repository),
    programs: WorkoutProgramRepositorySql = Depends(get_workout_program_repository),
) -> CreateAdjustmentRequestUseCase:
    """Build the adjustment-request creation flow over the same transaction."""
    return CreateAdjustmentRequestUseCase(adjustments, assignments, routines, programs)


def get_resolve_adjustment_request_use_case(
    adjustments: AdjustmentRepositorySql = Depends(get_adjustment_repository),
) -> ResolveAdjustmentRequestUseCase:
    """Build the adjustment-resolution flow over the same transaction."""
    return ResolveAdjustmentRequestUseCase(adjustments)


def get_resolve_adjustment_composition_use_case(
    adjustments: AdjustmentRepositorySql = Depends(get_adjustment_repository),
    assignments: AssignmentRepositorySql = Depends(get_assignment_repository),
    routines: RoutineRepositorySql = Depends(get_routine_repository),
    enrolments: EnrolmentRepositorySql = Depends(get_enrolment_repository),
    programs: WorkoutProgramRepositorySql = Depends(get_workout_program_repository),
) -> ResolveAdjustmentCompositionUseCase:
    """Build the transactional composition adjustment flow."""
    return ResolveAdjustmentCompositionUseCase(
        adjustments, assignments, routines, enrolments, programs
    )


def get_get_routine_use_case(
    routines: RoutineRepositorySql = Depends(get_routine_repository),
    authorisations: AuthorisationRepository = Depends(get_authorisation_repository),
) -> GetRoutineUseCase:
    """Build the routine-retrieval flow over the same request transaction."""
    return GetRoutineUseCase(routines, authorisations)


def get_review_routine_use_case(
    routines: RoutineRepositorySql = Depends(get_routine_repository),
    authorisations: AuthorisationRepository = Depends(get_authorisation_repository),
) -> ReviewRoutineUseCase:
    """Build the routine-review flow over the same request transaction."""
    return ReviewRoutineUseCase(routines, authorisations)


def get_list_pending_reviews_use_case(
    routines: RoutineRepositorySql = Depends(get_routine_repository),
    authorisations: AuthorisationRepository = Depends(get_authorisation_repository),
) -> ListPendingReviewsUseCase:
    """Build the pending-reviews listing flow over the same request transaction."""
    return ListPendingReviewsUseCase(routines, authorisations)


async def get_list_routine_validations_use_case(
    routines: RoutineRepositorySql = Depends(get_routine_repository),
    authorisations: AuthorisationRepository = Depends(get_authorisation_repository),
) -> AsyncGenerator[ListRoutineValidationsUseCase, None]:
    """Yield a ``ListRoutineValidationsUseCase`` bound to the request transaction."""
    yield ListRoutineValidationsUseCase(routines, authorisations)

def get_list_my_routines_use_case(
    routines: RoutineRepositorySql = Depends(get_routine_repository),
) -> ListMyRoutinesUseCase:
    """Build the creator-owned routine listing flow over the request transaction."""
    return ListMyRoutinesUseCase(routines)


async def get_session_repository(
    tm: PsqlTransactionManager = Depends(get_transaction_manager),
) -> AsyncGenerator[SessionRepositorySql, None]:
    """Yield a session repository bound to the request transaction."""
    yield SessionRepositorySql(tm)


def get_register_training_session_use_case(
    assignments: AssignmentRepositorySql = Depends(get_assignment_repository),
    sessions: SessionRepositorySql = Depends(get_session_repository),
) -> RegisterTrainingSessionUseCase:
    return RegisterTrainingSessionUseCase(assignments, sessions)


def get_list_training_sessions_use_case(
    assignments: AssignmentRepositorySql = Depends(get_assignment_repository),
    sessions: SessionRepositorySql = Depends(get_session_repository),
) -> ListTrainingSessionsUseCase:
    return ListTrainingSessionsUseCase(assignments, sessions)


def get_client_active_routine_repository(
    tm: PsqlTransactionManager = Depends(get_transaction_manager),
) -> ClientActiveRoutineRepositorySql:
    """Yield a ``ClientActiveRoutineRepositorySql`` bound to the request transaction."""
    return ClientActiveRoutineRepositorySql(tm)


def get_client_active_routine_use_case(
    repo: ClientActiveRoutineRepositorySql = Depends(
        get_client_active_routine_repository
    ),
) -> GetClientActiveRoutineUseCase:
    """Build the client active-routine retrieval flow."""
    return GetClientActiveRoutineUseCase(repo)


async def get_catalog_repository(
    tm: PsqlTransactionManager = Depends(get_transaction_manager),
) -> AsyncGenerator[CatalogRepositorySql, None]:
    """Yield a ``CatalogRepositorySql`` using the given transaction manager."""
    yield CatalogRepositorySql(tm)


async def get_reclassify_exercise_use_case(
    exercises: ExerciseRepositorySql = Depends(get_exercise_repository),
    catalogs: CatalogRepositorySql = Depends(get_catalog_repository),
) -> AsyncGenerator[ReclassifyExerciseUseCase, None]:
    """Yield a ``ReclassifyExerciseUseCase`` with both repositories wired."""
    yield ReclassifyExerciseUseCase(exercises, catalogs)


async def get_update_exercise_use_case(
    exercises: ExerciseRepositorySql = Depends(get_exercise_repository),
) -> AsyncGenerator[UpdateExerciseUseCase, None]:
    """Yield an ``UpdateExerciseUseCase`` wired with the exercise repository."""
    yield UpdateExerciseUseCase(exercises)


async def get_delete_exercise_use_case(
    exercises: ExerciseRepositorySql = Depends(get_exercise_repository),
) -> AsyncGenerator[DeleteExerciseUseCase, None]:
    """Yield a ``DeleteExerciseUseCase`` wired with the exercise repository."""
    yield DeleteExerciseUseCase(exercises)
