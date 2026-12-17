"""Tests for the atomic adjustment-composition resolution use case."""

from __future__ import annotations

import pathlib
import sys
import unittest
from datetime import date
from decimal import Decimal

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

from fakes.in_memory_adjustment_repository import InMemoryAdjustmentRepository
from fakes.in_memory_assignment_repository import InMemoryAssignmentRepository
from fakes.in_memory_routine_repository import InMemoryRoutineRepository
from fakes.in_memory_workout_program_repository import InMemoryWorkoutProgramRepository

from app.application.dto.actor import ActorDTO
from app.application.exceptions import AdjustmentWorkflowError
from app.application.use_cases.resolve_adjustment_composition import (
    ResolveAdjustmentCompositionUseCase,
)
from app.domain.entities.adjustment_request import AdjustmentRequest, RequestStatus
from app.domain.entities.assignment import Assignment
from app.domain.entities.authorisation import Authorisation
from app.domain.entities.routine import Routine, RoutineStatus
from app.domain.entities.routine_parameters import IntensityLevel, RoutineParameters
from app.domain.entities.routine_structure import RoutineStructure
from app.domain.value_objects.user_role import UserRole
from app.domain.entities.workout_program import WorkoutProgram

CLIENT_ID = 3
OTHER_CLIENT_ID = 4
TRAINER_ID = 2
PROGRAM_ID = 10
ROUTINE_ID = 5
REQUEST_ID = 7
EXERCISE_IDS = (11, 12)


def _composition():
    return [
        {
            "id_exercise": EXERCISE_IDS[0],
            "execution_order": 1,
            "sets": 3,
            "repetitions": 10,
            "rest_seconds": 60,
        },
        {
            "id_exercise": EXERCISE_IDS[1],
            "execution_order": 2,
            "sets": 2,
            "repetitions": 12,
            "rest_seconds": 30,
        },
    ]


class FakeEnrolmentRepository:
    async def get(self, id_client: int, id_workout_program: int):
        if id_client in (CLIENT_ID, OTHER_CLIENT_ID) and id_workout_program == PROGRAM_ID:
            return object()
        return None


class ResolveAdjustmentCompositionTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self) -> None:
        today = date.today()
        original = Routine(
            id_routine=ROUTINE_ID,
            id_workout_program=PROGRAM_ID,
            id_trainer_creator=TRAINER_ID,
            status=RoutineStatus.APPROVED,
            creation_date=today,
            parameters=RoutineParameters(
                id_routine=ROUTINE_ID,
                total_exercises=2,
                intensity_level=IntensityLevel.MEDIUM,
                cardio_ratio=Decimal("0"),
                strength_ratio=Decimal("100"),
                covered_muscle_group_ids=[1],
            ),
            contains=[
                {
                    "id_exercise": exercise_id,
                    "exercise_type": "cardio" if order == 1 else "fuerza",
                    "id_muscle_group": order,
                    "execution_order": order,
                    "sets": 3,
                    "repetitions": 10,
                    "rest_time_seconds": 60,
                }
                for order, exercise_id in enumerate(EXERCISE_IDS, start=1)
            ],
        )
        self.routines = InMemoryRoutineRepository(
            [(original, RoutineStructure(id_routine=ROUTINE_ID))]
        )
        self.assignments = InMemoryAssignmentRepository()
        self.assignments.assignments[1] = Assignment(
            id_assignment=1,
            id_routine=ROUTINE_ID,
            id_client=CLIENT_ID,
            assignment_date=today,
            end_date=date.fromordinal(today.toordinal() + 10),
        )
        self.adjustments = InMemoryAdjustmentRepository()
        self.adjustments.requests[REQUEST_ID] = AdjustmentRequest(
            id_request=REQUEST_ID,
            id_client=CLIENT_ID,
            id_routine=ROUTINE_ID,
            id_trainer=TRAINER_ID,
            reason="Adjust exercise volume",
            request_date=today,
            status=RequestStatus.PENDING,
        )
        self.enrolments = FakeEnrolmentRepository()
        self.programs = InMemoryWorkoutProgramRepository(
            [WorkoutProgram(id_workout_program=PROGRAM_ID, name="Strength", objective="Strength")]
        )
        self.programs.authorisations[(TRAINER_ID, PROGRAM_ID)] = Authorisation(
            id_trainer=TRAINER_ID,
            id_workout_program=PROGRAM_ID,
            can_generate=True,
            start_date=today,
        )
        self.use_case = ResolveAdjustmentCompositionUseCase(
            self.adjustments,
            self.assignments,
            self.routines,
            self.enrolments,
            self.programs,
        )
        self.actor = ActorDTO(id_user=TRAINER_ID, role=UserRole.TRAINER)

    async def test_removed_exercise_updates_parameters(self):
        result = await self.use_case.execute(
            actor=self.actor, id_request=REQUEST_ID, id_trainer_resolver=TRAINER_ID,
            description="Reduced exercises", composition=_composition()[:1],
        )
        successor, _ = await self.routines.get_complete(result["id_routine_resulting"])
        self.assertEqual(successor.parameters.cardio_ratio, 100)
        self.assertEqual(successor.parameters.strength_ratio, 0)
        self.assertEqual(successor.parameters.covered_muscle_group_ids, [1])

    async def test_resolution_creates_approved_successor_and_moves_assignment(self) -> None:
        result = await self.use_case.execute(
            actor=self.actor,
            id_request=REQUEST_ID,
            id_trainer_resolver=TRAINER_ID,
            description="Reduced repetitions as requested.",
            composition=_composition(),
        )

        self.assertEqual(result["id_request"], REQUEST_ID)
        successor_id = result["id_routine_resulting"]
        successor, structure = await self.routines.get_complete(successor_id)
        self.assertEqual(successor.status, RoutineStatus.APPROVED)
        self.assertEqual(successor.id_routine_origin, ROUTINE_ID)
        self.assertEqual(successor.id_client, CLIENT_ID)
        self.assertEqual(successor.name, "Rutina (ajustada)")
        self.assertEqual(successor.contains[0]["id_exercise"], EXERCISE_IDS[0])
        self.assertEqual(structure.blocks[0].rest_seconds, 60)
        self.assertEqual(self.adjustments.requests[REQUEST_ID].status, RequestStatus.RESOLVED)
        self.assertEqual(self.adjustments.results[REQUEST_ID].id_routine_resulting, successor_id)
        self.assertEqual(self.assignments.assignments[1].end_date, date.today())
        self.assertEqual(
            (await self.assignments.find_by_routine_and_client(successor_id, CLIENT_ID)).id_routine,
            successor_id,
        )

    async def test_same_routine_can_be_adjusted_for_two_clients(self) -> None:
        other_request_id = REQUEST_ID + 1
        self.assignments.assignments[2] = Assignment(
            id_assignment=2,
            id_routine=ROUTINE_ID,
            id_client=OTHER_CLIENT_ID,
            assignment_date=date.today(),
        )
        self.adjustments.requests[other_request_id] = AdjustmentRequest(
            id_request=other_request_id,
            id_client=OTHER_CLIENT_ID,
            id_routine=ROUTINE_ID,
            id_trainer=TRAINER_ID,
            reason="Less rest between sets",
            request_date=date.today(),
            status=RequestStatus.PENDING,
        )

        first = await self.use_case.execute(
            actor=self.actor,
            id_request=REQUEST_ID,
            id_trainer_resolver=TRAINER_ID,
            description="Reduced repetitions as requested.",
            composition=_composition(),
        )
        second = await self.use_case.execute(
            actor=self.actor,
            id_request=other_request_id,
            id_trainer_resolver=TRAINER_ID,
            description="Shorter rests as requested.",
            composition=_composition(),
        )

        self.assertNotEqual(first["id_routine_resulting"], second["id_routine_resulting"])
        for result in (first, second):
            adjusted, _ = await self.routines.get_complete(result["id_routine_resulting"])
            self.assertEqual(adjusted.id_routine_origin, ROUTINE_ID)
        # Adjusted routines are not replacements of the original.
        self.assertIsNone(await self.routines.get_replacement_successor_id(ROUTINE_ID))

    async def test_composition_cannot_add_an_exercise_or_repeat_one(self) -> None:
        invalid = _composition()
        invalid[1]["id_exercise"] = 999

        with self.assertRaises(AdjustmentWorkflowError) as caught:
            await self.use_case.execute(
                actor=self.actor,
                id_request=REQUEST_ID,
                id_trainer_resolver=TRAINER_ID,
                description="Invalid edit",
                composition=invalid,
            )

        self.assertEqual(caught.exception.code, "INVALID_COMPOSITION")
        self.assertEqual(len(self.routines.routines), 1)
        self.assertEqual(
            self.assignments.assignments[1].end_date,
            date.fromordinal(date.today().toordinal() + 10),
        )

    async def test_only_selected_authenticated_trainer_can_resolve(self) -> None:
        with self.assertRaises(AdjustmentWorkflowError) as caught:
            await self.use_case.execute(
                actor=ActorDTO(id_user=99, role=UserRole.TRAINER),
                id_request=REQUEST_ID,
                id_trainer_resolver=TRAINER_ID,
                description="No permission",
                composition=_composition(),
            )

        self.assertEqual(caught.exception.code, "TRAINER_MISMATCH")


if __name__ == "__main__":
    unittest.main()
