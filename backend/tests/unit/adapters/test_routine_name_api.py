"""HTTP-level checks for the routine name requirement (issue #241).

Uses dependency overrides so the endpoint contract is verified without a live
database. Invalid names must fail as INVALID_INPUT before the use case runs.
"""

from __future__ import annotations

import unittest
from datetime import date
from decimal import Decimal

from fastapi.testclient import TestClient

from app.adapters.dependencies import (
    get_current_actor,
    get_generate_routine_use_case,
)
from app.application.dto.actor import ActorDTO
from app.application.dto.routine_generation_dto import GeneratedRoutineOutputDTO
from app.domain.entities.routine import Routine, RoutineStatus
from app.domain.entities.routine_parameters import RoutineParameters
from app.domain.entities.routine_structure import RoutineStructure
from app.domain.value_objects.user_role import UserRole
from app.main import app


class _StubGenerateRoutineUseCase:
    """Capture the application DTO and optionally return a fixed result."""

    def __init__(self, output: GeneratedRoutineOutputDTO | None = None) -> None:
        self.calls: list[object] = []
        self.output = output

    async def execute(self, request: object) -> GeneratedRoutineOutputDTO:
        self.calls.append(request)
        assert self.output is not None
        return self.output


def _output() -> GeneratedRoutineOutputDTO:
    routine = Routine(
        id_routine=1,
        id_workout_program=7,
        id_trainer_creator=3,
        name="Fuerza base",
        status=RoutineStatus.DRAFT,
        creation_date=date(2026, 5, 1),
    )
    parameters = RoutineParameters(
        id_routine=1,
        total_exercises=1,
        intensity_level="HIGH",
        cardio_ratio=Decimal("0.00"),
        strength_ratio=Decimal("100.00"),
        covered_muscle_group_ids=[1],
    )
    return GeneratedRoutineOutputDTO(
        routine=routine,
        parameters=parameters,
        composition=(),
        structure=RoutineStructure(id_routine=1, blocks=[]),
    )


def _payload() -> dict:
    return {
        "id_workout_program": 7,
        "strategy_name": "balanced",
        "total_exercises": 1,
        "target_intensity": "alto",
        "exercise_type_proportions": {"fuerza": 1.0},
        "generation_date": "2026-05-01",
    }


class RoutineNameApiTests(unittest.TestCase):
    def setUp(self) -> None:
        self.client = TestClient(app)
        self.use_case = _StubGenerateRoutineUseCase(_output())
        app.dependency_overrides[get_current_actor] = lambda: ActorDTO(
            id_user=3, role=UserRole.TRAINER
        )
        app.dependency_overrides[get_generate_routine_use_case] = (
            lambda: self.use_case
        )

    def tearDown(self) -> None:
        app.dependency_overrides.clear()

    def test_generation_requires_a_name_before_any_use_case_call(self) -> None:
        for name in (None, "", "   ", "x" * 101):
            with self.subTest(name=name):
                self.use_case.calls.clear()
                payload = _payload()
                if name is None:
                    payload.pop("name", None)
                else:
                    payload["name"] = name

                response = self.client.post("/api/v1/routines", json=payload)

                self.assertEqual(response.status_code, 422, response.text)
                self.assertEqual(response.json()["code"], "INVALID_INPUT")
                self.assertEqual(self.use_case.calls, [])

    def test_valid_name_is_trimmed_and_returned_in_the_response(self) -> None:
        payload = _payload()
        payload["name"] = "   Fuerza base   "

        response = self.client.post("/api/v1/routines", json=payload)

        self.assertEqual(response.status_code, 201, response.text)
        self.assertEqual(response.json()["name"], "Fuerza base")
        self.assertEqual(len(self.use_case.calls), 1)
        self.assertEqual(getattr(self.use_case.calls[0], "name"), "Fuerza base")


if __name__ == "__main__":
    unittest.main()
