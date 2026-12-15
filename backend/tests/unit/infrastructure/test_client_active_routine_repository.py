"""Unit tests for ``ClientActiveRoutineRepositorySql`` (issue E8-02).

Tests the read-only interface methods that raise ``NotImplementedError`` and
the optimized ``get_active_routine_for_client`` query using a mocked
transaction manager and connection.
"""

from __future__ import annotations

import unittest
from datetime import date
from decimal import Decimal
from typing import Optional
from unittest.mock import AsyncMock, MagicMock, patch

from psycopg.rows import dict_row

from app.application.exceptions import ResourceNotFound
from app.application.ports.transaction_manager import TransactionManager
from app.domain.entities.routine import RoutineStatus
from app.infrastructure.persistence.repositories.client_active_routine_repository_sql import (
    ClientActiveRoutineRepositorySql,
)


class _FakeConnection:
    """Mock of an async psycopg connection."""

    def __init__(self, rows: list[dict]) -> None:
        self._rows = rows
        self.execute = AsyncMock(return_value=self._cursor())

    def _cursor(self) -> MagicMock:
        cursor = MagicMock()
        cursor.fetchall = AsyncMock(return_value=self._rows)
        return cursor


class _FakeTransactionManager(TransactionManager):
    """Mock transaction manager yielding a fake connection."""

    def __init__(self, connection) -> None:
        self._connection = connection

    async def __aenter__(self) -> "_FakeTransactionManager":
        return self

    async def __aexit__(self, exc_type, exc_val, exc_tb) -> None:
        return None

    def connection(self):
        return self._connection


def _make_row(overrides: Optional[dict] = None) -> dict:
    row = {
        "id_routine": 101,
        "status": "PENDING_REVIEW",
        "creation_date": date(2026, 7, 1),
        "name": "Fuerza base 101",
        "id_workout_program": 201,
        "id_trainer_creator": 301,
        "id_client": 401,
        "id_routine_origin": None,
        "total_exercises": 1,
        "intensity_level": "HIGH",
        "cardio_ratio": Decimal("0.00"),
        "strength_ratio": Decimal("100.00"),
        "flexibility_ratio": Decimal("0.00"),
        "covered_muscle_group_ids": [4],
        "id_exercise": 1,
        "execution_order": 1,
        "sets": 3,
        "repetitions": 10,
        "rest_time_seconds": 60,
        "structure_json": {
            "blocks": [
                {
                    "block_type": "SET",
                    "order": 1,
                    "id_exercise": 1,
                    "sets": 3,
                    "repetitions": 10,
                    "rest_seconds": 60,
                }
            ]
        },
    }
    if overrides:
        row.update(overrides)
    return row


class ClientActiveRoutineRepositorySqlTests(unittest.IsolatedAsyncioTestCase):
    async def test_find_by_routine_and_client_raises_not_implemented(self) -> None:
        tm = _FakeTransactionManager(_FakeConnection([]))
        repo = ClientActiveRoutineRepositorySql(tm)
        with self.assertRaises(NotImplementedError):
            await repo.find_by_routine_and_client(1, 1)

    async def test_list_active_for_client_raises_not_implemented(self) -> None:
        tm = _FakeTransactionManager(_FakeConnection([]))
        repo = ClientActiveRoutineRepositorySql(tm)
        with self.assertRaises(NotImplementedError):
            await repo.list_active_for_client(1)

    async def test_save_raises_not_implemented(self) -> None:
        tm = _FakeTransactionManager(_FakeConnection([]))
        repo = ClientActiveRoutineRepositorySql(tm)
        with self.assertRaises(NotImplementedError):
            await repo.save(None)  # type: ignore[arg-type]

    async def test_get_active_routine_for_client_returns_none_when_no_rows(
        self,
    ) -> None:
        tm = _FakeTransactionManager(_FakeConnection([]))
        repo = ClientActiveRoutineRepositorySql(tm)
        result = await repo.get_active_routine_for_client(999)
        self.assertIsNone(result)

    async def test_get_active_routine_for_client_returns_complete_aggregate(
        self,
    ) -> None:
        row = _make_row()
        tm = _FakeTransactionManager(_FakeConnection([row]))
        repo = ClientActiveRoutineRepositorySql(tm)
        result = await repo.get_active_routine_for_client(401)

        self.assertIsNotNone(result)
        routine, parameters, composition, structure = result

        self.assertEqual(routine.id_routine, 101)
        self.assertEqual(routine.status, RoutineStatus.PENDING_REVIEW)
        self.assertEqual(routine.creation_date, date(2026, 7, 1))
        self.assertEqual(routine.name, "Fuerza base 101")
        self.assertEqual(routine.id_workout_program, 201)
        self.assertEqual(routine.id_trainer_creator, 301)

        self.assertEqual(parameters.total_exercises, 1)
        self.assertEqual(parameters.intensity_level, "HIGH")
        self.assertEqual(parameters.cardio_ratio, Decimal("0.00"))
        self.assertEqual(parameters.strength_ratio, Decimal("100.00"))
        self.assertEqual(parameters.flexibility_ratio, Decimal("0.00"))
        self.assertEqual(parameters.covered_muscle_group_ids, [4])

        self.assertEqual(len(composition), 1)
        self.assertEqual(composition[0]["id_exercise"], 1)
        self.assertEqual(composition[0]["sets"], 3)
        self.assertEqual(composition[0]["repetitions"], 10)

        structure_dict = structure.to_dict()
        self.assertIn("blocks", structure_dict)
        self.assertEqual(len(structure_dict["blocks"]), 1)
        self.assertEqual(structure_dict["blocks"][0]["block_type"], "SET")

    async def test_get_active_routine_for_client_uses_client_and_date(self) -> None:
        row = _make_row()
        tm = _FakeTransactionManager(_FakeConnection([row]))
        repo = ClientActiveRoutineRepositorySql(tm)
        await repo.get_active_routine_for_client(401, on_date=date(2026, 7, 2))

        call_args = tm._connection.execute.call_args
        self.assertIsNotNone(call_args)
        sql, params = call_args[0]
        self.assertIn("assignment a", sql)
        self.assertIn("routine r ON r.id_routine = a.id_routine", sql)
        self.assertIn("parameters_routine pr ON pr.id_routine = r.id_routine", sql)
        self.assertIn("contains", sql)
        self.assertIn("routine_structure", sql)
        self.assertEqual(params, (401, date(2026, 7, 2), date(2026, 7, 2)))

    async def test_get_active_routine_for_client_without_exercises(self) -> None:
        row = _make_row(
            {
                "id_exercise": None,
                "execution_order": None,
                "sets": None,
                "repetitions": None,
                "rest_time_seconds": None,
                "structure_json": {"blocks": []},
            }
        )
        tm = _FakeTransactionManager(_FakeConnection([row]))
        repo = ClientActiveRoutineRepositorySql(tm)
        result = await repo.get_active_routine_for_client(401)

        self.assertIsNotNone(result)
        routine, _parameters, composition, structure = result
        self.assertEqual(len(composition), 0)
        self.assertEqual(structure.blocks, [])

    async def test_connection_none_raises_runtime_error(self) -> None:
        tm = _FakeTransactionManager(None)
        repo = ClientActiveRoutineRepositorySql(tm)
        with self.assertRaises(RuntimeError):
            await repo.get_active_routine_for_client(401)


if __name__ == "__main__":
    unittest.main()
