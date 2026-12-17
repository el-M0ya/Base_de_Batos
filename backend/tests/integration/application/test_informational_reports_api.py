"""HTTP integration tests for the informational reports API."""

from __future__ import annotations

import unittest
from datetime import date
from decimal import Decimal
from types import SimpleNamespace

from fastapi.testclient import TestClient

from app.adapters.dependencies import (
    get_current_actor,
    get_informational_reports_use_case,
)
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
from app.application.ports.informational_performance_reports import (
    InformationalPerformanceReportsQuery,
)
from app.application.ports.informational_reports import InformationalReportsQuery
from app.application.use_cases.get_informational_reports import (
    GetInformationalReportsUseCase,
)
from app.domain.value_objects.user_role import UserRole
from app.main import app


class _FakeInformationalReports(InformationalReportsQuery):
    def __init__(self) -> None:
        self.routines_query: RoutinesByProgramQuery | None = None
        self.exercise_usage_query: ExerciseUsageByProgramQuery | None = None
        self.validations_query: ValidationsByReviewerQuery | None = None
        self.empty_results = False

    async def routines_by_program(self, query: RoutinesByProgramQuery):
        self.routines_query = query
        if self.empty_results:
            return ()
        return (
            GeneratedRoutineReportRow(
                id_routine=11,
                status="APPROVED",
                id_trainer_creator=21,
                trainer_name="Trainer",
                creation_date=date(2026, 1, 10),
                total_exercises=4,
                intensity_level="medio",
                cardio_ratio=Decimal("10"),
                strength_ratio=Decimal("70"),
                flexibility_ratio=Decimal("20"),
                covered_muscle_group_ids=(3, 4),
            ),
        )

    async def exercise_usage_by_program(self, query: ExerciseUsageByProgramQuery):
        self.exercise_usage_query = query
        if self.empty_results:
            return ()
        return (
            ExerciseUsageReportRow(
                id_exercise=31,
                exercise_name="Squat",
                routine_intensity="alto",
                id_muscle_group=3,
                muscle_group_name="Legs",
                usage_count=2,
            ),
        )

    async def validations_by_reviewer(self, query: ValidationsByReviewerQuery):
        self.validations_query = query
        if self.empty_results:
            return ()
        return (
            ValidatedRoutineReportRow(
                id_validation=41,
                id_routine=11,
                id_reviewer=21,
                reviewer_name="Reviewer",
                validation_date=date(2026, 1, 12),
                decision="APPROVED",
                observations=None,
            ),
        )


class _FakePerformanceReports(InformationalPerformanceReportsQuery):
    def __init__(self) -> None:
        self.performance_query: RoutinePerformanceQuery | None = None
        self.distribution_query: ProgramDistributionQuery | None = None
        self.empty_results = False

    async def routine_performance(self, query: RoutinePerformanceQuery):
        self.performance_query = query
        if self.empty_results:
            return ()
        return (
            RoutinePerformanceRow(
                id_routine=query.id_routine,
                intensity_level="medio",
                id_client=51,
                client_name="Client One",
                exercise_ids=(31,),
                exercise_names=("Squat",),
                session_count=2,
                completed_session_count=1,
                completion_rate=Decimal("0.5"),
            ),
            RoutinePerformanceRow(
                id_routine=query.id_routine,
                intensity_level="medio",
                id_client=52,
                client_name="Client Two",
                exercise_ids=(31,),
                exercise_names=("Squat",),
                session_count=2,
                completed_session_count=2,
                completion_rate=Decimal("1"),
            ),
        )

    async def program_distributions(self, query: ProgramDistributionQuery):
        self.distribution_query = query
        if self.empty_results:
            return ()
        return (
            ProgramDistributionRow(
                id_workout_program=61,
                program_name="Strength",
                id_muscle_group=3,
                muscle_group_name="Legs",
                intensity_level="alto",
                exercise_count=4,
                routine_count=2,
                balance_criteria_met=None,
                balance_status="CRITERIA_UNSPECIFIED",
            ),
        )

    async def intensity_performance_correlations(self):
        if self.empty_results:
            return ()
        return (
            IntensityPerformanceCorrelationRow(
                id_workout_program=61,
                program_name="Strength",
                correlation=0.8,
                observation_count=5,
                calculation_status="CALCULATED",
            ),
        )

    async def exercise_abandonment_ranking(self):
        return AbandonmentRankingReport(
            available=False,
            status="DEFINITION_PENDING",
            reason="The exercise-level rate has not been defined.",
        )

    async def adjustment_cohort_comparisons(self):
        if self.empty_results:
            return ()
        return (
            AdjustmentCohortComparisonRow(
                id_site=71,
                site_name="Central",
                id_workout_program=61,
                program_name="Strength",
                adjustment_client_count=2,
                adjustment_cohort_completion_rate=Decimal("0.5"),
                site_average_completion_rate=Decimal("0.7"),
            ),
        )


class _FakeRoutines:
    """Only routine 11 exists, in program 61."""

    async def get_complete(self, id_routine: int):
        if id_routine != 11:
            return None
        return SimpleNamespace(id_routine=11, id_workout_program=61), None


class _FakeAuthorisations:
    """Trainer 21 holds an active grant on program 61 only."""

    async def allows(self, id_trainer, id_workout_program, operation, on_date) -> bool:
        return id_trainer == 21 and id_workout_program == 61


class InformationalReportsApiIntegrationTests(unittest.TestCase):
    def setUp(self) -> None:
        self.reports = _FakeInformationalReports()
        self.performance_reports = _FakePerformanceReports()
        self.use_case = GetInformationalReportsUseCase(
            self.reports,
            self.performance_reports,
            _FakeRoutines(),
            _FakeAuthorisations(),
        )
        self.actor = ActorDTO(id_user=21, role=UserRole.TRAINER)
        app.dependency_overrides[get_current_actor] = lambda: self.actor
        app.dependency_overrides[get_informational_reports_use_case] = (
            lambda: self.use_case
        )
        self.client = TestClient(app)

    def tearDown(self) -> None:
        app.dependency_overrides.clear()

    def test_all_report_routes_return_their_expected_data(self) -> None:
        responses = (
            self.client.get(
                "/api/v1/reports/rep-01/routines-by-program",
                params={
                    "id_workout_program": 61,
                    "start_date": "2026-01-01",
                    "end_date": "2026-01-31",
                },
            ),
            self.client.get(
                "/api/v1/reports/rep-02/exercise-usage-by-program",
                params={
                    "id_workout_program": 61,
                    "start_date": "2026-01-01",
                    "end_date": "2026-01-31",
                },
            ),
            self.client.get(
                "/api/v1/reports/rep-03/validations-by-reviewer",
                params={
                    "id_reviewer": 21,
                    "start_date": "2026-01-01",
                    "end_date": "2026-01-31",
                },
            ),
            self.client.get(
                "/api/v1/reports/rep-04/routine-performance",
                params={"id_routine": 11},
            ),
            self.client.get("/api/v1/reports/rep-05/program-distributions"),
            self.client.get(
                "/api/v1/reports/rep-06a/intensity-performance-correlations"
            ),
            self.client.get(
                "/api/v1/reports/rep-06b/exercise-abandonment-ranking"
            ),
            self.client.get(
                "/api/v1/reports/rep-06c/adjustment-cohort-comparisons"
            ),
        )

        self.assertTrue(all(response.status_code == 200 for response in responses))
        self.assertEqual(responses[0].json()[0]["id_routine"], 11)
        self.assertEqual(responses[1].json()[0]["usage_count"], 2)
        self.assertEqual(responses[2].json()[0]["decision"], "APPROVED")
        self.assertEqual(responses[3].json()[0]["id_client"], 51)
        self.assertEqual(responses[4].json()[0]["balance_status"], "CRITERIA_UNSPECIFIED")
        self.assertEqual(responses[5].json()[0]["calculation_status"], "CALCULATED")
        self.assertFalse(responses[6].json()["available"])
        self.assertEqual(responses[7].json()[0]["adjustment_client_count"], 2)
        routines_query = self.reports.routines_query
        exercise_usage_query = self.reports.exercise_usage_query
        validations_query = self.reports.validations_query
        performance_query = self.performance_reports.performance_query
        assert routines_query is not None
        assert exercise_usage_query is not None
        assert validations_query is not None
        assert performance_query is not None
        self.assertEqual(routines_query.start_date, date(2026, 1, 1))
        self.assertEqual(routines_query.end_date, date(2026, 1, 31))
        self.assertEqual(exercise_usage_query.id_workout_program, 61)
        self.assertEqual(exercise_usage_query.start_date, date(2026, 1, 1))
        self.assertEqual(validations_query.id_reviewer, 21)
        self.assertEqual(validations_query.end_date, date(2026, 1, 31))
        self.assertEqual(performance_query.id_routine, 11)

    def test_empty_query_results_are_returned_as_empty_lists(self) -> None:
        self.reports.empty_results = True
        self.performance_reports.empty_results = True

        paths = (
            (
                "/api/v1/reports/rep-01/routines-by-program",
                {"id_workout_program": 61},
            ),
            (
                "/api/v1/reports/rep-02/exercise-usage-by-program",
                {"id_workout_program": 61},
            ),
            (
                "/api/v1/reports/rep-03/validations-by-reviewer",
                {"id_reviewer": 21},
            ),
            (
                "/api/v1/reports/rep-04/routine-performance",
                {"id_routine": 11},
            ),
            ("/api/v1/reports/rep-05/program-distributions", {}),
            ("/api/v1/reports/rep-06a/intensity-performance-correlations", {}),
            ("/api/v1/reports/rep-06c/adjustment-cohort-comparisons", {}),
        )

        for path, params in paths:
            with self.subTest(path=path):
                response = self.client.get(path, params=params)
                self.assertEqual(response.status_code, 200, response.text)
                self.assertEqual(response.json(), [])

    def test_client_only_receives_own_routine_performance(self) -> None:
        self.actor = ActorDTO(id_user=52, role=UserRole.CLIENT)

        response = self.client.get(
            "/api/v1/reports/rep-04/routine-performance",
            params={"id_routine": 11},
        )

        self.assertEqual(response.status_code, 200, response.text)
        rows = response.json()
        self.assertEqual([row["id_client"] for row in rows], [52])
        self.assertEqual([row["client_name"] for row in rows], ["Client Two"])

    def test_administrator_can_consult_reports(self) -> None:
        self.actor = ActorDTO(id_user=1, role=UserRole.ADMIN)

        response = self.client.get(
            "/api/v1/reports/rep-05/program-distributions"
        )

        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json()[0]["id_workout_program"], 61)

    def test_query_validation_uses_uniform_error_response(self) -> None:
        response = self.client.get(
            "/api/v1/reports/rep-01/routines-by-program",
            params={
                "id_workout_program": 61,
                "start_date": "2026-02-01",
                "end_date": "2026-01-01",
            },
        )

        self.assertEqual(response.status_code, 422)
        self.assertEqual(set(response.json()), {"message", "code", "details"})
        self.assertEqual(response.json()["code"], "INVALID_INPUT")

    def test_reports_require_authentication(self) -> None:
        app.dependency_overrides.pop(get_current_actor)
        app.dependency_overrides.pop(get_informational_reports_use_case)

        response = self.client.get(
            "/api/v1/reports/rep-05/program-distributions"
        )

        self.assertEqual(response.status_code, 401)
        self.assertEqual(set(response.json()), {"message", "code", "details"})


if __name__ == "__main__":
    unittest.main()

    def test_client_is_forbidden_from_staff_reports(self) -> None:
        self.actor = ActorDTO(id_user=52, role=UserRole.CLIENT)
        paths = (
            ("/api/v1/reports/rep-01/routines-by-program", {"id_workout_program": 61}),
            ("/api/v1/reports/rep-02/exercise-usage-by-program", {"id_workout_program": 61}),
            ("/api/v1/reports/rep-03/validations-by-reviewer", {"id_reviewer": 21}),
            ("/api/v1/reports/rep-05/program-distributions", {}),
            ("/api/v1/reports/rep-06a/intensity-performance-correlations", {}),
            ("/api/v1/reports/rep-06b/exercise-abandonment-ranking", {}),
            ("/api/v1/reports/rep-06c/adjustment-cohort-comparisons", {}),
        )

        for path, params in paths:
            with self.subTest(path=path):
                response = self.client.get(path, params=params)
                self.assertEqual(response.status_code, 403, response.text)
                self.assertEqual(response.json()["code"], "PERMISSION_DENIED")

    def test_trainer_is_forbidden_from_programs_without_a_grant(self) -> None:
        response = self.client.get(
            "/api/v1/reports/rep-01/routines-by-program",
            params={"id_workout_program": 62},
        )

        self.assertEqual(response.status_code, 403, response.text)

    def test_unknown_routine_answers_404(self) -> None:
        response = self.client.get(
            "/api/v1/reports/rep-04/routine-performance",
            params={"id_routine": 999},
        )

        self.assertEqual(response.status_code, 404, response.text)
        self.assertEqual(response.json()["code"], "RESOURCE_NOT_FOUND")
