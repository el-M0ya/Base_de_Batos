"""FastAPI routes for informational and performance reports."""

from __future__ import annotations

from datetime import date
from decimal import Decimal
from typing import Any, Never

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, ConfigDict

from app.adapters.dependencies import (
    get_current_actor,
    get_informational_reports_use_case,
)
from app.adapters.routers._errors import to_http_exception
from app.application.dto.actor import ActorDTO
from app.application.dto.informational_performance_report_dto import (
    ProgramDistributionQuery,
    RoutinePerformanceQuery,
)
from app.application.dto.informational_report_dto import (
    ExerciseUsageByProgramQuery,
    RoutinesByProgramQuery,
    ValidationsByReviewerQuery,
)
from app.application.exceptions import ApplicationError
from app.application.use_cases.get_informational_reports import (
    GetInformationalReportsUseCase,
)
from app.domain.exceptions.domain_exceptions import DomainException

router = APIRouter(prefix="/reports", tags=["informational reports"])


class GeneratedRoutineReportResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", from_attributes=True)

    id_routine: int
    status: str
    id_trainer_creator: int
    trainer_name: str
    creation_date: date
    total_exercises: int
    intensity_level: str
    cardio_ratio: Decimal
    strength_ratio: Decimal
    flexibility_ratio: Decimal
    covered_muscle_group_ids: tuple[int, ...]
    routine_name: str | None


class ExerciseUsageReportResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", from_attributes=True)

    id_exercise: int
    exercise_name: str
    routine_intensity: str
    id_muscle_group: int
    muscle_group_name: str
    usage_count: int


class ValidatedRoutineReportResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", from_attributes=True)

    id_validation: int
    id_routine: int
    id_reviewer: int
    reviewer_name: str
    validation_date: date
    decision: str
    observations: str | None
    routine_name: str | None


class RoutinePerformanceReportResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", from_attributes=True)

    id_routine: int
    intensity_level: str | None
    id_client: int | None
    client_name: str | None
    exercise_ids: tuple[int, ...]
    exercise_names: tuple[str, ...]
    session_count: int
    completed_session_count: int
    completion_rate: Decimal | None


class ProgramDistributionReportResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", from_attributes=True)

    id_workout_program: int
    program_name: str
    id_muscle_group: int | None
    muscle_group_name: str | None
    intensity_level: str | None
    exercise_count: int
    routine_count: int
    program_routine_count: int
    balance_criteria_met: bool | None
    balance_status: str


class IntensityPerformanceCorrelationResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", from_attributes=True)

    id_workout_program: int
    program_name: str
    correlation: float | None
    observation_count: int
    calculation_status: str


class ExerciseAbandonmentRankingResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", from_attributes=True)

    available: bool
    status: str
    reason: str
    rows: tuple[Any, ...]


class AdjustmentCohortComparisonResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", from_attributes=True)

    id_site: int
    site_name: str
    id_workout_program: int
    program_name: str
    adjustment_client_count: int
    adjustment_cohort_completion_rate: Decimal | None
    site_average_completion_rate: Decimal | None


def _raise_api_error(error: ApplicationError | DomainException) -> Never:
    raise to_http_exception(error) from error


@router.get(
    "/rep-01/routines-by-program",
    response_model=tuple[GeneratedRoutineReportResponse, ...],
    summary="List generated routines for a program",
)
async def routines_by_program(
    id_workout_program: int = Query(ge=1),
    start_date: date | None = None,
    end_date: date | None = None,
    actor: ActorDTO = Depends(get_current_actor),
    use_case: GetInformationalReportsUseCase = Depends(
        get_informational_reports_use_case
    ),
) -> tuple[GeneratedRoutineReportResponse, ...]:
    try:
        rows = await use_case.routines_by_program(
            actor,
            RoutinesByProgramQuery(id_workout_program, start_date, end_date),
        )
        return tuple(GeneratedRoutineReportResponse.model_validate(row) for row in rows)
    except (ApplicationError, DomainException) as error:
        _raise_api_error(error)


@router.get(
    "/rep-02/exercise-usage-by-program",
    response_model=tuple[ExerciseUsageReportResponse, ...],
    summary="List exercise usage for a program",
)
async def exercise_usage_by_program(
    id_workout_program: int = Query(ge=1),
    start_date: date | None = None,
    end_date: date | None = None,
    actor: ActorDTO = Depends(get_current_actor),
    use_case: GetInformationalReportsUseCase = Depends(
        get_informational_reports_use_case
    ),
) -> tuple[ExerciseUsageReportResponse, ...]:
    try:
        rows = await use_case.exercise_usage_by_program(
            actor,
            ExerciseUsageByProgramQuery(id_workout_program, start_date, end_date),
        )
        return tuple(ExerciseUsageReportResponse.model_validate(row) for row in rows)
    except (ApplicationError, DomainException) as error:
        _raise_api_error(error)


@router.get(
    "/rep-03/validations-by-reviewer",
    response_model=tuple[ValidatedRoutineReportResponse, ...],
    summary="List validations by reviewer",
)
async def validations_by_reviewer(
    id_reviewer: int = Query(ge=1),
    start_date: date | None = None,
    end_date: date | None = None,
    actor: ActorDTO = Depends(get_current_actor),
    use_case: GetInformationalReportsUseCase = Depends(
        get_informational_reports_use_case
    ),
) -> tuple[ValidatedRoutineReportResponse, ...]:
    try:
        rows = await use_case.validations_by_reviewer(
            actor,
            ValidationsByReviewerQuery(id_reviewer, start_date, end_date),
        )
        return tuple(ValidatedRoutineReportResponse.model_validate(row) for row in rows)
    except (ApplicationError, DomainException) as error:
        _raise_api_error(error)


@router.get(
    "/rep-04/routine-performance",
    response_model=tuple[RoutinePerformanceReportResponse, ...],
    summary="Get client performance for a routine",
)
async def routine_performance(
    id_routine: int = Query(ge=1),
    actor: ActorDTO = Depends(get_current_actor),
    use_case: GetInformationalReportsUseCase = Depends(
        get_informational_reports_use_case
    ),
) -> tuple[RoutinePerformanceReportResponse, ...]:
    try:
        rows = await use_case.routine_performance(
            actor, RoutinePerformanceQuery(id_routine)
        )
        return tuple(
            RoutinePerformanceReportResponse.model_validate(row) for row in rows
        )
    except (ApplicationError, DomainException) as error:
        _raise_api_error(error)


@router.get(
    "/rep-05/program-distributions",
    response_model=tuple[ProgramDistributionReportResponse, ...],
    summary="Compare program exercise distributions",
)
async def program_distributions(
    actor: ActorDTO = Depends(get_current_actor),
    use_case: GetInformationalReportsUseCase = Depends(
        get_informational_reports_use_case
    ),
) -> tuple[ProgramDistributionReportResponse, ...]:
    try:
        rows = await use_case.program_distributions(actor, ProgramDistributionQuery())
        return tuple(
            ProgramDistributionReportResponse.model_validate(row) for row in rows
        )
    except (ApplicationError, DomainException) as error:
        _raise_api_error(error)


@router.get(
    "/rep-06a/intensity-performance-correlations",
    response_model=tuple[IntensityPerformanceCorrelationResponse, ...],
    summary="Get intensity-performance correlations",
)
async def intensity_performance_correlations(
    actor: ActorDTO = Depends(get_current_actor),
    use_case: GetInformationalReportsUseCase = Depends(
        get_informational_reports_use_case
    ),
) -> tuple[IntensityPerformanceCorrelationResponse, ...]:
    try:
        rows = await use_case.intensity_performance_correlations(actor)
        return tuple(
            IntensityPerformanceCorrelationResponse.model_validate(row)
            for row in rows
        )
    except (ApplicationError, DomainException) as error:
        _raise_api_error(error)


@router.get(
    "/rep-06b/exercise-abandonment-ranking",
    response_model=ExerciseAbandonmentRankingResponse,
    summary="Get the exercise abandonment ranking status",
)
async def exercise_abandonment_ranking(
    actor: ActorDTO = Depends(get_current_actor),
    use_case: GetInformationalReportsUseCase = Depends(
        get_informational_reports_use_case
    ),
) -> ExerciseAbandonmentRankingResponse:
    try:
        report = await use_case.exercise_abandonment_ranking(actor)
        return ExerciseAbandonmentRankingResponse.model_validate(report)
    except (ApplicationError, DomainException) as error:
        _raise_api_error(error)


@router.get(
    "/rep-06c/adjustment-cohort-comparisons",
    response_model=tuple[AdjustmentCohortComparisonResponse, ...],
    summary="Compare adjustment cohorts with site performance",
)
async def adjustment_cohort_comparisons(
    actor: ActorDTO = Depends(get_current_actor),
    use_case: GetInformationalReportsUseCase = Depends(
        get_informational_reports_use_case
    ),
) -> tuple[AdjustmentCohortComparisonResponse, ...]:
    try:
        rows = await use_case.adjustment_cohort_comparisons(actor)
        return tuple(
            AdjustmentCohortComparisonResponse.model_validate(row) for row in rows
        )
    except (ApplicationError, DomainException) as error:
        _raise_api_error(error)
