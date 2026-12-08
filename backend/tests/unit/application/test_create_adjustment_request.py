"""Unit tests for CreateAdjustmentRequestUseCase (issue E8-07)."""

from __future__ import annotations

import pathlib
import sys
import unittest
from datetime import date

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

from app.application.dto.adjustment_dto import CreateAdjustmentRequestInputDTO
from app.application.dto.actor import ActorDTO
from app.application.exceptions import BusinessRuleViolation
from app.domain.exceptions.domain_exceptions import PendingRequestAlreadyExists
from app.application.use_cases.create_adjustment_request import (
    CreateAdjustmentRequestUseCase,
)
from app.domain.entities.adjustment_request import AdjustmentRequest, RequestStatus
from app.domain.entities.assignment import Assignment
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
            "request_date": date(2026, 3, 10),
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
        self.assertEqual(date(2026, 3, 10), result.request_date)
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
        with self.assertRaises(BusinessRuleViolation):
            await self.use_case.execute(self._input_dto())
        self.assertEqual(0, self.adjustments.save_calls)

    async def test_rejects_when_pending_request_already_exists(self) -> None:
        pending = await self.adjustments.save_request(
            AdjustmentRequest(
                id_client=CLIENT_ID,
                id_routine=ROUTINE_ID,
                id_trainer=TRAINER_ID,
                reason="otra solicitud",
                request_date=date(2026, 3, 1),
            )
        )
        self.assertIsNotNone(pending.id_request)

        with self.assertRaises(PendingRequestAlreadyExists):
            await self.use_case.execute(self._input_dto())

        self.assertEqual(1, len(self.adjustments.requests))


if __name__ == "__main__":
    unittest.main()
