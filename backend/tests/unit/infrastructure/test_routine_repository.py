"""Unit tests for RoutineRepositorySql.get_complete using mocked connections."""

from __future__ import annotations

import unittest
from datetime import date

from app.domain.entities.routine_parameters import RoutineParameters
from app.infrastructure.persistence.repositories.routine_repository_sql import (
    RoutineRepositorySql,
)


class FakeCursor:
    def __init__(self, row, rows=None) -> None:
        self._row = row
        self._rows = rows if rows is not None else []

    async def fetchone(self):
        return self._row

    async def fetchall(self):
        return self._rows


class FakeConnection:
    def __init__(self, *responses) -> None:
        self._responses = list(responses)
        self.calls: list[tuple[str, tuple]] = []

    async def execute(self, sql, params):
        self.calls.append((sql, params))
        response = self._responses.pop(0)
        if isinstance(response, list):
            return FakeCursor(None, response)
        return FakeCursor(response)


class FakeTransactionManager:
    def __init__(self, connection) -> None:
        self._connection = connection

    def connection(self):
        return self._connection


_ROUTINE_ROW = {
    "id_routine": 1,
    "name": "Fuerza base",
    "status": "DRAFT",
    "creation_date": date(2026, 4, 1),
    "id_workout_program": 10,
    "id_trainer_creator": 7,
    "id_client": 3,
    "id_routine_origin": None,
}

_PARAMS_ROW = {
    "total_exercises": 5,
    "intensity_level": "HIGH",
    "cardio_ratio": "0.3",
    "strength_ratio": "0.5",
    "flexibility_ratio": "0.2",
    "covered_muscle_group_ids": [1, 2],
}

_CONTAINS_ROWS = [
    {
        "id_exercise": 1,
        "execution_order": 1,
        "sets": 3,
        "repetitions": 10,
        "rest_time_seconds": 90,
    },
    {
        "id_exercise": 2,
        "execution_order": 2,
        "sets": 4,
        "repetitions": 12,
        "rest_time_seconds": 60,
    },
]

_STRUCT_ROW = {"structure_json": "{}"}


class RoutineRepositorySqlGetCompleteTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self) -> None:
        self.connection = FakeConnection()
        self.repository = RoutineRepositorySql(
            FakeTransactionManager(self.connection)
        )

    async def test_get_complete_exposes_parameters_and_contains_publicly(self) -> None:
        self.connection._responses = [
            _ROUTINE_ROW,   # get_complete routine header
            _PARAMS_ROW,    # parameters
            _CONTAINS_ROWS, # contains (fetchall)
            _STRUCT_ROW,    # structure
        ]

        loaded = await self.repository.get_complete(1)
        self.assertIsNotNone(loaded)
        routine, _structure = loaded

        # Acceso público a parameters y contains (no a _parameters/_contains).
        self.assertIsInstance(routine.parameters, RoutineParameters)
        self.assertEqual(5, routine.parameters.total_exercises)
        self.assertIsInstance(routine.contains, list)
        self.assertEqual(2, len(routine.contains))

        # Cada dict de contains trae la clave rest_seconds (mapeada desde
        # rest_time_seconds de la fila SQL).
        self.assertEqual(90, routine.contains[0]["rest_seconds"])
        self.assertEqual(60, routine.contains[1]["rest_seconds"])
        self.assertEqual(1, routine.contains[0]["id_exercise"])
        self.assertEqual(2, routine.contains[1]["id_exercise"])

    async def test_get_complete_returns_none_when_routine_missing(self) -> None:
        self.connection._responses = [None]

        loaded = await self.repository.get_complete(999)
        self.assertIsNone(loaded)


if __name__ == "__main__":
    unittest.main()
