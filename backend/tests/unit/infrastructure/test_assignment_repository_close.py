"""SQL-adapter coverage for closing an active routine assignment."""

from __future__ import annotations

import unittest
from datetime import date

from app.infrastructure.persistence.repositories.assignment_repository_sql import (
    AssignmentRepositorySql,
)


class FakeCursor:
    def __init__(self, row) -> None:
        self.row = row

    async def fetchone(self):
        return self.row


class FakeConnection:
    def __init__(self, row) -> None:
        self.row = row
        self.call = None

    async def execute(self, sql, params):
        self.call = (sql, params)
        return FakeCursor(self.row)


class FakeTransactionManager:
    def __init__(self, connection) -> None:
        self._connection = connection

    def connection(self):
        return self._connection


class AssignmentRepositoryCloseTests(unittest.IsolatedAsyncioTestCase):
    async def test_close_shortens_a_future_end_date_to_today(self) -> None:
        today = date(2026, 12, 15)
        row = {
            "id_assignment": 4,
            "id_routine": 5,
            "id_client": 3,
            "assignment_date": date(2026, 1, 1),
            "end_date": today,
        }
        connection = FakeConnection(row)
        repository = AssignmentRepositorySql(FakeTransactionManager(connection))

        closed = await repository.close_assignment(4, today)

        self.assertEqual(closed.end_date, today)
        sql, params = connection.call
        self.assertIn("fecha_fin IS NULL OR fecha_fin - closed_by_adjustment::int >= %s", sql)
        self.assertEqual(params, (today, 4, today, today))


if __name__ == "__main__":
    unittest.main()
