"""Unit tests for CreateAdjustmentRequestUseCase (issue E8-07)."""

from __future__ import annotations

import pathlib
import sys
import unittest
from datetime import date

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

from app.application.dto.adjustment_dto import CreateAdjustmentRequestInputDTO
from app.application.dto.actor import ActorDTO
from app.application.exceptions import (
    AdjustmentWorkflowError,
    BusinessRuleViolation,
)
from app.application.use_cases.create_adjustment_request import (
    CreateAdjustmentRequestUseCase,
)
from app.domain.entities.adjustment_request import AdjustmentRequest, RequestStatus
from app.domain.entities.assignment import Assignment
from app.domain.entities.authorisation import Authorisation
from app.domain.entities.routine import Routine, RoutineStatus
from app.domain.entities.routine_structure import RoutineStructure
from app.domain.entities.workout_program import WorkoutProgram
from fakes.in_memory_routine_repository import InMemoryRoutineRepository
from fakes.in_memory_workout_program_repository import InMemoryWorkoutProgramRepository
from app.domain.value_objects.user_role import UserRole
from fakes.in_memory_adjustment_repository import InMemoryAdjustmentRepository
from fakes.in_memory_assignment_repository import InMemoryAssignmentRepository


ROUTINE_ID = 201
CLIENT_ID = 301
TRAINER_ID = 401


def _client_actor(id_user: int = CLIENT_ID) -> ActorDTO:
    return ActorDTO(id_user=id_user, role=UserRole.CLIENT)


def _trainer_actor(id_user: int = TRAINER_ID) -> ActorDTO:
    return ActorDTO(id_user=id_user, role=UserRole.TRAINER)


class CreateAdjustmentRequestUseCaseTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self) -> None:
        self.adjustments = InMemoryAdjustmentRepository()
        self.assignments = InMemoryAssignmentRepository()
        self.assignments.assignments[1] = Assignment(
            id_routine=ROUTINE_ID,
            id_client=CLIENT_ID,
            id_assignment=1,
        )
        self.use_case = CreateAdjustmentRequestUseCase(
            self.adjustments, self.assignments
        )

    def _input_dto(self, **overrides) -> CreateAdjustmentRequestInputDTO:
        values = {
            "actor": _client_actor(),
            "id_routine": ROUTINE_ID,
            "id_trainer": TRAINER_ID,
            "reason": "Cambiar la serie de press de banca",
            "request_date": date.today(),
        }
        values.update(overrides)
        return CreateAdjustmentRequestInputDTO(**values)

    async def test_creates_adjustment_request_successfully(self) -> None:
        result = await self.use_case.execute(self._input_dto())

        self.assertEqual(1, result.id_request)
        self.assertEqual(CLIENT_ID, result.id_client)
        self.assertEqual(ROUTINE_ID, result.id_routine)
        self.assertEqual(TRAINER_ID, result.id_trainer)
        self.assertEqual("Cambiar la serie de press de banca", result.reason)
        self.assertEqual(date.today(), result.request_date)
        self.assertEqual(RequestStatus.PENDING, result.status)
        self.assertEqual(1, self.adjustments.save_calls)

    async def test_rejects_when_actor_is_not_client(self) -> None:
        with self.assertRaises(BusinessRuleViolation):
            await self.use_case.execute(
                self._input_dto(actor=_trainer_actor())
            )
        self.assertEqual(0, self.adjustments.save_calls)

    async def test_rejects_when_routine_is_not_assigned_to_client(self) -> None:
        self.assignments.assignments.clear()
        with self.assertRaises(AdjustmentWorkflowError) as caught:
            await self.use_case.execute(self._input_dto())
        self.assertEqual("ROUTINE_NOT_ASSIGNED", caught.exception.code)
        self.assertEqual(0, self.adjustments.save_calls)

    async def test_rejects_when_pending_request_already_exists(self) -> None:
        pending = await self.adjustments.save_request(
            AdjustmentRequest(
                id_client=CLIENT_ID,
                id_routine=ROUTINE_ID,
                id_trainer=TRAINER_ID,
                reason="otra solicitud",
                request_date=date.today(),
            )
        )
        self.assertIsNotNone(pending.id_request)

        with self.assertRaises(AdjustmentWorkflowError) as caught:
            await self.use_case.execute(self._input_dto())
        self.assertEqual("PENDING_REQUEST_EXISTS", caught.exception.code)

        self.assertEqual(1, len(self.adjustments.requests))

    async def test_rejects_selected_trainer_without_active_generation_grant(self) -> None:
        routine = Routine(
            id_routine=ROUTINE_ID,
            id_workout_program=501,
            id_trainer_creator=TRAINER_ID,
            status=RoutineStatus.APPROVED,
        )
        routines = InMemoryRoutineRepository(
            [(routine, RoutineStructure(id_routine=ROUTINE_ID))]
        )
        programs = InMemoryWorkoutProgramRepository(
            [
                WorkoutProgram(
                    id_workout_program=501,
                    name="Strength",
                    objective="Build strength",
                )
            ]
        )
        use_case = CreateAdjustmentRequestUseCase(
            self.adjustments, self.assignments, routines, programs
        )

        with self.assertRaises(AdjustmentWorkflowError) as caught:
            await use_case.execute(self._input_dto())

        self.assertEqual(caught.exception.code, "TRAINER_NOT_FOUND")
        self.assertEqual(self.adjustments.save_calls, 0)

    async def test_creates_request_for_active_authorised_trainer(self) -> None:
        routine = Routine(
            id_routine=ROUTINE_ID,
            id_workout_program=501,
            id_trainer_creator=TRAINER_ID,
            status=RoutineStatus.APPROVED,
        )
        routines = InMemoryRoutineRepository(
            [(routine, RoutineStructure(id_routine=ROUTINE_ID))]
        )
        programs = InMemoryWorkoutProgramRepository(
            [
                WorkoutProgram(
                    id_workout_program=501,
                    name="Strength",
                    objective="Build strength",
                )
            ]
        )
        programs.authorisations[(TRAINER_ID, 501)] = Authorisation(
            id_trainer=TRAINER_ID,
            id_workout_program=501,
            can_generate=True,
            start_date=date(2020, 1, 1),
        )
        use_case = CreateAdjustmentRequestUseCase(
            self.adjustments, self.assignments, routines, programs
        )

        result = await use_case.execute(self._input_dto())

        self.assertEqual(result.id_trainer, TRAINER_ID)
        self.assertEqual(self.adjustments.save_calls, 1)


if __name__ == "__main__":
    unittest.main()
