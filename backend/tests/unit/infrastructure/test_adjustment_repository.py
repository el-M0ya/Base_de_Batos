"""Unit tests for AdjustmentRepositorySql using mocked connections."""

from __future__ import annotations

import unittest
from datetime import date
from types import SimpleNamespace
from unittest.mock import Mock

from psycopg.errors import UniqueViolation

from app.application.dto.adjustment_dto import CreateAdjustmentRequestInputDTO
from app.application.dto.actor import ActorDTO
from app.application.exceptions import BusinessRuleViolation
from app.domain.entities.adjustment_request import AdjustmentRequest, RequestStatus
from app.domain.entities.adjustment_result import AdjustmentResult
from app.domain.value_objects.user_role import UserRole
from app.infrastructure.persistence.repositories.adjustment_repository_sql import (
    AdjustmentRepositorySql,
    _translate_error,
)


class FakeCursor:
    def __init__(self, row) -> None:
        self._row = row

    async def fetchone(self):
        return self._row

    async def fetchall(self):
        return self._row or []


class FakeConnection:
    def __init__(self, *responses) -> None:
        self._responses = list(responses)
        self.calls: list[tuple[str, tuple]] = []

    async def execute(self, sql, params):
        self.calls.append((sql, params))
        return FakeCursor(self._responses.pop(0))


class FakeTransactionManager:
    def __init__(self, connection) -> None:
        self._connection = connection

    def connection(self):
        return self._connection


class AdjustmentRepositorySqlTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self) -> None:
        self.connection = FakeConnection()
        self.repository = AdjustmentRepositorySql(
            FakeTransactionManager(self.connection)
        )
        self.actor = ActorDTO(id_user=301, role=UserRole.CLIENT)

    def _request_dto(self) -> CreateAdjustmentRequestInputDTO:
        return CreateAdjustmentRequestInputDTO(
            actor=self.actor,
            id_routine=201,
            id_trainer=401,
            reason="Ajustar volumen de press",
            request_date=date(2026, 3, 10),
        )

    async def test_save_request_persists_and_returns_generated_id(self) -> None:
        dto = self._request_dto()
        request = AdjustmentRequest(
            id_client=dto.actor.id_user,
            id_routine=dto.id_routine,
            id_trainer=dto.id_trainer,
            reason=dto.reason,
            request_date=dto.request_date,
        )
        self.connection._responses.append(
            {
                "id_request": 7,
                "id_client": 301,
                "id_routine": 201,
                "id_trainer": 401,
                "request_date": date(2026, 3, 10),
                "reason": "Ajustar volumen de press",
                "status": "PENDING",
            }
        )

        saved = await self.repository.save_request(request)

        self.assertEqual(7, saved.id_request)
        self.assertEqual(301, saved.id_client)
        self.assertEqual(RequestStatus.PENDING, saved.status)
        self.assertEqual(1, len(self.connection.calls))
        self.assertIn("RETURNING", self.connection.calls[0][0])

    async def test_save_request_updates_existing_request(self) -> None:
        request = AdjustmentRequest(
            id_client=301,
            id_routine=201,
            id_trainer=401,
            reason="Ajustar volumen de press",
            id_request=7,
            request_date=date(2026, 3, 10),
            status=RequestStatus.RESOLVED,
        )
        self.connection._responses.append(
            {
                "id_request": 7,
                "id_client": 301,
                "id_routine": 201,
                "id_trainer": 401,
                "request_date": date(2026, 3, 10),
                "reason": "Ajustar volumen de press",
                "status": "RESOLVED",
            }
        )

        saved = await self.repository.save_request(request)

        self.assertEqual(7, saved.id_request)
        self.assertEqual(RequestStatus.RESOLVED, saved.status)
        sql, params = self.connection.calls[0]
        self.assertIn('UPDATE "request"', sql)
        self.assertIn("WHERE id_request = %s", sql)
        self.assertEqual(7, params[-1])

    def test_pending_request_unique_violation_maps_to_business_rule(self) -> None:
        error = Mock(spec=UniqueViolation)
        error.args = ("duplicate key",)
        error.diag = SimpleNamespace(
            constraint_name="uq_request_pending_client_routine"
        )

        translated = _translate_error(error)

        self.assertIsInstance(translated, BusinessRuleViolation)
        self.assertEqual(
            "Business rule violation: a pending adjustment request already exists "
            "for this routine.",
            str(translated),
        )

    async def test_find_pending_for_client_and_routine_returns_none_when_missing(self) -> None:
        self.connection._responses.append(None)

        found = await self.repository.find_pending_for_client_and_routine(301, 201)

        self.assertIsNone(found)
        self.assertEqual(1, len(self.connection.calls))
        self.assertIn("estado IN (%s, %s)", self.connection.calls[0][0])
        self.assertEqual(
            (301, 201, "PENDING", "IN_PROGRESS"), self.connection.calls[0][1]
        )

    async def test_find_pending_for_client_and_routine_returns_request_when_exists(self) -> None:
        self.connection._responses.append(
            {
                "id_request": 3,
                "id_client": 301,
                "id_routine": 201,
                "id_trainer": 401,
                "request_date": date(2026, 3, 10),
                "reason": "Ajustar volumen de press",
                "status": "PENDING",
            }
        )

        found = await self.repository.find_pending_for_client_and_routine(301, 201)

        self.assertIsNotNone(found)
        self.assertEqual(3, found.id_request)
        self.assertEqual(RequestStatus.PENDING, found.status)
        self.assertEqual((301, 201, "PENDING", "IN_PROGRESS"), self.connection.calls[0][1])

    async def test_request_options_include_active_routines_and_trainers(self) -> None:
        self.connection._responses.extend(
            [
                [{"id": 201, "name": "Fuerza tren superior"}],
                [{"id": 401, "name": "Trainer"}],
            ]
        )

        options = await self.repository.get_request_options(301)

        self.assertEqual(options["routines"], [{"id": 201, "name": "Fuerza tren superior"}])
        self.assertEqual(options["trainers"], [{"id": 401, "name": "Trainer"}])
        self.assertEqual(len(self.connection.calls), 2)
        self.assertIn("a.fecha_fin", self.connection.calls[0][0])
        self.assertIn("r.name", self.connection.calls[0][0])
        self.assertNotIn("Rutina #", self.connection.calls[0][0])
        self.assertIn("auth.can_generate = TRUE", self.connection.calls[1][0])

    async def test_original_composition_includes_exercise_names_in_order(self) -> None:
        self.connection._responses.append(
            [
                {
                    "id_exercise": 11,
                    "exercise_name": "Squat",
                    "execution_order": 1,
                    "sets": 3,
                    "repetitions": 10,
                    "rest_seconds": 60,
                }
            ]
        )

        composition = await self.repository.get_original_composition(7)

        self.assertEqual(composition[0]["exercise_name"], "Squat")
        self.assertEqual(self.connection.calls[0][1], (7,))
        self.assertIn("ORDER BY c.execution_order", self.connection.calls[0][0])

    async def test_workflow_list_filters_by_the_requested_owner(self) -> None:
        row = {
            "id_request": 7,
            "id_client": 301,
            "client_name": "Client",
            "id_routine": 201,
            "routine_name": "Fuerza tren superior",
            "id_trainer": 401,
            "trainer_name": "Trainer",
            "reason": "Adjust volume",
            "request_date": date.today(),
            "status": "PENDING",
            "result_description": None,
            "result_response_date": None,
            "result_resolver_id": None,
            "result_resolver_name": None,
            "result_routine_id": None,
            "result_routine_name": None,
        }
        self.connection._responses.append([row])

        result = await self.repository.list_workflow_requests(id_client=301)

        self.assertEqual(result, [row])
        self.assertIn("WHERE r.id_client = %s", self.connection.calls[0][0])
        self._assert_reads_routine_names(self.connection.calls[0][0])
        self.assertEqual(self.connection.calls[0][1], (301,))

    async def test_workflow_detail_returns_enriched_request_row(self) -> None:
        row = {
            "id_request": 7,
            "id_client": 301,
            "client_name": "Client",
            "id_routine": 201,
            "routine_name": "Fuerza tren superior",
            "id_trainer": 401,
            "trainer_name": "Trainer",
            "reason": "Adjust volume",
            "request_date": date.today(),
            "status": "RESOLVED",
            "result_description": "Reduced repetitions",
            "result_response_date": date.today(),
            "result_resolver_id": 401,
            "result_resolver_name": "Trainer",
            "result_routine_id": 202,
            "result_routine_name": "Fuerza tren superior ajustada",
        }
        self.connection._responses.append(row)

        result = await self.repository.get_workflow_request(7)

        self.assertEqual(result, row)
        self.assertEqual(self.connection.calls[0][1], (7,))
        self._assert_reads_routine_names(self.connection.calls[0][0])

    def _assert_reads_routine_names(self, sql: str) -> None:
        """The request card names both routines with ``routine.name``."""
        self.assertIn("ro.name AS routine_name", sql)
        self.assertIn("result_routine.name AS result_routine_name", sql)
        # And the program of the routine to adjust, for the card.
        self.assertIn("wp.name AS program_name", sql)
        self.assertNotIn("Rutina #", sql)

    async def test_save_result_persists_and_returns(self) -> None:
        result = AdjustmentResult(
            id_request=7,
            id_trainer_resolver=401,
            adjustment_description="Press militar en lugar de press banca",
            response_date=date(2026, 3, 15),
            id_routine_resulting=202,
        )
        self.connection._responses.append(
            {
                "id_request": 7,
                "response_date": date(2026, 3, 15),
                "adjustment_description": "Press militar en lugar de press banca",
                "id_routine_resulting": 202,
                "id_trainer_resolver": 401,
            }
        )

        saved = await self.repository.save_result(result)

        self.assertEqual(7, saved.id_request)
        self.assertEqual(401, saved.id_trainer_resolver)
        self.assertEqual(202, saved.id_routine_resulting)
        self.assertEqual(1, len(self.connection.calls))
        self.assertIn("adjustment_result", self.connection.calls[0][0])


if __name__ == "__main__":
    unittest.main()
