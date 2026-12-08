"""Unit tests for ``GetClientActiveRoutineUseCase`` (issue E8-02).

Uses an in-memory fake repository that implements
``get_active_routine_for_client``. Covers permissions (client vs admin),
missing assignments, and output mapping.
"""

from __future__ import annotations

import unittest
from datetime import date
from decimal import Decimal
from typing import Optional

from app.application.dto.actor import ActorDTO
from app.application.dto.client_routine_dto import (
    ClientActiveRoutineOutputDTO,
    GetClientActiveRoutineInputDTO,
)
from app.application.exceptions import PermissionDenied, ResourceNotFound
from app.application.use_cases.get_client_active_routine import (
    GetClientActiveRoutineUseCase,
)
from app.domain.entities.routine import Routine, RoutineStatus
from app.domain.entities.routine_parameters import (
    IntensityLevel as RoutineIntensityLevel,
    RoutineParameters,
)
from app.domain.entities.routine_structure import (
    BlockType,
    RoutineBlock,
    RoutineStructure,
)
from app.domain.value_objects.user_role import UserRole


class _FakeActiveRoutineRepository:
    """In-memory fake implementing ``get_active_routine_for_client``."""

    def __init__(
        self,
        routines: dict[int, tuple] | None = None,
        fail_on_lookup: bool = False,
    ) -> None:
        self._routines = dict(routines or {})
        self.fail_on_lookup = fail_on_lookup
        self.lookup_calls: list[tuple[int, Optional[date]]] = []

    async def get_active_routine_for_client(
        self, id_client: int, on_date: Optional[date] = None
    ) -> Optional[tuple]:
        self.lookup_calls.append((id_client, on_date))
        if self.fail_on_lookup:
            return None
        return self._routines.get(id_client)


def _make_routine_structure() -> RoutineStructure:
    block = RoutineBlock(
        block_type=BlockType.SET,
        order=1,
        id_exercise=1,
        sets=3,
        repetitions=10,
        rest_seconds=60,
    )
    return RoutineStructure(id_routine=101, blocks=[block])


def _make_routine() -> Routine:
    structure = _make_routine_structure()
    parameters = RoutineParameters(
        id_routine=101,
        total_exercises=1,
        intensity_level=RoutineIntensityLevel.HIGH,
        cardio_ratio=Decimal("0.00"),
        strength_ratio=Decimal("100.00"),
        flexibility_ratio=Decimal("0.00"),
        covered_muscle_group_ids=[4],
    )
    routine = Routine(
        id_workout_program=201,
        id_trainer_creator=301,
        id_routine=101,
        status=RoutineStatus.PENDING_REVIEW,
        creation_date=date(2026, 7, 1),
    )
    routine._parameters = parameters
    routine._contains = [
        {
            "id_exercise": 1,
            "execution_order": 1,
            "sets": 3,
            "repetitions": 10,
            "rest_seconds": 60,
        }
    ]
    return routine, parameters, (
        {
            "id_exercise": 1,
            "execution_order": 1,
            "sets": 3,
            "repetitions": 10,
            "rest_seconds": 60,
        },
    ), structure


class GetClientActiveRoutineUseCaseTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self) -> None:
        self.routine_data = _make_routine()
        self.client_id = 401
        self.admin_id = 501
        self.other_client_id = 402

    def _use_case(
        self,
        routines: dict[int, tuple] | None = None,
        fail_on_lookup: bool = False,
    ) -> GetClientActiveRoutineUseCase:
        repo = _FakeActiveRoutineRepository(
            routines or {self.client_id: self.routine_data},
            fail_on_lookup=fail_on_lookup,
        )
        return GetClientActiveRoutineUseCase(repo)

    def _client_actor(self) -> ActorDTO:
        return ActorDTO(id_user=self.client_id, role=UserRole.CLIENT)

    def _admin_actor(self) -> ActorDTO:
        return ActorDTO(id_user=self.admin_id, role=UserRole.ADMIN)

    def _other_client_actor(self) -> ActorDTO:
        return ActorDTO(id_user=self.other_client_id, role=UserRole.CLIENT)

    async def test_client_retrieves_own_active_routine(self) -> None:
        use_case = self._use_case()
        result = await use_case.execute(
            GetClientActiveRoutineInputDTO(
                actor=self._client_actor(),
                id_client=self.client_id,
            )
        )

        self.assertIsInstance(result, ClientActiveRoutineOutputDTO)
        self.assertEqual(result.id_routine, 101)
        self.assertEqual(result.id_workout_program, 201)
        self.assertEqual(result.id_trainer_creator, 301)
        self.assertEqual(result.creation_date, date(2026, 7, 1))
        self.assertEqual(result.status, "PENDING_REVIEW")
        self.assertEqual(result.parameters.total_exercises, 1)
        self.assertEqual(result.parameters.intensity_level, "HIGH")
        self.assertEqual(len(result.composition), 1)
        self.assertEqual(result.composition[0]["id_exercise"], 1)
        self.assertIn("blocks", result.structure.to_dict())

    async def test_admin_retrieves_any_client_active_routine(self) -> None:
        use_case = self._use_case()
        result = await use_case.execute(
            GetClientActiveRoutineInputDTO(
                actor=self._admin_actor(),
                id_client=self.client_id,
            )
        )
        self.assertEqual(result.id_routine, 101)

    async def test_client_cannot_retrieve_other_client_routine(self) -> None:
        use_case = self._use_case()
        with self.assertRaises(PermissionDenied) as raised:
            await use_case.execute(
                GetClientActiveRoutineInputDTO(
                    actor=self._client_actor(),
                    id_client=self.other_client_id,
                )
            )
        self.assertIn("own active routine", str(raised.exception))

    async def test_other_client_cannot_retrieve_routine(self) -> None:
        use_case = self._use_case()
        with self.assertRaises(PermissionDenied):
            await use_case.execute(
                GetClientActiveRoutineInputDTO(
                    actor=self._other_client_actor(),
                    id_client=self.client_id,
                )
            )

    async def test_client_without_assignment_returns_404(self) -> None:
        use_case = self._use_case(
            routines={}, fail_on_lookup=True
        )
        with self.assertRaises(ResourceNotFound) as raised:
            await use_case.execute(
                GetClientActiveRoutineInputDTO(
                    actor=self._client_actor(),
                    id_client=self.client_id,
                )
            )
        self.assertEqual("active routine", raised.exception.resource)

    async def test_lookup_forwards_client_and_date(self) -> None:
        repo = _FakeActiveRoutineRepository(
            {self.client_id: self.routine_data}
        )
        use_case = GetClientActiveRoutineUseCase(repo)
        on_date = date(2026, 7, 2)
        await use_case.execute(
            GetClientActiveRoutineInputDTO(
                actor=self._admin_actor(),
                id_client=self.client_id,
                on_date=on_date,
            )
        )
        self.assertEqual(repo.lookup_calls, [(self.client_id, on_date)])

    async def test_empty_composition_and_structure(self) -> None:
        """A routine with no exercises still returns a valid structure."""
        routine = Routine(
            id_workout_program=201,
            id_trainer_creator=301,
            id_routine=102,
            status=RoutineStatus.PENDING_REVIEW,
            creation_date=date(2026, 7, 1),
        )
        parameters = RoutineParameters(
            id_routine=102,
            total_exercises=1,
            intensity_level=RoutineIntensityLevel.MEDIUM,
            cardio_ratio=Decimal("0.00"),
            strength_ratio=Decimal("0.00"),
            flexibility_ratio=Decimal("0.00"),
            covered_muscle_group_ids=[],
        )
        routine._parameters = parameters
        routine._contains = []
        structure = RoutineStructure(id_routine=102)

        repo = _FakeActiveRoutineRepository(
            {self.client_id: (routine, parameters, (), structure)}
        )
        use_case = GetClientActiveRoutineUseCase(repo)
        result = await use_case.execute(
            GetClientActiveRoutineInputDTO(
                actor=self._admin_actor(),
                id_client=self.client_id,
            )
        )
        self.assertEqual(result.id_routine, 102)
        self.assertEqual(len(result.composition), 0)
        self.assertEqual(result.structure.blocks, [])


if __name__ == "__main__":
    unittest.main()
