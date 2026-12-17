"""HTTP contract tests for the frontend-facing adjustment workflow routes."""

from __future__ import annotations

import unittest
from datetime import date

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.adapters.dependencies import (
    get_adjustment_repository,
    get_create_adjustment_request_use_case,
    get_current_actor,
    get_resolve_adjustment_composition_use_case,
)
from app.adapters.routers.adjustment_workflow import router
from app.application.dto.actor import ActorDTO
from app.domain.entities.adjustment_request import AdjustmentRequest
from app.domain.entities.adjustment_request import RequestStatus
from app.application.dto.adjustment_dto import CreateAdjustmentRequestOutputDTO
from app.domain.value_objects.user_role import UserRole

CLIENT_ID = 3
TRAINER_ID = 2
REQUEST_ID = 7


class FakeAdjustmentRepository:
    def __init__(self) -> None:
        self.status = "PENDING"
        self.result = None

    async def list_workflow_requests(self, *, id_client=None, id_trainer=None):
        return []

    async def get_request_options(self, id_client: int):
        return {
            "routines": [{"id": 9, "name": "Rutina #9"}],
            "trainers": [{"id": TRAINER_ID, "name": "Trainer Two"}],
        }

    async def find_by_id(self, id_request: int):
        if id_request != REQUEST_ID:
            return None
        return AdjustmentRequest(
            id_request=REQUEST_ID,
            id_client=CLIENT_ID,
            id_routine=9,
            id_trainer=TRAINER_ID,
            reason="Adjust volume",
            request_date=date.today(),
        )

    async def get_original_composition(self, id_request: int):
        return [
            {
                "id_exercise": 11,
                "exercise_name": "Squat",
                "execution_order": 1,
                "sets": 3,
                "repetitions": 10,
                "rest_seconds": 60,
            }
        ]

    async def get_workflow_request(self, id_request: int):
        row = {
            "id_request": id_request,
            "id_client": CLIENT_ID,
            "client_name": "Client Three",
            "id_routine": 9,
            "routine_name": "Rutina #9",
            "id_workout_program": 4,
            "program_name": "Fuerza",
            "id_trainer": TRAINER_ID,
            "trainer_name": "Trainer Two",
            "reason": "Adjust volume",
            "request_date": date.today(),
            "status": self.status,
            "result_description": self.result["description"] if self.result else None,
            "result_response_date": date.today() if self.result else None,
            "result_resolver_id": TRAINER_ID if self.result else None,
            "result_resolver_name": "Trainer Two" if self.result else None,
            "result_routine_id": 10 if self.result else None,
            "result_routine_name": "Rutina #10" if self.result else None,
        }
        return row


class FakeCreateUseCase:
    async def execute(self, input_dto):
        return CreateAdjustmentRequestOutputDTO(
            id_request=REQUEST_ID,
            id_client=CLIENT_ID,
            id_routine=9,
            id_trainer=TRAINER_ID,
            reason=input_dto.reason,
            request_date=date.today(),
            status=RequestStatus.PENDING,
        )


class FakeResolveUseCase:
    def __init__(self, repository: FakeAdjustmentRepository) -> None:
        self.repository = repository
        self.received = None

    async def execute(self, **kwargs):
        self.received = kwargs
        self.repository.status = "RESOLVED"
        self.repository.result = {"description": kwargs["description"]}


class AdjustmentWorkflowApiTests(unittest.TestCase):
    def setUp(self) -> None:
        self.actor = ActorDTO(id_user=CLIENT_ID, role=UserRole.CLIENT)
        self.repository = FakeAdjustmentRepository()
        app = FastAPI()
        app.include_router(router, prefix="/api/v1")
        app.dependency_overrides[get_current_actor] = lambda: self.actor
        app.dependency_overrides[get_adjustment_repository] = lambda: (
            self.repository
        )
        self.resolve_use_case = FakeResolveUseCase(self.repository)
        app.dependency_overrides[get_create_adjustment_request_use_case] = lambda: (
            FakeCreateUseCase()
        )
        app.dependency_overrides[get_resolve_adjustment_composition_use_case] = lambda: (
            self.resolve_use_case
        )
        self.client = TestClient(app)

    def tearDown(self) -> None:
        self.client.close()

    def test_client_can_load_selectable_request_options(self) -> None:
        response = self.client.get(f"/api/v1/adjustment-requests/client/{CLIENT_ID}/options")

        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(
            response.json(),
            {
                "routines": [{"id": 9, "name": "Rutina #9"}],
                "trainers": [{"id": TRAINER_ID, "name": "Trainer Two"}],
            },
        )

    def test_client_cannot_load_another_clients_options(self) -> None:
        response = self.client.get("/api/v1/adjustment-requests/client/99/options")

        self.assertEqual(response.status_code, 403, response.text)

    def test_selected_trainer_can_load_original_composition(self) -> None:
        self.actor = ActorDTO(id_user=TRAINER_ID, role=UserRole.TRAINER)

        response = self.client.get(
            f"/api/v1/adjustment-requests/{REQUEST_ID}/original-composition"
        )

        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json()[0]["exercise_name"], "Squat")

    def test_unselected_trainer_cannot_load_original_composition(self) -> None:
        self.actor = ActorDTO(id_user=99, role=UserRole.TRAINER)

        response = self.client.get(
            f"/api/v1/adjustment-requests/{REQUEST_ID}/original-composition"
        )

        self.assertEqual(response.status_code, 403, response.text)

    def test_client_can_create_adjustment_request(self) -> None:
        response = self.client.post(
            "/api/v1/adjustment-requests",
            json={
                "id_client": CLIENT_ID,
                "id_routine": 9,
                "id_trainer": TRAINER_ID,
                "reason": "Adjust volume",
            },
        )

        self.assertEqual(response.status_code, 201, response.text)
        self.assertEqual(response.json()["id_request"], REQUEST_ID)
        self.assertEqual(response.json()["status"], "PENDING")
        self.assertEqual(response.json()["program_name"], "Fuerza")
        self.assertEqual(response.json()["id_workout_program"], 4)

    def test_selected_trainer_can_resolve_request_with_composition(self) -> None:
        self.actor = ActorDTO(id_user=TRAINER_ID, role=UserRole.TRAINER)
        composition = [
            {
                "id_exercise": 11,
                "execution_order": 1,
                "sets": 3,
                "repetitions": 8,
                "rest_seconds": 45,
            }
        ]

        response = self.client.post(
            f"/api/v1/adjustment-requests/{REQUEST_ID}/result",
            json={
                "id_trainer_resolver": TRAINER_ID,
                "adjustment_description": "Reduced repetitions.",
                "composition": composition,
            },
        )

        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json()["status"], "RESOLVED")
        self.assertEqual(
            response.json()["result"]["adjustment_description"],
            "Reduced repetitions.",
        )
        self.assertEqual(self.resolve_use_case.received["id_request"], REQUEST_ID)
        self.assertEqual(self.resolve_use_case.received["composition"], composition)


if __name__ == "__main__":
    unittest.main()
