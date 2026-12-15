"""Unit tests for FastAPI dependency providers in app.adapters.dependencies."""

from __future__ import annotations

import unittest
from unittest.mock import Mock

from app.adapters.dependencies import get_list_routine_validations_use_case
from app.application.use_cases.list_routine_validations import (
    ListRoutineValidationsUseCase,
)


class ListRoutineValidationsUseCaseProviderTests(unittest.IsolatedAsyncioTestCase):
    async def test_provider_returns_use_case_instance(self) -> None:
        routines = Mock()
        authorisations = Mock()

        generator = get_list_routine_validations_use_case(
            routines=routines, authorisations=authorisations
        )
        use_case = await generator.__anext__()

        self.assertIsInstance(use_case, ListRoutineValidationsUseCase)
        self.assertIs(use_case._routines, routines)
        self.assertIs(use_case._authorisations, authorisations)

        with self.assertRaises(StopAsyncIteration):
            await generator.__anext__()


if __name__ == "__main__":
    unittest.main()
