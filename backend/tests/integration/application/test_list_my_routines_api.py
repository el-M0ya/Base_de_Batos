"""Integration tests for the creator-owned routine listing HTTP endpoint.

Covers router wiring, query-parameter validation, DTO mapping, and uniform
error responses with FastAPI's ``TestClient``. The application use case is
replaced by a recorded stub so these tests do not require PostgreSQL.
"""

from __future__ import annotations

import unittest
from datetime import date
from typing import Optional

from fastapi.testclient import TestClient

from app.adapters.dependencies import (
    get_current_actor,
    get_list_all_routines_use_case,
    get_list_my_routines_use_case,
)
from app.application.dto.actor import ActorDTO
from app.application.dto.routine_dto import RoutineSummaryDTO
from app.application.exceptions import PermissionDenied
from app.domain.entities.routine import RoutineStatus
from app.domain.value_objects.user_role import UserRole
from app.main import app

TRAINER_ID = 10
PROGRAM_ID = 123


class _RecordingUseCase:
    """Use-case stub that records the DTO and returns a fixed listing."""

    def __init__(
        self,
        result: tuple[RoutineSummaryDTO, ...] = (),
        error: Exception | None = None,
    ) -> None:
        self.result = result
        self.error = error
        self.input_dto: Optional[object] = None

    async def execute(self, input_dto):
        """Capture the input and apply the configured outcome."""
        self.input_dto = input_dto
        if self.error is not None:
            raise self.error
        return self.result


class ListMyRoutinesApiIntegrationTests(unittest.TestCase):
    """HTTP contract of ``GET /api/v1/routines?creator=me``."""

    def setUp(self) -> None:
        self.actor = ActorDTO(id_user=TRAINER_ID, role=UserRole.TRAINER)
        self.use_case = _RecordingUseCase()
        app.dependency_overrides[get_current_actor] = lambda: self.actor
        app.dependency_overrides[get_list_my_routines_use_case] = (
            lambda: self.use_case
        )
        app.dependency_overrides[get_list_all_routines_use_case] = lambda: None
        self.client = TestClient(app)

    def tearDown(self) -> None:
        app.dependency_overrides.clear()

    def test_lists_own_routines_with_optional_filters(self) -> None:
        self.use_case.result = (
            RoutineSummaryDTO(
                id_routine=7, name="Test",
                id_workout_program=PROGRAM_ID,
                id_trainer_creator=TRAINER_ID,
                creation_date=date(2026, 6, 1),
                status=RoutineStatus.REJECTED.value,
            ),
        )

        response = self.client.get(
            "/api/v1/routines",
            params={
                "creator": "me",
                "status": "REJECTED",
                "program_id": PROGRAM_ID,
            },
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json(),
            [
                {
                    "id_routine": 7, "name": "Test",
                    "id_workout_program": PROGRAM_ID,
                    "id_trainer_creator": TRAINER_ID,
                    "creation_date": "2026-06-01",
                    "status": "REJECTED",
                }
            ],
        )
        self.assertIsNotNone(self.use_case.input_dto)
        dto = self.use_case.input_dto
        self.assertEqual(dto.actor, self.actor)
        self.assertEqual(dto.status, RoutineStatus.REJECTED)
        self.assertEqual(dto.id_workout_program, PROGRAM_ID)

    def test_empty_listing_returns_empty_array(self) -> None:
        response = self.client.get("/api/v1/routines", params={"creator": "me"})

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), [])

    def test_creator_me_is_required(self) -> None:
        response = self.client.get("/api/v1/routines")

        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.json()["code"], "PERMISSION_DENIED")

    def test_invalid_status_is_rejected(self) -> None:
        response = self.client.get(
            "/api/v1/routines",
            params={"creator": "me", "status": "NOT_A_STATUS"},
        )

        self.assertEqual(response.status_code, 422)
        self.assertEqual(response.json()["code"], "VALIDATION_ERROR")

    def test_permission_denied_is_mapped_to_403(self) -> None:
        self.use_case.error = PermissionDenied("only trainers can list their own routines")

        response = self.client.get("/api/v1/routines", params={"creator": "me"})

        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.json()["code"], "PERMISSION_DENIED")


if __name__ == "__main__":
    unittest.main()
