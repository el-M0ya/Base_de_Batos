"""Tests for administrator routine listing and trainer resubmission."""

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
from app.application.dto.routine_retrieval_dto import GetRoutineInputDTO
from app.application.exceptions import InvalidInput, PermissionDenied
from app.application.use_cases.get_routine import GetRoutineUseCase
from app.application.use_cases.list_all_routines import ListAllRoutinesUseCase
from app.application.use_cases.resubmit_routine import ResubmitRoutineUseCase
from app.domain.entities.routine import Routine, RoutineStatus
from app.domain.entities.routine_parameters import IntensityLevel, RoutineParameters
from app.domain.entities.routine_structure import RoutineStructure
from app.domain.value_objects.user_role import UserRole

PROGRAM_ID = 10
CREATOR_ID = 20
ROUTINE_ID = 30


def _routine(status: RoutineStatus = RoutineStatus.REJECTED) -> Routine:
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


class RoutineAdminAndResubmitUseCaseTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self) -> None:
        routine = _routine()
        structure = RoutineStructure(id_routine=ROUTINE_ID)
        self.routines = InMemoryRoutineRepository([(routine, structure)])

    async def test_admin_can_list_routines_with_parameters(self) -> None:
        result = await ListAllRoutinesUseCase(self.routines).execute(
            ActorDTO(id_user=1, role=UserRole.ADMIN)
        )

        self.assertEqual(len(result), 1)
        self.assertEqual(result[0].id_routine, ROUTINE_ID)
        self.assertEqual(result[0].parameters.total_exercises, 1)
        self.assertEqual(result[0].parameters.intensity_level, "MEDIUM")

    async def test_non_admin_cannot_list_all_routines(self) -> None:
        with self.assertRaises(PermissionDenied):
            await ListAllRoutinesUseCase(self.routines).execute(_trainer())

    async def test_creator_can_resubmit_rejected_routine(self) -> None:
        result = await ResubmitRoutineUseCase(self.routines).execute(
            _trainer(), ROUTINE_ID
        )

        self.assertEqual(result, {"id_routine": ROUTINE_ID, "status": "PENDING_REVIEW"})
        stored, _ = await self.routines.get_complete(ROUTINE_ID)
        self.assertEqual(stored.status, RoutineStatus.PENDING_REVIEW)

    async def test_another_trainer_cannot_resubmit_routine(self) -> None:
        with self.assertRaises(PermissionDenied):
            await ResubmitRoutineUseCase(self.routines).execute(
                _trainer(999), ROUTINE_ID
            )

    async def test_only_rejected_routines_can_be_resubmitted(self) -> None:
        self.routines = InMemoryRoutineRepository(
            [(_routine(RoutineStatus.APPROVED), RoutineStructure(id_routine=ROUTINE_ID))]
        )

        with self.assertRaises(InvalidInput):
            await ResubmitRoutineUseCase(self.routines).execute(
                _trainer(), ROUTINE_ID
            )

    async def test_admin_can_read_routine_without_trainer_authorisation(self) -> None:
        result = await GetRoutineUseCase(
            self.routines, InMemoryAuthorisationRepository()
        ).execute(
            GetRoutineInputDTO(
                actor=ActorDTO(id_user=1, role=UserRole.ADMIN),
                id_routine=ROUTINE_ID,
            )
        )

        self.assertEqual(result.routine.id_routine, ROUTINE_ID)
        self.assertIsNone(result.id_successor_routine)

    async def test_read_routine_returns_replacement_successor(self) -> None:
        successor = _routine(RoutineStatus.DRAFT)
        successor.id_routine = None
        successor.id_routine_origin = ROUTINE_ID
        saved = await self.routines.save(successor, RoutineStructure(id_routine=1))

        result = await GetRoutineUseCase(
            self.routines, InMemoryAuthorisationRepository()
        ).execute(
            GetRoutineInputDTO(
                actor=ActorDTO(id_user=1, role=UserRole.ADMIN),
                id_routine=ROUTINE_ID,
            )
        )

        self.assertEqual(result.id_successor_routine, saved.id_routine)


if __name__ == "__main__":
    unittest.main()
