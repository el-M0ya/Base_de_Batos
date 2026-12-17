"""Who may read each informational report (issue #293)."""

from __future__ import annotations

import pathlib
import sys
import unittest
from datetime import date
from decimal import Decimal

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

from fakes.in_memory_authorisation_repository import InMemoryAuthorisationRepository
from fakes.in_memory_routine_repository import InMemoryRoutineRepository

from app.application.dto.actor import ActorDTO
from app.application.dto.informational_performance_report_dto import (
    AbandonmentRankingReport,
    ProgramDistributionQuery,
    RoutinePerformanceQuery,
    RoutinePerformanceRow,
)
from app.application.dto.informational_report_dto import (
    ExerciseUsageByProgramQuery,
    RoutinesByProgramQuery,
    ValidationsByReviewerQuery,
)
from app.application.exceptions import PermissionDenied, ResourceNotFound
from app.application.use_cases.get_informational_reports import (
    GetInformationalReportsUseCase,
)
from app.domain.entities.authorisation import Authorisation
from app.domain.entities.routine import Routine, RoutineStatus
from app.domain.entities.routine_parameters import IntensityLevel, RoutineParameters
from app.domain.entities.routine_structure import RoutineStructure
from app.domain.value_objects.user_role import UserRole

PROGRAM_ID = 10
OTHER_PROGRAM_ID = 11
ROUTINE_ID = 30
TRAINER_ID = 20
CLIENT_ID = 40

ADMIN = ActorDTO(id_user=1, role=UserRole.ADMIN)
TRAINER = ActorDTO(id_user=TRAINER_ID, role=UserRole.TRAINER)
CLIENT = ActorDTO(id_user=CLIENT_ID, role=UserRole.CLIENT)


class _Reports:
    """Report queries that answer empty results; only the checks matter here."""

    async def routines_by_program(self, query):
        return ()

    async def exercise_usage_by_program(self, query):
        return ()

    async def validations_by_reviewer(self, query):
        return ()


class _PerformanceReports:
    async def routine_performance(self, query):
        return tuple(
            RoutinePerformanceRow(
                id_routine=query.id_routine,
                intensity_level="medio",
                id_client=id_client,
                client_name=None if id_client is None else f"Client {id_client}",
                exercise_ids=(1,),
                exercise_names=("Squat",),
                session_count=0,
                completed_session_count=0,
                completion_rate=Decimal("0"),
            )
            for id_client in (CLIENT_ID, 41)
        )

    async def program_distributions(self, query):
        return ()

    async def intensity_performance_correlations(self):
        return ()

    async def exercise_abandonment_ranking(self):
        return AbandonmentRankingReport(
            available=False, status="DEFINITION_PENDING", reason="pending"
        )

    async def adjustment_cohort_comparisons(self):
        return ()


def _routine(program_id: int = PROGRAM_ID) -> Routine:
    return Routine(
        id_routine=ROUTINE_ID,
        id_workout_program=program_id,
        id_trainer_creator=TRAINER_ID,
        status=RoutineStatus.APPROVED,
        creation_date=date.today(),
        parameters=RoutineParameters(
            id_routine=ROUTINE_ID,
            total_exercises=1,
            intensity_level=IntensityLevel.MEDIUM,
            cardio_ratio=Decimal("0"),
            strength_ratio=Decimal("100"),
        ),
        contains=[
            {
                "id_exercise": 1,
                "execution_order": 1,
                "sets": 3,
                "repetitions": 10,
                "rest_time_seconds": 60,
            }
        ],
    )


class InformationalReportPermissionTests(unittest.IsolatedAsyncioTestCase):
    def _use_case(
        self, routine_program: int = PROGRAM_ID, *, can_validate: bool = False
    ) -> GetInformationalReportsUseCase:
        routines = InMemoryRoutineRepository(
            [(_routine(routine_program), RoutineStructure(id_routine=ROUTINE_ID))]
        )
        authorisations = InMemoryAuthorisationRepository(
            [
                Authorisation(
                    id_trainer=TRAINER_ID,
                    id_workout_program=PROGRAM_ID,
                    can_generate=not can_validate,
                    can_validate=can_validate,
                    start_date=date(2020, 1, 1),
                )
            ]
        )
        return GetInformationalReportsUseCase(
            _Reports(), _PerformanceReports(), routines, authorisations
        )

    async def test_admin_reads_every_report(self) -> None:
        use_case = self._use_case(OTHER_PROGRAM_ID)

        await use_case.routines_by_program(
            ADMIN, RoutinesByProgramQuery(id_workout_program=OTHER_PROGRAM_ID)
        )
        await use_case.exercise_usage_by_program(
            ADMIN, ExerciseUsageByProgramQuery(id_workout_program=OTHER_PROGRAM_ID)
        )
        await use_case.validations_by_reviewer(
            ADMIN, ValidationsByReviewerQuery(id_reviewer=TRAINER_ID)
        )
        rows = await use_case.routine_performance(
            ADMIN, RoutinePerformanceQuery(id_routine=ROUTINE_ID)
        )
        await use_case.program_distributions(ADMIN, ProgramDistributionQuery())
        await use_case.intensity_performance_correlations(ADMIN)
        await use_case.exercise_abandonment_ranking(ADMIN)
        await use_case.adjustment_cohort_comparisons(ADMIN)

        self.assertEqual(len(rows), 2)

    async def test_trainer_reads_program_reports_of_an_authorized_program(self) -> None:
        for can_validate in (False, True):
            with self.subTest(can_validate=can_validate):
                use_case = self._use_case(can_validate=can_validate)

                await use_case.routines_by_program(
                    TRAINER, RoutinesByProgramQuery(id_workout_program=PROGRAM_ID)
                )
                await use_case.exercise_usage_by_program(
                    TRAINER, ExerciseUsageByProgramQuery(id_workout_program=PROGRAM_ID)
                )
                rows = await use_case.routine_performance(
                    TRAINER, RoutinePerformanceQuery(id_routine=ROUTINE_ID)
                )
                self.assertEqual(len(rows), 2)

    async def test_trainer_is_forbidden_from_programs_without_a_grant(self) -> None:
        use_case = self._use_case(OTHER_PROGRAM_ID)

        with self.assertRaises(PermissionDenied):
            await use_case.routines_by_program(
                TRAINER, RoutinesByProgramQuery(id_workout_program=OTHER_PROGRAM_ID)
            )
        with self.assertRaises(PermissionDenied):
            await use_case.exercise_usage_by_program(
                TRAINER, ExerciseUsageByProgramQuery(id_workout_program=OTHER_PROGRAM_ID)
            )
        with self.assertRaises(PermissionDenied):
            await use_case.routine_performance(
                TRAINER, RoutinePerformanceQuery(id_routine=ROUTINE_ID)
            )

    async def test_trainer_reads_the_global_reports(self) -> None:
        use_case = self._use_case()

        await use_case.validations_by_reviewer(
            TRAINER, ValidationsByReviewerQuery(id_reviewer=99)
        )
        await use_case.program_distributions(TRAINER, ProgramDistributionQuery())
        await use_case.intensity_performance_correlations(TRAINER)
        await use_case.exercise_abandonment_ranking(TRAINER)
        await use_case.adjustment_cohort_comparisons(TRAINER)

    async def test_client_is_forbidden_from_staff_reports(self) -> None:
        use_case = self._use_case()
        calls = (
            lambda: use_case.routines_by_program(
                CLIENT, RoutinesByProgramQuery(id_workout_program=PROGRAM_ID)
            ),
            lambda: use_case.exercise_usage_by_program(
                CLIENT, ExerciseUsageByProgramQuery(id_workout_program=PROGRAM_ID)
            ),
            lambda: use_case.validations_by_reviewer(
                CLIENT, ValidationsByReviewerQuery(id_reviewer=TRAINER_ID)
            ),
            lambda: use_case.program_distributions(CLIENT, ProgramDistributionQuery()),
            lambda: use_case.intensity_performance_correlations(CLIENT),
            lambda: use_case.exercise_abandonment_ranking(CLIENT),
            lambda: use_case.adjustment_cohort_comparisons(CLIENT),
        )

        for index, call in enumerate(calls):
            with self.subTest(call=index):
                with self.assertRaises(PermissionDenied):
                    await call()

    async def test_client_only_receives_own_routine_performance(self) -> None:
        rows = await self._use_case().routine_performance(
            CLIENT, RoutinePerformanceQuery(id_routine=ROUTINE_ID)
        )

        self.assertEqual([row.id_client for row in rows], [CLIENT_ID])

    async def test_unknown_routine_is_not_found_for_every_role(self) -> None:
        use_case = self._use_case()

        for actor in (ADMIN, TRAINER, CLIENT):
            with self.subTest(role=actor.role.value):
                with self.assertRaises(ResourceNotFound):
                    await use_case.routine_performance(
                        actor, RoutinePerformanceQuery(id_routine=999)
                    )


if __name__ == "__main__":
    unittest.main()
