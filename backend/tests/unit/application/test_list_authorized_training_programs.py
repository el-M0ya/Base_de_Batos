"""Unit tests for authorized training program listing."""

from __future__ import annotations

import unittest
from datetime import date
from unittest.mock import AsyncMock

from app.application.dto.actor import ActorDTO, CapabilitiesDTO
from app.application.exceptions import PermissionDenied
from app.application.use_cases.list_authorized_training_programs import (
    ListAuthorizedTrainingProgramsUseCase,
)
from app.domain.entities.workout_program import WorkoutProgram
from app.domain.entities.authorisation import Authorisation
from app.domain.value_objects.user_role import UserRole
from app.infrastructure.persistence.repositories.workout_program_repository_sql import (
    WorkoutProgramRepositorySql,
)


class FakeCursor:
    def __init__(self, rows: list[dict]) -> None:
        self.rows = rows

    async def fetchall(self) -> list[dict]:
        return self.rows


class FakeConnection:
    def __init__(self, rows: list[dict]) -> None:
        self.rows = rows
        self.query = ""
        self.parameters: tuple[object, ...] = ()

    async def execute(self, query: str, parameters: tuple[object, ...]):
        self.query = query
        self.parameters = parameters
        return FakeCursor(self.rows)


class FakeTransactionManager:
    def __init__(self, connection: FakeConnection) -> None:
        self._connection = connection

    def connection(self) -> FakeConnection:
        return self._connection


class AuthorizedProgramRepositoryTests(unittest.IsolatedAsyncioTestCase):
    async def test_query_filters_active_authorizations_and_maps_only_programs(self) -> None:
        on_date = date(2026, 12, 1)
        connection = FakeConnection(
            [
                {
                    "id_workout_program": 12,
                    "name": "Movilidad",
                    "objective": "Flexibilidad",
                },
                {
                    "id_workout_program": 7,
                    "name": "Fuerza",
                    "objective": "Fuerza",
                },
            ]
        )
        repository = WorkoutProgramRepositorySql(FakeTransactionManager(connection))

        programs = await repository.list_authorized(42, on_date)

        self.assertEqual(
            [(program.id_workout_program, program.name) for program in programs],
            [(12, "Movilidad"), (7, "Fuerza")],
        )
        query = " ".join(connection.query.lower().split())
        self.assertIn("a.start_date <= %s", query)
        self.assertIn("(a.end_date is null or a.end_date >= %s)", query)
        self.assertIn("(a.can_generate = true or a.can_validate = true)", query)
        self.assertEqual(connection.parameters, (42, on_date, on_date))


class ListAuthorizedTrainingProgramsUseCaseTests(unittest.IsolatedAsyncioTestCase):
    async def test_trainer_with_validation_only_capability_can_list_authorized_programs(self) -> None:
        program = WorkoutProgram(
            "Fuerza",
            "Desarrollo de fuerza",
            id_workout_program=7,
        )
        repository = AsyncMock()
        repository.list_authorized.return_value = [program]
        repository.get_authorisation.return_value = Authorisation(
            id_trainer=42,
            id_workout_program=7,
            can_generate=False,
            can_validate=True,
            start_date=date(2020, 1, 1),
        )
        use_case = ListAuthorizedTrainingProgramsUseCase(repository)
        trainer = ActorDTO(
            id_user=42,
            role=UserRole.TRAINER,
            capabilities=CapabilitiesDTO(can_validate=True),
        )

        result = await use_case.execute(trainer)

        self.assertEqual(
            [
                (item.id_workout_program, item.name, item.can_generate, item.can_validate)
                for item in result
            ],
            [(7, "Fuerza", False, True)],
        )
        repository.list_authorized.assert_awaited_once_with(42, date.today())
        repository.get_authorisation.assert_awaited_once_with(42, 7)

    async def test_generate_only_authorization_exposes_generate_flag(self) -> None:
        program = WorkoutProgram("Fuerza", "Desarrollo de fuerza", id_workout_program=7)
        repository = AsyncMock()
        repository.list_authorized.return_value = [program]
        repository.get_authorisation.return_value = Authorisation(
            id_trainer=42,
            id_workout_program=7,
            can_generate=True,
            can_validate=False,
            start_date=date(2020, 1, 1),
        )
        use_case = ListAuthorizedTrainingProgramsUseCase(repository)
        trainer = ActorDTO(id_user=42, role=UserRole.TRAINER)

        result = await use_case.execute(trainer)

        self.assertEqual(
            [(item.id_workout_program, item.can_generate, item.can_validate) for item in result],
            [(7, True, False)],
        )

    async def test_both_permissions_authorization_exposes_both_flags(self) -> None:
        program = WorkoutProgram("Fuerza", "Desarrollo de fuerza", id_workout_program=7)
        repository = AsyncMock()
        repository.list_authorized.return_value = [program]
        repository.get_authorisation.return_value = Authorisation(
            id_trainer=42,
            id_workout_program=7,
            can_generate=True,
            can_validate=True,
            start_date=date(2020, 1, 1),
        )
        use_case = ListAuthorizedTrainingProgramsUseCase(repository)
        trainer = ActorDTO(id_user=42, role=UserRole.TRAINER)

        result = await use_case.execute(trainer)

        self.assertEqual(
            [(item.id_workout_program, item.can_generate, item.can_validate) for item in result],
            [(7, True, True)],
        )

    async def test_non_trainer_is_denied_without_querying_programs(self) -> None:
        repository = AsyncMock()
        use_case = ListAuthorizedTrainingProgramsUseCase(repository)
        client = ActorDTO(id_user=8, role=UserRole.CLIENT)

        with self.assertRaises(PermissionDenied):
            await use_case.execute(client)

        repository.list_authorized.assert_not_awaited()

    async def test_program_without_active_authorization_is_excluded(self) -> None:
        program = WorkoutProgram("Fuerza", "Desarrollo de fuerza", id_workout_program=7)
        repository = AsyncMock()
        repository.list_authorized.return_value = [program]
        # Authorization exists but is not active on today (expired).
        repository.get_authorisation.return_value = Authorisation(
            id_trainer=42,
            id_workout_program=7,
            can_generate=True,
            can_validate=False,
            start_date=date(2020, 1, 1),
            end_date=date(2020, 12, 31),
        )
        use_case = ListAuthorizedTrainingProgramsUseCase(repository)
        trainer = ActorDTO(id_user=42, role=UserRole.TRAINER)

        result = await use_case.execute(trainer)

        self.assertEqual(result, [])
