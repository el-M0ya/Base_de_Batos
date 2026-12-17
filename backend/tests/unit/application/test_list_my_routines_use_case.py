"""Unit tests for listing the authenticated trainer's routines (issue #233).

The tests exercise the application use case with an in-memory repository only,
so the permission, filtering, ordering, and empty-result rules are verified
without FastAPI or PostgreSQL.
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
from app.application.dto.routine_dto import ListMyRoutinesInputDTO
from app.application.exceptions import PermissionDenied
from app.application.use_cases.list_my_routines import ListMyRoutinesUseCase
from app.domain.entities.routine import Routine, RoutineStatus
from app.domain.entities.routine_parameters import IntensityLevel, RoutineParameters
from app.domain.entities.routine_structure import RoutineStructure
from app.domain.exceptions.domain_exceptions import InvalidDomainValue
from app.domain.value_objects.user_role import UserRole

TRAINER_ID = 10
OTHER_TRAINER_ID = 99
PROGRAM_ID = 100
OTHER_PROGRAM_ID = 200


def _trainer() -> ActorDTO:
    """Build a trainer with no generation or validation capability."""
    return ActorDTO(id_user=TRAINER_ID, role=UserRole.TRAINER)


def _routine(
    id_routine: int,
    status: RoutineStatus,
    creation_date: date,
    *,
    id_trainer: int = TRAINER_ID,
    id_program: int = PROGRAM_ID,
) -> Routine:
    """Build a persisted routine header with an explicit status and parameters."""
    return Routine(
        id_workout_program=id_program,
        id_trainer_creator=id_trainer,
        id_routine=id_routine,
        status=status,
        creation_date=creation_date,
        parameters=RoutineParameters(
            id_routine=id_routine,
            total_exercises=8,
            intensity_level=IntensityLevel.MEDIUM,
            cardio_ratio=Decimal("30.00"),
            strength_ratio=Decimal("50.00"),
            flexibility_ratio=Decimal("20.00"),
            covered_muscle_group_ids=[1, 2],
        ),
    )


def _seed(
    routines: list[Routine],
) -> InMemoryRoutineRepository:
    """Seed the in-memory repository with an empty structure per routine."""
    return InMemoryRoutineRepository(
        [
            (routine, RoutineStructure(id_routine=routine.id_routine or 0))
            for routine in routines
        ]
    )


class ListMyRoutinesUseCaseTests(unittest.IsolatedAsyncioTestCase):
    """Creator-only listing, filters, ordering, and empty results."""

    async def test_trainer_without_capabilities_lists_all_owned_statuses(self) -> None:
        all_statuses = list(RoutineStatus)
        routines = [
            _routine(index + 1, status, date(2026, 1, index + 1))
            for index, status in enumerate(all_statuses)
        ]
        routines.append(
            _routine(
                99,
                RoutineStatus.APPROVED,
                date(2026, 2, 1),
                id_trainer=OTHER_TRAINER_ID,
            )
        )
        repository = _seed(routines)
        use_case = ListMyRoutinesUseCase(repository)

        result = await use_case.execute(ListMyRoutinesInputDTO(actor=_trainer()))

        self.assertEqual(len(result), len(all_statuses))
        self.assertEqual(
            {item.status for item in result},
            {status.value for status in all_statuses},
        )
        self.assertTrue(
            all(item.id_trainer_creator == TRAINER_ID for item in result)
        )
        self.assertEqual(
            [item.id_routine for item in result],
            [5, 4, 3, 2, 1],
        )
        call = repository.last_list_by_creator
        self.assertIsNotNone(call)
        self.assertEqual(call["id_trainer"], TRAINER_ID)
        self.assertIsNone(call["status"])
        self.assertIsNone(call["id_workout_program"])

    async def test_non_trainer_is_denied(self) -> None:
        repository = _seed([])
        use_case = ListMyRoutinesUseCase(repository)
        administrator = ActorDTO(id_user=1, role=UserRole.ADMIN)

        with self.assertRaises(PermissionDenied):
            await use_case.execute(ListMyRoutinesInputDTO(actor=administrator))

        self.assertIsNone(repository.last_list_by_creator)

    async def test_status_and_program_filters_are_applied(self) -> None:
        repository = _seed(
            [
                _routine(
                    1,
                    RoutineStatus.REJECTED,
                    date(2026, 1, 1),
                    id_program=PROGRAM_ID,
                ),
                _routine(
                    2,
                    RoutineStatus.REJECTED,
                    date(2026, 1, 2),
                    id_program=OTHER_PROGRAM_ID,
                ),
                _routine(
                    3,
                    RoutineStatus.APPROVED,
                    date(2026, 1, 3),
                    id_program=OTHER_PROGRAM_ID,
                ),
                _routine(
                    4,
                    RoutineStatus.REJECTED,
                    date(2026, 1, 4),
                    id_trainer=OTHER_TRAINER_ID,
                    id_program=OTHER_PROGRAM_ID,
                ),
            ]
        )
        use_case = ListMyRoutinesUseCase(repository)

        result = await use_case.execute(
            ListMyRoutinesInputDTO(
                actor=_trainer(),
                status=RoutineStatus.REJECTED,
                id_workout_program=OTHER_PROGRAM_ID,
            )
        )

        self.assertEqual([item.id_routine for item in result], [2])
        self.assertEqual(result[0].status, RoutineStatus.REJECTED.value)
        call = repository.last_list_by_creator
        self.assertIsNotNone(call)
        self.assertEqual(call["status"], RoutineStatus.REJECTED)
        self.assertEqual(call["id_workout_program"], OTHER_PROGRAM_ID)

    async def test_string_status_filter_is_normalized(self) -> None:
        repository = _seed(
            [
                _routine(1, RoutineStatus.REJECTED, date(2026, 1, 1)),
                _routine(2, RoutineStatus.APPROVED, date(2026, 1, 2)),
            ]
        )
        use_case = ListMyRoutinesUseCase(repository)

        result = await use_case.execute(
            ListMyRoutinesInputDTO(actor=_trainer(), status="REJECTED")
        )

        self.assertEqual([item.id_routine for item in result], [1])
        self.assertEqual(
            repository.last_list_by_creator["status"], RoutineStatus.REJECTED
        )

    async def test_empty_result_returns_empty_tuple(self) -> None:
        repository = _seed([])
        use_case = ListMyRoutinesUseCase(repository)

        result = await use_case.execute(ListMyRoutinesInputDTO(actor=_trainer()))

        self.assertEqual(result, ())
        self.assertEqual(repository.last_list_by_creator["id_trainer"], TRAINER_ID)

    def test_invalid_status_filter_is_rejected(self) -> None:
        with self.assertRaises(InvalidDomainValue):
            ListMyRoutinesInputDTO(actor=_trainer(), status="NOT_A_STATUS")


if __name__ == "__main__":
    unittest.main()
