"""Unit tests for ResolveAdjustmentRequestUseCase (issue E8-07)."""

from __future__ import annotations

import pathlib
import sys
import unittest
from datetime import date

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

from app.application.dto.adjustment_dto import ResolveAdjustmentRequestInputDTO
from app.application.dto.actor import ActorDTO
from app.application.exceptions import BusinessRuleViolation, ResourceNotFound
from app.application.use_cases.resolve_adjustment_request import (
    ResolveAdjustmentRequestUseCase,
)
from app.domain.entities.adjustment_request import AdjustmentRequest, RequestStatus
from app.domain.value_objects.user_role import UserRole
from fakes.in_memory_adjustment_repository import InMemoryAdjustmentRepository


REQUEST_ID = 101
CLIENT_ID = 301
TRAINER_ID = 401
OTHER_TRAINER_ID = 402
ROUTINE_ID = 201
RESULTING_ROUTINE_ID = 202


def _trainer_actor(id_user: int = TRAINER_ID) -> ActorDTO:
    return ActorDTO(id_user=id_user, role=UserRole.TRAINER)


def _client_actor(id_user: int = CLIENT_ID) -> ActorDTO:
    return ActorDTO(id_user=id_user, role=UserRole.CLIENT)


def _pending_request(
    id_request: int = REQUEST_ID,
    id_trainer: int = TRAINER_ID,
    status: RequestStatus = RequestStatus.PENDING,
    request_date: date = date(2026, 3, 10),
) -> AdjustmentRequest:
    return AdjustmentRequest(
        id_client=CLIENT_ID,
        id_routine=ROUTINE_ID,
        id_trainer=id_trainer,
        reason="Solicitud de ajuste",
        id_request=id_request,
        request_date=request_date,
        status=status,
    )


class ResolveAdjustmentRequestUseCaseTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self) -> None:
        self.adjustments = InMemoryAdjustmentRepository()
        self.use_case = ResolveAdjustmentRequestUseCase(self.adjustments)

    def _input_dto(self, **overrides) -> ResolveAdjustmentRequestInputDTO:
        values = {
            "actor": _trainer_actor(),
            "id_request": REQUEST_ID,
            "adjustment_description": "Se reemplaza la prensa por press militar",
            "response_date": date(2026, 3, 15),
            "id_routine_resulting": RESULTING_ROUTINE_ID,
        }
        values.update(overrides)
        return ResolveAdjustmentRequestInputDTO(**values)

    async def test_resolves_adjustment_request_successfully(self) -> None:
        await self.adjustments.save_request(_pending_request())

        result = await self.use_case.execute(self._input_dto())

        self.assertEqual(REQUEST_ID, result.id_request)
        self.assertEqual(TRAINER_ID, result.id_trainer_resolver)
        self.assertEqual(
            "Se reemplaza la prensa por press militar", result.adjustment_description
        )
        self.assertEqual(date(2026, 3, 15), result.response_date)
        self.assertEqual(RESULTING_ROUTINE_ID, result.id_routine_resulting)
        request = self.adjustments.requests[REQUEST_ID]
        self.assertTrue(request.is_resolved())

    async def test_rejects_when_actor_is_not_trainer(self) -> None:
        await self.adjustments.save_request(_pending_request())
        with self.assertRaises(BusinessRuleViolation):
            await self.use_case.execute(self._input_dto(actor=_client_actor()))
        request = self.adjustments.requests[REQUEST_ID]
        self.assertTrue(request.is_pending())

    async def test_rejects_when_request_not_found(self) -> None:
        with self.assertRaises(ResourceNotFound) as raised:
            await self.use_case.execute(self._input_dto(id_request=999))
        self.assertEqual("adjustment request", raised.exception.resource)

    async def test_rejects_when_actor_is_not_the_selected_trainer(self) -> None:
        await self.adjustments.save_request(
            _pending_request(id_trainer=OTHER_TRAINER_ID)
        )
        with self.assertRaises(BusinessRuleViolation):
            await self.use_case.execute(self._input_dto())
        request = self.adjustments.requests[REQUEST_ID]
        self.assertTrue(request.is_pending())

    async def test_rejects_when_request_is_cancelled(self) -> None:
        await self.adjustments.save_request(
            _pending_request(status=RequestStatus.CANCELLED)
        )
        with self.assertRaises(BusinessRuleViolation):
            await self.use_case.execute(self._input_dto())
        request = self.adjustments.requests[REQUEST_ID]
        self.assertTrue(request.is_cancelled())

    async def test_rejects_when_request_is_already_resolved(self) -> None:
        await self.adjustments.save_request(
            _pending_request(status=RequestStatus.RESOLVED)
        )
        with self.assertRaises(BusinessRuleViolation):
            await self.use_case.execute(self._input_dto())
        request = self.adjustments.requests[REQUEST_ID]
        self.assertTrue(request.is_resolved())

    async def test_rejects_when_response_date_before_request_date(self) -> None:
        await self.adjustments.save_request(_pending_request())
        with self.assertRaises(BusinessRuleViolation):
            await self.use_case.execute(
                self._input_dto(response_date=date(2026, 3, 1))
            )
        request = self.adjustments.requests[REQUEST_ID]
        self.assertTrue(request.is_pending())

    async def test_rejects_when_resulting_routine_equals_original(self) -> None:
        await self.adjustments.save_request(_pending_request())
        with self.assertRaises(BusinessRuleViolation):
            await self.use_case.execute(
                self._input_dto(id_routine_resulting=ROUTINE_ID)
            )
        request = self.adjustments.requests[REQUEST_ID]
        self.assertTrue(request.is_pending())


if __name__ == "__main__":
    unittest.main()
