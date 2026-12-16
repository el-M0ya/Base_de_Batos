"""Unit tests for enrolment use cases (issue #198, updated for trainer/admin access)."""

from __future__ import annotations

import asyncio
import unittest
from datetime import date

from app.application.dto.actor import ActorDTO
from app.application.dto.enrolment_dto import CreateEnrolmentInputDTO, EnrolmentOutputDTO
from app.application.exceptions import PermissionDenied, ResourceNotFound
from app.application.use_cases.create_enrolment import CreateEnrolmentUseCase
from app.application.use_cases.list_client_enrolments import ListClientEnrolmentsUseCase
from app.application.use_cases.list_enrolments import ListEnrolmentsUseCase
from app.application.use_cases.update_enrolment import UpdateEnrolmentUseCase
from app.domain.entities.authorisation import Authorisation
from app.domain.entities.enrolment import Enrolment
from app.domain.repositories.authorisation_repository import AuthorisationRepository
from app.domain.repositories.enrolment_repository import EnrolmentRepository
from app.domain.value_objects.user_role import UserRole


class InMemoryAuthorisationRepository(AuthorisationRepository):
    def __init__(self, items: list[Authorisation] | None = None) -> None:
        self.items = list(items or [])

    async def create(self, authorisation: Authorisation) -> Authorisation:
        self.items.append(authorisation)
        return authorisation

    async def get(self, id_trainer: int, id_workout_program: int) -> Authorisation | None:
        for item in self.items:
            if item.id_trainer == id_trainer and item.id_workout_program == id_workout_program:
                return item
        return None

    async def list(self, id_trainer: int | None = None, id_workout_program: int | None = None) -> list[Authorisation]:
        result = []
        for item in self.items:
            if id_trainer is not None and item.id_trainer != id_trainer:
                continue
            if id_workout_program is not None and item.id_workout_program != id_workout_program:
                continue
            result.append(item)
        return result

    async def update(self, authorisation: Authorisation) -> Authorisation | None:
        for idx, item in enumerate(self.items):
            if item.id_trainer == authorisation.id_trainer and item.id_workout_program == authorisation.id_workout_program:
                self.items[idx] = authorisation
                return authorisation
        return None

    async def delete(self, id_trainer: int, id_workout_program: int) -> bool:
        before = len(self.items)
        self.items = [i for i in self.items if not (i.id_trainer == id_trainer and i.id_workout_program == id_workout_program)]
        return len(self.items) != before


class InMemoryEnrolmentRepository(EnrolmentRepository):
    def __init__(self, enrolments: list[Enrolment] | None = None, *, clients: set[int] | None = None, programs: set[int] | None = None) -> None:
        self._data: dict[tuple[int, int], Enrolment] = {}
        self._clients = set(clients or [])
        self._programs = set(programs or [])
        for enrolment in enrolments or []:
            self._data[(enrolment.id_client, enrolment.id_workout_program)] = enrolment
            self._clients.add(enrolment.id_client)
            self._programs.add(enrolment.id_workout_program)

    async def client_exists(self, id_client: int) -> bool:
        return id_client in self._clients

    async def workout_program_exists(self, id_workout_program: int) -> bool:
        return id_workout_program in self._programs

    async def get(self, id_client: int, id_workout_program: int) -> Enrolment | None:
        return self._data.get((id_client, id_workout_program))

    async def create(self, enrolment: Enrolment) -> Enrolment:
        self._data[(enrolment.id_client, enrolment.id_workout_program)] = enrolment
        return enrolment

    async def list_for_client(self, id_client: int) -> list[Enrolment]:
        return await self.list(id_client=id_client)

    async def list(self, id_client: int | None = None, id_workout_program: int | None = None) -> list[Enrolment]:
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

    async def update(self, id_client: int, id_workout_program: int, enrollment_date: date | None = None) -> Enrolment | None:
        key = (id_client, id_workout_program)
        if key not in self._data:
            return None
        current = self._data[key]
        updated = Enrolment(id_client=current.id_client, id_workout_program=current.id_workout_program, enrollment_date=enrollment_date or current.enrollment_date)
        self._data[key] = updated
        return updated


ADMIN = ActorDTO(id_user=1, role=UserRole.ADMIN)
TRAINER = ActorDTO(id_user=2, role=UserRole.TRAINER)
OTHER_TRAINER = ActorDTO(id_user=3, role=UserRole.TRAINER)
CLIENT = ActorDTO(id_user=99, role=UserRole.CLIENT)


class ListEnrolmentsUseCaseTests(unittest.TestCase):
    def setUp(self) -> None:
        self.repo = InMemoryEnrolmentRepository(
            [
                Enrolment(id_client=1, id_workout_program=10, enrollment_date=date(2026, 1, 5)),
                Enrolment(id_client=1, id_workout_program=20, enrollment_date=date(2026, 2, 5)),
                Enrolment(id_client=2, id_workout_program=10, enrollment_date=date(2026, 3, 5)),
            ]
        )
        self.auth = InMemoryAuthorisationRepository([
            Authorisation(id_trainer=2, id_workout_program=10, can_generate=True, can_validate=False, start_date=date(2020, 1, 1)),
        ])
        self.use_case = ListEnrolmentsUseCase(self.repo, self.auth)

    def test_admin_lists_all(self) -> None:
        result = asyncio.run(self.use_case.execute(actor=ADMIN))
        self.assertEqual(len(result), 3)

    def test_trainer_lists_only_authorized_programs(self) -> None:
        result = asyncio.run(self.use_case.execute(actor=TRAINER))
        self.assertEqual({(r.id_client, r.id_workout_program) for r in result}, {(1, 10), (2, 10)})

    def test_filter_by_client_and_program(self) -> None:
        result = asyncio.run(self.use_case.execute(actor=ADMIN, id_client=1, id_workout_program=10))
        self.assertEqual(len(result), 1)
        self.assertEqual(result[0].id_client, 1)

    def test_trainer_filter_other_program_denied(self) -> None:
        with self.assertRaises(PermissionDenied):
            asyncio.run(self.use_case.execute(actor=TRAINER, id_workout_program=20))

    def test_client_denied(self) -> None:
        with self.assertRaises(PermissionDenied):
            asyncio.run(self.use_case.execute(actor=CLIENT))


class ListClientEnrolmentsUseCaseTests(unittest.TestCase):
    def setUp(self) -> None:
        self.repo = InMemoryEnrolmentRepository(
            [
                Enrolment(id_client=1, id_workout_program=10, enrollment_date=date(2026, 1, 5)),
                Enrolment(id_client=1, id_workout_program=20, enrollment_date=date(2026, 2, 5)),
            ],
            clients={1},
            programs={10, 20},
        )
        self.auth = InMemoryAuthorisationRepository([
            Authorisation(id_trainer=2, id_workout_program=10, can_validate=True, can_generate=False, start_date=date(2020, 1, 1)),
        ])

    def test_trainer_sees_only_authorized_programs(self) -> None:
        use_case = ListClientEnrolmentsUseCase(self.repo, self.auth)
        result = asyncio.run(use_case.execute(actor=TRAINER, id_client=1))
        self.assertEqual([r.id_workout_program for r in result], [10])

    def test_client_role_denied(self) -> None:
        use_case = ListClientEnrolmentsUseCase(self.repo, self.auth)
        with self.assertRaises(PermissionDenied):
            asyncio.run(use_case.execute(actor=CLIENT, id_client=1))


class UpdateEnrolmentUseCaseTests(unittest.TestCase):
    def setUp(self) -> None:
        self.repo = InMemoryEnrolmentRepository(
            [Enrolment(id_client=1, id_workout_program=10, enrollment_date=date(2026, 1, 5))],
            clients={1}, programs={10},
        )
        self.auth = InMemoryAuthorisationRepository([
            Authorisation(id_trainer=2, id_workout_program=10, can_generate=True, can_validate=False, start_date=date(2020, 1, 1)),
        ])
        self.use_case = UpdateEnrolmentUseCase(self.repo, self.auth)

    def test_admin_update_enrolment_date(self) -> None:
        result = asyncio.run(self.use_case.execute(actor=ADMIN, id_client=1, id_workout_program=10, enrollment_date=date(2026, 6, 1)))
        self.assertEqual(result.enrollment_date, date(2026, 6, 1))

    def test_trainer_authorized_can_update(self) -> None:
        result = asyncio.run(self.use_case.execute(actor=TRAINER, id_client=1, id_workout_program=10, enrollment_date=date(2026, 6, 2)))
        self.assertEqual(result.enrollment_date, date(2026, 6, 2))

    def test_trainer_unauthorized_denied(self) -> None:
        with self.assertRaises(PermissionDenied):
            asyncio.run(self.use_case.execute(actor=OTHER_TRAINER, id_client=1, id_workout_program=10, enrollment_date=date(2026, 6, 2)))

    def test_update_nonexistent_raises(self) -> None:
        with self.assertRaises(ResourceNotFound):
            asyncio.run(self.use_case.execute(actor=ADMIN, id_client=999, id_workout_program=999, enrollment_date=date(2026, 6, 1)))


class CreateEnrolmentUseCaseTests(unittest.TestCase):
    def setUp(self) -> None:
        self.repo = InMemoryEnrolmentRepository([], clients={1}, programs={10, 20})
        self.auth = InMemoryAuthorisationRepository([
            Authorisation(id_trainer=2, id_workout_program=10, can_generate=True, can_validate=False, start_date=date(2020, 1, 1)),
        ])
        self.use_case = CreateEnrolmentUseCase(self.repo, self.auth)

    def test_admin_can_create(self) -> None:
        result = asyncio.run(self.use_case.execute(CreateEnrolmentInputDTO(actor=ADMIN, id_client=1, id_workout_program=20, enrollment_date=date(2026, 1, 1))))
        self.assertEqual(result.id_workout_program, 20)

    def test_authorized_trainer_can_create(self) -> None:
        result = asyncio.run(self.use_case.execute(CreateEnrolmentInputDTO(actor=TRAINER, id_client=1, id_workout_program=10, enrollment_date=date(2026, 1, 1))))
        self.assertEqual(result.id_workout_program, 10)

    def test_unauthorized_trainer_denied(self) -> None:
        with self.assertRaises(PermissionDenied):
            asyncio.run(self.use_case.execute(CreateEnrolmentInputDTO(actor=TRAINER, id_client=1, id_workout_program=20, enrollment_date=date(2026, 1, 1))))


if __name__ == "__main__":
    unittest.main()
