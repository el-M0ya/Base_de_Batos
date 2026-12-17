"""Use case for the read-only informational reports API.

Who may read each report (issue #293):

========================  ==============  =================================  ======================
Report                    Administrator   Trainer                            Client
========================  ==============  =================================  ======================
REP-01, REP-02            every program   programs with an active grant      403
REP-03                    any reviewer    any reviewer                       403
REP-04                    any routine     routines of authorized programs    own rows only
REP-05, REP-06a/b/c       yes             yes                                403
========================  ==============  =================================  ======================

"Active grant" means an effective ``can_generate`` or ``can_validate``
authorisation today, read from ``authorises`` rather than from the cached
capabilities, like ``GetRoutineUseCase``.
"""

from __future__ import annotations

from datetime import date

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
from app.application.exceptions import PermissionDenied, ResourceNotFound
from app.application.ports.informational_performance_reports import (
    InformationalPerformanceReportsQuery,
)
from app.application.ports.informational_reports import InformationalReportsQuery
from app.domain.repositories.authorisation_repository import AuthorisationRepository
from app.domain.repositories.routine_repository import RoutineRepository


class GetInformationalReportsUseCase:
    """Authorize and run read-only report queries."""

    def __init__(
        self,
        reports: InformationalReportsQuery,
        performance_reports: InformationalPerformanceReportsQuery,
        routines: RoutineRepository,
        authorisations: AuthorisationRepository,
    ) -> None:
        self._reports = reports
        self._performance_reports = performance_reports
        self._routines = routines
        self._authorisations = authorisations

    async def routines_by_program(
        self, actor: ActorDTO, query: RoutinesByProgramQuery
    ) -> tuple[GeneratedRoutineReportRow, ...]:
        await self._require_program_access(actor, query.id_workout_program)
        return await self._reports.routines_by_program(query)

    async def exercise_usage_by_program(
        self, actor: ActorDTO, query: ExerciseUsageByProgramQuery
    ) -> tuple[ExerciseUsageReportRow, ...]:
        await self._require_program_access(actor, query.id_workout_program)
        return await self._reports.exercise_usage_by_program(query)

    async def validations_by_reviewer(
        self, actor: ActorDTO, query: ValidationsByReviewerQuery
    ) -> tuple[ValidatedRoutineReportRow, ...]:
        self._require_staff(actor)
        return await self._reports.validations_by_reviewer(query)

    async def routine_performance(
        self, actor: ActorDTO, query: RoutinePerformanceQuery
    ) -> tuple[RoutinePerformanceRow, ...]:
        loaded = await self._routines.get_complete(query.id_routine)
        if loaded is None:
            raise ResourceNotFound("routine", query.id_routine)
        if actor.is_trainer():
            routine, _structure = loaded
            await self._require_program_access(actor, routine.id_workout_program)
        # Clients may ask for any routine id but only ever receive their own row.
        rows = await self._performance_reports.routine_performance(query)
        if actor.is_client():
            return tuple(row for row in rows if row.id_client == actor.id_user)
        return rows

    async def program_distributions(
        self, actor: ActorDTO, query: ProgramDistributionQuery
    ) -> tuple[ProgramDistributionRow, ...]:
        self._require_staff(actor)
        return await self._performance_reports.program_distributions(query)

    async def intensity_performance_correlations(
        self, actor: ActorDTO
    ) -> tuple[IntensityPerformanceCorrelationRow, ...]:
        self._require_staff(actor)
        return await self._performance_reports.intensity_performance_correlations()

    async def exercise_abandonment_ranking(
        self, actor: ActorDTO
    ) -> AbandonmentRankingReport:
        self._require_staff(actor)
        return await self._performance_reports.exercise_abandonment_ranking()

    async def adjustment_cohort_comparisons(
        self, actor: ActorDTO
    ) -> tuple[AdjustmentCohortComparisonRow, ...]:
        self._require_staff(actor)
        return await self._performance_reports.adjustment_cohort_comparisons()

    @staticmethod
    def _require_staff(actor: ActorDTO) -> None:
        """Allow administrators and trainers only."""
        if not (actor.is_admin() or actor.is_trainer()):
            raise PermissionDenied(
                f"the role {actor.role.value} cannot consult this report."
            )

    async def _require_program_access(
        self, actor: ActorDTO, id_workout_program: int
    ) -> None:
        """Allow administrators, and trainers with an active grant on the program."""
        self._require_staff(actor)
        if actor.is_admin():
            return
        today = date.today()
        for operation in ("generate", "validate"):
            if await self._authorisations.allows(
                actor.id_user, id_workout_program, operation, today
            ):
                return
        raise PermissionDenied(
            "the trainer has no effective can_generate or can_validate "
            f"authorisation for the workout program {id_workout_program}."
        )
