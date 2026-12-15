"""HTTP contract tests for the authorized training-program endpoint."""

from __future__ import annotations

import unittest
from datetime import date

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.adapters.dependencies import get_current_actor, get_workout_program_repository
from app.adapters.routers.training_programs import router as training_programs_router
from app.application.dto.actor import ActorDTO
from app.domain.entities.workout_program import WorkoutProgram
from app.domain.entities.authorisation import Authorisation
from app.domain.value_objects.user_role import UserRole


class FakeAuthorizedProgramRepository:
    async def list_authorized(self, id_trainer: int, on_date):
        if id_trainer != 42:
            return []
        return [
            WorkoutProgram(
                "Fuerza",
                "Desarrollo de fuerza",
                id_workout_program=7,
            )
        ]

    async def get_authorisation(self, id_trainer: int, id_workout_program: int):
        if id_trainer != 42 or id_workout_program != 7:
            return None
        return Authorisation(
            id_trainer=42,
            id_workout_program=7,
            can_generate=True,
            can_validate=False,
            start_date=date(2020, 1, 1),
        )


class AuthorizedTrainingProgramsApiTests(unittest.TestCase):
    def setUp(self) -> None:
        self.app = FastAPI()
        self.app.include_router(training_programs_router, prefix="/api/v1")
        self.client = TestClient(self.app)
        self.repository = FakeAuthorizedProgramRepository()
        self.app.dependency_overrides[get_workout_program_repository] = (
            lambda: self.repository
        )

    def tearDown(self) -> None:
        self.app.dependency_overrides.clear()

    def test_trainer_receives_only_minimal_authorized_program_fields(self) -> None:
        self.app.dependency_overrides[get_current_actor] = lambda: ActorDTO(
            id_user=42,
            role=UserRole.TRAINER,
        )

        response = self.client.get("/api/v1/training-programs/authorized")

        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(
            response.json(),
            [
                {
                    "id_workout_program": 7,
                    "name": "Fuerza",
                    "can_generate": True,
                    "can_validate": False,
                }
            ],
        )

    def test_non_trainer_is_forbidden(self) -> None:
        self.app.dependency_overrides[get_current_actor] = lambda: ActorDTO(
            id_user=8,
            role=UserRole.CLIENT,
        )

        response = self.client.get("/api/v1/training-programs/authorized")

        self.assertEqual(response.status_code, 403, response.text)
