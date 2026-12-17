"""Unit tests for assigning a routine to a client."""

from __future__ import annotations

import pathlib
import sys
import unittest
from datetime import date

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

from app.application.dto.actor import ActorDTO
from app.application.dto.routine_assignment_dto import AssignRoutineInputDTO
from app.application.exceptions import (
    BusinessRuleViolation,
    DuplicateResource,
    InvalidInput,
    PermissionDenied,
    ResourceNotFound,
)
from app.application.use_cases.assign_routine import AssignRoutineUseCase
from app.domain.entities.authorisation import Authorisation
from app.domain.entities.enrolment import Enrolment
from app.domain.entities.routine import Routine, RoutineStatus
from app.domain.entities.routine_structure import RoutineStructure
from app.domain.repositories.authorisation_repository import AuthorisationRepository
from app.domain.value_objects.user_role import UserRole
from fakes.in_memory_assignment_repository import InMemoryAssignmentRepository
from fakes.in_memory_enrolment_repository import InMemoryEnrolmentRepository
from fakes.in_memory_routine_repository import InMemoryRoutineRepository


ROUTINE_ID = 201
CLIENT_ID = 301
PROGRAM_ID = 401
START_DATE = date(2026, 2, 1)
END_DATE = date(2026, 4, 30)
ADMIN = ActorDTO(id_user=1, role=UserRole.ADMIN)
TRAINER = ActorDTO(id_user=2, role=UserRole.TRAINER)
CLIENT = ActorDTO(id_user=3, role=UserRole.CLIENT)


class FakeAuthorisationRepository(AuthorisationRepository):
    def __init__(self, items: list[Authorisation] | None = None):
        self.items = list(items or [])

    async def create(self, authorisation: Authorisation) -> Authorisation:
        self.items.append(authorisation); return authorisation
    async def get(self, id_trainer: int, id_workout_program: int):
        return next((i for i in self.items if i.id_trainer == id_trainer and i.id_workout_program == id_workout_program), None)
    async def list(self, id_trainer: int | None = None, id_workout_program: int | None = None):
        return [i for i in self.items if (id_trainer is None or i.id_trainer == id_trainer) and (id_workout_program is None or i.id_workout_program == id_workout_program)]
    async def update(self, authorisation: Authorisation):
        return authorisation
    async def delete(self, id_trainer: int, id_workout_program: int) -> bool:
        return False


class AssignRoutineUseCaseTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self) -> None:
        routine = Routine(
            id_routine=ROUTINE_ID,
            id_workout_program=PROGRAM_ID,
            id_trainer_creator=501,
            status=RoutineStatus.APPROVED,
        )
        self.routines = InMemoryRoutineRepository(
            [(routine, RoutineStructure(id_routine=ROUTINE_ID))]
        )
        self.enrolments = InMemoryEnrolmentRepository(
            clients={CLIENT_ID}, programs={PROGRAM_ID}
        )
        self.enrolments.enrolments.append(
            Enrolment(
                id_client=CLIENT_ID,
                id_workout_program=PROGRAM_ID,
                enrollment_date=date(2026, 1, 15),
            )
        )
        self.assignments = InMemoryAssignmentRepository()
        self.auth = FakeAuthorisationRepository([
            Authorisation(id_trainer=TRAINER.id_user, id_workout_program=PROGRAM_ID, can_generate=True, can_validate=False, start_date=date(2020,1,1))
        ])
        self.use_case = AssignRoutineUseCase(
            self.routines, self.enrolments, self.assignments, self.auth
        )

    def _input(self, **overrides) -> AssignRoutineInputDTO:
        values = {
            "actor": ADMIN,
            "id_routine": ROUTINE_ID,
            "id_client": CLIENT_ID,
            "assignment_date": START_DATE,
            "end_date": END_DATE,
        }
        values.update(overrides)
        return AssignRoutineInputDTO(**values)

    async def test_assigns_routine_and_preserves_dates(self) -> None:
        result = await self.use_case.execute(self._input())
        self.assertEqual(1, result.id_assignment)
        self.assertEqual(ROUTINE_ID, result.id_routine)
        self.assertEqual(CLIENT_ID, result.id_client)
        self.assertEqual(START_DATE, result.assignment_date)
        self.assertEqual(END_DATE, result.end_date)
        self.assertEqual(1, self.assignments.save_calls)

    async def test_allows_assignment_without_end_date(self) -> None:
        result = await self.use_case.execute(self._input(end_date=None))
        self.assertIsNone(result.end_date)
        self.assertEqual(START_DATE, result.assignment_date)

    async def test_rejects_missing_routine(self) -> None:
        self.routines = InMemoryRoutineRepository([])
        use_case = AssignRoutineUseCase(self.routines, self.enrolments, self.assignments, self.auth)
        with self.assertRaises(ResourceNotFound) as raised:
            await use_case.execute(self._input())
        self.assertEqual("routine", raised.exception.resource)
        self.assertEqual(0, self.assignments.save_calls)

    async def test_rejects_missing_client(self) -> None:
        self.enrolments = InMemoryEnrolmentRepository(clients={999}, programs={PROGRAM_ID})
        use_case = AssignRoutineUseCase(self.routines, self.enrolments, self.assignments, self.auth)
        with self.assertRaises(ResourceNotFound) as raised:
            await use_case.execute(self._input())
        self.assertEqual("client", raised.exception.resource)
        self.assertEqual(0, self.assignments.save_calls)

    async def test_rejects_client_not_enrolled_in_routine_program(self) -> None:
        self.enrolments.enrolments.clear()
        with self.assertRaises(BusinessRuleViolation):
            await self.use_case.execute(self._input())
        self.assertEqual(0, self.assignments.save_calls)

    async def test_rejects_duplicate_assignment(self) -> None:
        await self.use_case.execute(self._input())
        with self.assertRaises(DuplicateResource) as raised:
            await self.use_case.execute(self._input())
        self.assertEqual("assignment", raised.exception.resource)
        self.assertEqual(1, self.assignments.save_calls)
        self.assertEqual(1, len(self.assignments.assignments))

    async def test_rejects_end_date_before_start_date(self) -> None:
        with self.assertRaises(InvalidInput):
            await self.use_case.execute(self._input(end_date=date(2026, 1, 31)))
        self.assertEqual(0, self.assignments.save_calls)

    async def test_propagates_application_integrity_error(self) -> None:
        integrity_error = DuplicateResource("assignment", "database unique violation")
        self.assignments.fail_on_save = integrity_error
        with self.assertRaises(DuplicateResource) as raised:
            await self.use_case.execute(self._input())
        self.assertIs(integrity_error, raised.exception)

    async def test_trainer_can_assign_approved_routine_in_authorized_program(self) -> None:
        result = await self.use_case.execute(self._input(actor=TRAINER))
        self.assertEqual(result.id_routine, ROUTINE_ID)

    async def test_trainer_cannot_assign_non_approved_routine(self) -> None:
        routine = Routine(id_routine=202, id_workout_program=PROGRAM_ID, id_trainer_creator=501, status=RoutineStatus.PENDING_REVIEW)
        self.routines = InMemoryRoutineRepository([(routine, RoutineStructure(id_routine=202))])
        use_case = AssignRoutineUseCase(self.routines, self.enrolments, self.assignments, self.auth)
        with self.assertRaises(BusinessRuleViolation):
            await use_case.execute(self._input(actor=TRAINER, id_routine=202))
        self.assertEqual(0, self.assignments.save_calls)

    async def test_trainer_unauthorized_program_denied(self) -> None:
        with self.assertRaises(PermissionDenied):
            await self.use_case.execute(self._input(actor=ActorDTO(id_user=99, role=UserRole.TRAINER)))

    async def test_client_cannot_assign_routine(self) -> None:
        with self.assertRaises(PermissionDenied):
            await self.use_case.execute(self._input(actor=CLIENT))
        self.assertEqual(0, self.assignments.save_calls)

    async def test_admin_can_assign_non_approved_routine(self) -> None:
        routine = Routine(
            id_routine=202,
            id_workout_program=PROGRAM_ID,
            id_trainer_creator=501,
            status=RoutineStatus.PENDING_REVIEW,
        )
        routines = InMemoryRoutineRepository([(routine, RoutineStructure(id_routine=202))])
        use_case = AssignRoutineUseCase(routines, self.enrolments, self.assignments, self.auth)
        result = await use_case.execute(self._input(actor=ADMIN, id_routine=202))
        self.assertEqual(result.id_routine, 202)
        self.assertEqual(1, self.assignments.save_calls)


if __name__ == "__main__":
    unittest.main()
