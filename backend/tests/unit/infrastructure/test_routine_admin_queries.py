"""Mocked SQL-adapter tests for the new administrator routine operations."""

from __future__ import annotations

import unittest
from datetime import date
from decimal import Decimal

from app.domain.entities.routine import RoutineStatus
from app.infrastructure.persistence.repositories.routine_repository_sql import (
    RoutineRepositorySql,
)


class FakeCursor:
    def __init__(self, *, row=None, rows=None) -> None:
        self.row = row
        self.rows = rows or []

    async def fetchone(self):
        return self.row

    async def fetchall(self):
        return self.rows


class FakeConnection:
    def __init__(self, *cursors) -> None:
        self.cursors = list(cursors)
        self.calls = []

    async def execute(self, sql, params=None):
        self.calls.append((sql, params))
        return self.cursors.pop(0)


class FakeTransactionManager:
    def __init__(self, connection) -> None:
        self._connection = connection

    def connection(self):
        return self._connection


class RoutineAdminQueriesTests(unittest.IsolatedAsyncioTestCase):
    async def test_list_all_hydrates_routine_parameters_for_admin_screen(self) -> None:
        row = {
            "id_routine": 5,
            "name": "Rutina del test",
            "status": "APPROVED",
            "creation_date": date(2026, 1, 2),
            "id_workout_program": 10,
            "id_trainer_creator": 2,
            "id_client": 3,
            "id_routine_origin": None,
            "total_exercises": 2,
            "intensity_level": "MEDIUM",
            "cardio_ratio": Decimal("20"),
            "strength_ratio": Decimal("80"),
            "flexibility_ratio": Decimal("0"),
            "covered_muscle_group_ids": [1, 2],
        }
        connection = FakeConnection(FakeCursor(rows=[row]))
        repository = RoutineRepositorySql(FakeTransactionManager(connection))

        routines = await repository.list_all()

        self.assertEqual(len(routines), 1)
        self.assertEqual(routines[0].id_routine, 5)
        self.assertEqual(routines[0].status, RoutineStatus.APPROVED)
        self.assertEqual(routines[0].parameters.total_exercises, 2)
        self.assertEqual(routines[0].parameters.covered_muscle_group_ids, [1, 2])
        self.assertIn("JOIN parameters_routine", connection.calls[0][0])

    async def test_trainer_lists_include_parameters_when_present(self) -> None:
        base = {
            "name": "Rutina del test",
            "status": "APPROVED",
            "creation_date": date(2026, 1, 2),
            "id_workout_program": 10,
            "id_trainer_creator": 2,
            "id_client": None,
            "id_routine_origin": None,
        }
        with_parameters = {
            **base,
            "id_routine": 5,
            "total_exercises": 6,
            "intensity_level": "HIGH",
            "cardio_ratio": Decimal("20"),
            "strength_ratio": Decimal("60"),
            "flexibility_ratio": Decimal("20"),
            "covered_muscle_group_ids": [1],
        }
        without_parameters = {
            **base,
            "id_routine": 6,
            "total_exercises": None,
            "intensity_level": None,
            "cardio_ratio": None,
            "strength_ratio": None,
            "flexibility_ratio": None,
            "covered_muscle_group_ids": None,
        }
        connection = FakeConnection(
            FakeCursor(rows=[with_parameters, without_parameters]),
            FakeCursor(rows=[with_parameters]),
        )
        repository = RoutineRepositorySql(FakeTransactionManager(connection))

        by_creator = await repository.list_by_creator(2)
        by_program = await repository.list_by_program(10)

        self.assertEqual(by_creator[0].parameters.total_exercises, 6)
        self.assertIsNone(by_creator[1].parameters)
        self.assertEqual(by_program[0].parameters.total_exercises, 6)
        for sql, _params in connection.calls:
            self.assertIn("LEFT JOIN parameters_routine", sql)

    async def test_resubmit_updates_only_creator_owned_rejected_routine(self) -> None:
        row = {
            "id_routine": 5,
            "name": "Rutina del test",
            "status": "PENDING_REVIEW",
            "creation_date": date(2026, 1, 2),
            "id_workout_program": 10,
            "id_trainer_creator": 2,
            "id_client": None,
            "id_routine_origin": None,
        }
        connection = FakeConnection(FakeCursor(row=row))
        repository = RoutineRepositorySql(FakeTransactionManager(connection))

        routine = await repository.resubmit_rejected(5, 2)

        self.assertEqual(routine.status, RoutineStatus.PENDING_REVIEW)
        self.assertEqual(connection.calls[0][1], (5, 2, "REJECTED"))
        self.assertIn("UPDATE routine", connection.calls[0][0])

    async def test_submit_draft_updates_the_existing_draft(self) -> None:
        row = {
            "id_routine": 5,
            "name": "Rutina del test",
            "status": "PENDING_REVIEW",
            "creation_date": date(2026, 1, 2),
            "id_workout_program": 10,
            "id_trainer_creator": 2,
            "id_client": None,
            "id_routine_origin": None,
        }
        connection = FakeConnection(FakeCursor(row=row))
        repository = RoutineRepositorySql(FakeTransactionManager(connection))

        routine = await repository.submit_draft(5, 2)

        self.assertEqual(routine.id_routine, 5)
        self.assertEqual(routine.status, RoutineStatus.PENDING_REVIEW)
        self.assertEqual(connection.calls[0][1], (5, 2, "DRAFT"))
        self.assertIn("UPDATE routine", connection.calls[0][0])
        self.assertNotIn("INSERT", connection.calls[0][0])


    async def test_list_validations_reads_the_spanish_date_column(self) -> None:
        row = {
            "id_validation": 1,
            "id_routine": 5,
            "id_room_chief": 7,
            "fecha_validacion": date(2026, 1, 3),
            "decision": "REJECTED",
            "observaciones": "Más descanso",
        }
        connection = FakeConnection(FakeCursor(rows=[row]))
        repository = RoutineRepositorySql(FakeTransactionManager(connection))

        validations = await repository.list_validations(5)

        self.assertEqual(len(validations), 1)
        self.assertEqual(validations[0].validation_date, date(2026, 1, 3))
        self.assertEqual(validations[0].observations, "Más descanso")


if __name__ == "__main__":
    unittest.main()
