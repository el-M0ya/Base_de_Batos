"""HTTP contract tests for admin routines and resubmission/history routes."""

from __future__ import annotations

import unittest
from datetime import date
from decimal import Decimal

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.adapters.dependencies import (
    get_current_actor,
    get_list_all_routines_use_case,
    get_list_my_routines_use_case,
    get_list_routine_validations_use_case,
    get_resubmit_routine_use_case,
)
from app.adapters.routers.routine_reviews import router as reviews_router
from app.adapters.routers.routines import router as routines_router
from app.application.dto.actor import ActorDTO
from app.application.use_cases.list_all_routines import ListAllRoutinesUseCase
from app.application.use_cases.list_my_routines import ListMyRoutinesUseCase
from app.application.use_cases.list_routine_validations import (
    ListRoutineValidationsUseCase,
)
from app.application.use_cases.resubmit_routine import ResubmitRoutineUseCase
from app.domain.entities.routine import Routine, RoutineStatus
from app.domain.entities.routine_parameters import IntensityLevel, RoutineParameters
from app.domain.entities.routine_structure import RoutineStructure
from app.domain.value_objects.user_role import UserRole
from tests.unit.application.fakes.in_memory_authorisation_repository import (
    InMemoryAuthorisationRepository,
)
from tests.unit.application.fakes.in_memory_routine_repository import (
    InMemoryRoutineRepository,
)

ROUTINE_ID = 5
CREATOR_ID = 2


class NewRoutineManagementApiTests(unittest.TestCase):
    def setUp(self) -> None:
        routine = Routine(
            id_routine=ROUTINE_ID,
            id_workout_program=10,
            id_trainer_creator=CREATOR_ID,
            status=RoutineStatus.REJECTED,
            creation_date=date.today(),
            parameters=RoutineParameters(
                id_routine=ROUTINE_ID,
                total_exercises=1,
                intensity_level=IntensityLevel.MEDIUM,
                cardio_ratio=Decimal("0"),
                strength_ratio=Decimal("100"),
            ),
            contains=[
                {
                    "id_exercise": 1,
                    "execution_order": 1,
                    "sets": 3,
                    "repetitions": 10,
                    "rest_time_seconds": 60,
                }
            ],
        )
        self.routines = InMemoryRoutineRepository(
            [(routine, RoutineStructure(id_routine=ROUTINE_ID))]
        )
        self.actor = ActorDTO(id_user=1, role=UserRole.ADMIN)
        self.app = FastAPI()
        self.app.include_router(routines_router, prefix="/api/v1")
        self.app.include_router(reviews_router, prefix="/api/v1")
        self.app.dependency_overrides[get_current_actor] = lambda: self.actor
        self.app.dependency_overrides[get_list_all_routines_use_case] = lambda: (
            ListAllRoutinesUseCase(self.routines)
        )
        self.app.dependency_overrides[get_list_my_routines_use_case] = lambda: (
            ListMyRoutinesUseCase(self.routines)
        )
        self.app.dependency_overrides[get_resubmit_routine_use_case] = lambda: (
            ResubmitRoutineUseCase(self.routines)
        )
        self.app.dependency_overrides[get_list_routine_validations_use_case] = lambda: (
            ListRoutineValidationsUseCase(
                self.routines, InMemoryAuthorisationRepository()
            )
        )
        self.client = TestClient(self.app)

    def tearDown(self) -> None:
        self.client.close()
        self.app.dependency_overrides.clear()

    def test_admin_routine_list_returns_parameter_summary(self) -> None:
        response = self.client.get("/api/v1/routines")

        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json()[0]["id_routine"], ROUTINE_ID)
        self.assertEqual(response.json()[0]["name"], "Rutina")
        self.assertEqual(response.json()[0]["parameters"]["intensity_level"], "MEDIUM")

    def test_admin_can_read_validation_history_without_authorisation(self) -> None:
        response = self.client.get(f"/api/v1/routines/{ROUTINE_ID}/validations")

        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json(), [])

    def test_creator_can_resubmit_rejected_routine(self) -> None:
        self.actor = ActorDTO(id_user=CREATOR_ID, role=UserRole.TRAINER)

        response = self.client.post(f"/api/v1/routines/{ROUTINE_ID}/resubmit", json={})

        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(
            response.json(),
            {"id_routine": ROUTINE_ID, "status": "PENDING_REVIEW"},
        )

    def test_non_creator_cannot_resubmit_routine(self) -> None:
        self.actor = ActorDTO(id_user=999, role=UserRole.TRAINER)

        response = self.client.post(f"/api/v1/routines/{ROUTINE_ID}/resubmit", json={})

        self.assertEqual(response.status_code, 403, response.text)


if __name__ == "__main__":
    unittest.main()
