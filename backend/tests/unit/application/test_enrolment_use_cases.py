"""Unit tests for enrolment use cases (issue #198).

Uses an in-memory repository so no database is required.
"""

from __future__ import annotations

import os
import unittest
from datetime import date

from app.application.dto.enrolment_dto import EnrolmentOutputDTO
from app.application.exceptions import ResourceNotFound
from app.application.use_cases.list_enrolments import ListEnrolmentsUseCase
from app.application.use_cases.update_enrolment import UpdateEnrolmentUseCase
from app.domain.entities.enrolment import Enrolment
from app.domain.repositories.enrolment_repository import EnrolmentRepository


class RouterGuardTests(unittest.TestCase):
    """Tests that the enrolments router is protected by the admin guard."""

    def test_router_has_admin_guard(self) -> None:
        """The router must declare ``dependencies=[Depends(require_admin)]``."""
        router_path = os.path.join(
            os.path.dirname(__file__), "..", "..", "..", "app",
            "adapters", "routers", "enrolments.py",
        )
        with open(router_path, encoding="utf-8") as fh:
            content = fh.read()
        self.assertIn(
            "from app.adapters.dependencies import require_admin", content
        )
        self.assertIn(
            'dependencies=[Depends(require_admin)]', content
        )


class InMemoryEnrolmentRepository(EnrolmentRepository):
    """Dictionary-backed enrolment repository for unit tests."""

    def __init__(self, enrolments: list[Enrolment] | None = None) -> None:
        self._data: dict[tuple[int, int], Enrolment] = {}
        for enrolment in enrolments or []:
            self._data[(enrolment.id_client, enrolment.id_workout_program)] = (
                enrolment
            )

    async def client_exists(self, id_client: int) -> bool:
        return any(k[0] == id_client for k in self._data)

    async def workout_program_exists(self, id_workout_program: int) -> bool:
        return any(k[1] == id_workout_program for k in self._data)

    async def get(
        self, id_client: int, id_workout_program: int
    ) -> Enrolment | None:
        return self._data.get((id_client, id_workout_program))

    async def create(self, enrolment: Enrolment) -> Enrolment:
        key = (enrolment.id_client, enrolment.id_workout_program)
        if key in self._data:
            from app.application.exceptions import DuplicateResource

            raise DuplicateResource(
                "enrollment", "already enrolled", existing=enrolment
            )
        self._data[key] = enrolment
        return enrolment

    async def list_for_client(self, id_client: int) -> list[Enrolment]:
        return await self.list(id_client=id_client)

    async def list(
        self,
        id_client: int | None = None,
        id_workout_program: int | None = None,
    ) -> list[Enrolment]:
        result = []
        for (cid, pid), enrolment in self._data.items():
            if id_client is not None and cid != id_client:
                continue
            if id_workout_program is not None and pid != id_workout_program:
                continue
            result.append(enrolment)
        return result

    async def delete(self, id_client: int, id_workout_program: int) -> bool:
        key = (id_client, id_workout_program)
        if key in self._data:
            del self._data[key]
            return True
        return False

    async def update(
        self,
        id_client: int,
        id_workout_program: int,
        enrollment_date: date | None = None,
    ) -> Enrolment | None:
        key = (id_client, id_workout_program)
        if key not in self._data:
            return None
        current = self._data[key]
        updated = Enrolment(
            id_client=current.id_client,
            id_workout_program=current.id_workout_program,
            enrollment_date=enrollment_date or current.enrollment_date,
        )
        self._data[key] = updated
        return updated


class ListEnrolmentsUseCaseTests(unittest.TestCase):
    """Tests for :class:`ListEnrolmentsUseCase`."""

    def setUp(self) -> None:
        self.repo = InMemoryEnrolmentRepository(
            [
                Enrolment(id_client=1, id_workout_program=10,
                          enrollment_date=date(2026, 1, 5)),
                Enrolment(id_client=1, id_workout_program=20,
                          enrollment_date=date(2026, 2, 5)),
                Enrolment(id_client=2, id_workout_program=10,
                          enrollment_date=date(2026, 3, 5)),
            ]
        )
        self.use_case = ListEnrolmentsUseCase(self.repo)

    def test_list_all(self) -> None:
        import asyncio

        result = asyncio.run(self.use_case.execute())
        self.assertEqual(len(result), 3)

    def test_filter_by_client(self) -> None:
        import asyncio

        result = asyncio.run(self.use_case.execute(id_client=1))
        self.assertEqual(len(result), 2)
        self.assertTrue(all(r.id_client == 1 for r in result))

    def test_filter_by_program(self) -> None:
        import asyncio

        result = asyncio.run(self.use_case.execute(id_workout_program=10))
        self.assertEqual(len(result), 2)
        self.assertTrue(all(r.id_workout_program == 10 for r in result))

    def test_filter_by_client_and_program(self) -> None:
        import asyncio

        result = asyncio.run(
            self.use_case.execute(id_client=1, id_workout_program=10)
        )
        self.assertEqual(len(result), 1)
        self.assertEqual(result[0].id_client, 1)
        self.assertEqual(result[0].id_workout_program, 10)

    def test_list_returns_output_dto(self) -> None:
        import asyncio

        result = asyncio.run(self.use_case.execute(id_client=1))
        self.assertTrue(all(isinstance(r, EnrolmentOutputDTO) for r in result))


class UpdateEnrolmentUseCaseTests(unittest.TestCase):
    """Tests for :class:`UpdateEnrolmentUseCase`."""

    def setUp(self) -> None:
        self.repo = InMemoryEnrolmentRepository(
            [
                Enrolment(id_client=1, id_workout_program=10,
                          enrollment_date=date(2026, 1, 5)),
            ]
        )
        self.use_case = UpdateEnrolmentUseCase(self.repo)

    def test_update_enrolment_date(self) -> None:
        import asyncio

        result = asyncio.run(
            self.use_case.execute(
                id_client=1, id_workout_program=10,
                enrollment_date=date(2026, 6, 1),
            )
        )
        self.assertEqual(result.enrollment_date, date(2026, 6, 1))

    def test_update_nonexistent_raises(self) -> None:
        import asyncio

        with self.assertRaises(ResourceNotFound):
            asyncio.run(
                self.use_case.execute(
                    id_client=999, id_workout_program=999,
                    enrollment_date=date(2026, 6, 1),
                )
            )


if __name__ == "__main__":
    unittest.main()
