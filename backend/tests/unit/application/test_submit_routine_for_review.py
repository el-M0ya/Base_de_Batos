"""Unit tests for submitting a draft routine for review (RF-25).

The tests use in-memory repositories and the application/domain layers only.
No FastAPI, psycopg, or PostgreSQL module is imported.
"""

from __future__ import annotations

import pathlib
import sys
import unittest
from datetime import date
from decimal import Decimal

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

from fakes.in_memory_routine_repository import InMemoryRoutineRepository

from app.application.dto.actor import ActorDTO
from app.application.exceptions import InvalidInput, PermissionDenied, ResourceNotFound
from app.application.use_cases.submit_routine_for_review import (
    SubmitRoutineForReviewUseCase,
)
from app.domain.entities.routine import Routine, RoutineStatus
from app.domain.entities.routine_parameters import IntensityLevel, RoutineParameters
from app.domain.entities.routine_structure import RoutineStructure
from app.domain.value_objects.user_role import UserRole

PROGRAM_ID = 10
CREATOR_ID = 20
ROUTINE_ID = 30


def _routine(status: RoutineStatus = RoutineStatus.DRAFT) -> Routine:
    return Routine(
        id_routine=ROUTINE_ID,
        id_workout_program=PROGRAM_ID,
        id_trainer_creator=CREATOR_ID,
        status=status,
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


def _trainer(user_id: int = CREATOR_ID) -> ActorDTO:
    return ActorDTO(id_user=user_id, role=UserRole.TRAINER)


class SubmitRoutineForReviewUseCaseTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self) -> None:
        self.routines = InMemoryRoutineRepository(
            [(_routine(), RoutineStructure(id_routine=ROUTINE_ID))]
        )
        self.use_case = SubmitRoutineForReviewUseCase(self.routines)

    async def test_creator_can_submit_draft_routine_for_review(self) -> None:
        result = await self.use_case.execute(_trainer(), ROUTINE_ID)

        self.assertEqual(
            result, {"id_routine": ROUTINE_ID, "status": "PENDING_REVIEW"}
        )
        # The stored routine changes in place: no copy is inserted.
        self.assertEqual(self.routines.saved, [])
        self.assertEqual(list(self.routines.routines), [ROUTINE_ID])
        self.assertEqual(
            self.routines.routines[ROUTINE_ID].status, RoutineStatus.PENDING_REVIEW
        )

    async def test_another_trainer_cannot_submit_routine(self) -> None:
        with self.assertRaises(PermissionDenied):
            await self.use_case.execute(_trainer(999), ROUTINE_ID)

    async def test_only_draft_routines_can_be_submitted(self) -> None:
        self.routines = InMemoryRoutineRepository(
            [
                (
                    _routine(RoutineStatus.PENDING_REVIEW),
                    RoutineStructure(id_routine=ROUTINE_ID),
                )
            ]
        )
        self.use_case = SubmitRoutineForReviewUseCase(self.routines)

        with self.assertRaises(InvalidInput):
            await self.use_case.execute(_trainer(), ROUTINE_ID)

    async def test_missing_routine_is_reported(self) -> None:
        with self.assertRaises(ResourceNotFound):
            await self.use_case.execute(_trainer(), 999)

    async def test_non_trainer_cannot_submit(self) -> None:
        administrator = ActorDTO(id_user=1, role=UserRole.ADMIN)
        with self.assertRaises(PermissionDenied):
            await self.use_case.execute(administrator, ROUTINE_ID)


if __name__ == "__main__":
    unittest.main()
