"""Use case for the read-only informational reports API."""

from __future__ import annotations

from app.application.dto.actor import ActorDTO
from app.application.dto.informational_performance_report_dto import (
    AbandonmentRankingReport,
    AdjustmentCohortComparisonRow,
    IntensityPerformanceCorrelationRow,
    ProgramDistributionQuery,
    ProgramDistributionRow,
    RoutinePerformanceQuery,
    RoutinePerformanceRow,
)
from app.application.dto.informational_report_dto import (
    ExerciseUsageByProgramQuery,
    ExerciseUsageReportRow,
    GeneratedRoutineReportRow,
    RoutinesByProgramQuery,
    ValidatedRoutineReportRow,
    ValidationsByReviewerQuery,
)
from app.application.exceptions import PermissionDenied
from app.application.ports.informational_performance_reports import (
    InformationalPerformanceReportsQuery,
)
from app.application.ports.informational_reports import InformationalReportsQuery
from app.domain.value_objects.user_role import UserRole


class GetInformationalReportsUseCase:
    """Authorize and run read-only report queries."""

    def __init__(
        self,
        reports: InformationalReportsQuery,
        performance_reports: InformationalPerformanceReportsQuery,
    ) -> None:
        self._reports = reports
        self._performance_reports = performance_reports

    async def routines_by_program(
        self, actor: ActorDTO, query: RoutinesByProgramQuery
    ) -> tuple[GeneratedRoutineReportRow, ...]:
        self._require_report_access(actor)
        return await self._reports.routines_by_program(query)

    async def exercise_usage_by_program(
        self, actor: ActorDTO, query: ExerciseUsageByProgramQuery
    ) -> tuple[ExerciseUsageReportRow, ...]:
        self._require_report_access(actor)
        return await self._reports.exercise_usage_by_program(query)

    async def validations_by_reviewer(
        self, actor: ActorDTO, query: ValidationsByReviewerQuery
    ) -> tuple[ValidatedRoutineReportRow, ...]:
        self._require_report_access(actor)
        return await self._reports.validations_by_reviewer(query)

    async def routine_performance(
        self, actor: ActorDTO, query: RoutinePerformanceQuery
    ) -> tuple[RoutinePerformanceRow, ...]:
        self._require_report_access(actor)
        rows = await self._performance_reports.routine_performance(query)
        if actor.is_client():
            return tuple(row for row in rows if row.id_client == actor.id_user)
        return rows

    async def program_distributions(
        self, actor: ActorDTO, query: ProgramDistributionQuery
    ) -> tuple[ProgramDistributionRow, ...]:
        self._require_report_access(actor)
        return await self._performance_reports.program_distributions(query)

    async def intensity_performance_correlations(
        self, actor: ActorDTO
    ) -> tuple[IntensityPerformanceCorrelationRow, ...]:
        self._require_report_access(actor)
        return await self._performance_reports.intensity_performance_correlations()

    async def exercise_abandonment_ranking(
        self, actor: ActorDTO
    ) -> AbandonmentRankingReport:
        self._require_report_access(actor)
        return await self._performance_reports.exercise_abandonment_ranking()

    async def adjustment_cohort_comparisons(
        self, actor: ActorDTO
    ) -> tuple[AdjustmentCohortComparisonRow, ...]:
        self._require_report_access(actor)
        return await self._performance_reports.adjustment_cohort_comparisons()

    @staticmethod
    def _require_report_access(actor: ActorDTO) -> None:
        if actor.role not in (UserRole.ADMIN, UserRole.TRAINER, UserRole.CLIENT):
            raise PermissionDenied("This user role cannot consult reports.")
