"""Unit tests for ListPendingReviewsUseCase (RF-25).

The tests use in-memory repositories and the application/domain layers only.
No FastAPI, psycopg, or PostgreSQL module is imported.
"""

from __future__ import annotations

import pathlib
import sys
import unittest
from datetime import date

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

from fakes.in_memory_authorisation_repository import (
    InMemoryAuthorisationRepository,
)
from fakes.in_memory_routine_repository import InMemoryRoutineRepository

from app.application.dto.actor import ActorDTO, CapabilitiesDTO
from app.application.dto.routine_review_dto import ListPendingReviewsInputDTO
from app.application.exceptions import PermissionDenied
from app.application.use_cases.list_pending_reviews import ListPendingReviewsUseCase
from app.domain.entities.authorisation import Authorisation
from app.domain.entities.routine import Routine, RoutineStatus
from app.domain.value_objects.user_role import UserRole

TRAINER_ID = 10
PROGRAM_ID = 100
OTHER_PROGRAM_ID = 200
CREATION_DATE = date(2026, 1, 1)


def _routine(
    status: RoutineStatus = RoutineStatus.PENDING_REVIEW,
    id_workout_program: int = PROGRAM_ID,
    id_routine: int = 1,
    name: str = "Rutina pendiente",
    creation_date: date = CREATION_DATE,
) -> Routine:
    """Build a persisted routine header."""
    return Routine(
        id_workout_program=id_workout_program,
        id_trainer_creator=20,
        name=name,
        id_routine=id_routine,
        status=status,
        creation_date=creation_date,
    )


def _trainer(role: UserRole = UserRole.TRAINER) -> ActorDTO:
    """Build a trainer actor; the persisted grant remains authoritative."""
    return ActorDTO(
        id_user=TRAINER_ID,
        role=role,
        capabilities=CapabilitiesDTO(can_validate=True),
    )


def _authorisation(**overrides) -> Authorisation:
    """Build an active trainer-program authorisation with validation rights."""
    values = {
        "id_trainer": TRAINER_ID,
        "id_workout_program": PROGRAM_ID,
        "can_generate": False,
        "can_validate": True,
        # Start safely in the past so today's check passes.
        "start_date": date(2020, 1, 1),
        "end_date": None,
    }
    values.update(overrides)
    return Authorisation(**values)


class ListPendingReviewsUseCaseTests(unittest.IsolatedAsyncioTestCase):
    """Listing routines pending review for an authorised reviewer."""

    def setUp(self) -> None:
        self.routines = InMemoryRoutineRepository()
        self.authorisations = InMemoryAuthorisationRepository()
        self.use_case = ListPendingReviewsUseCase(
            self.routines, self.authorisations
        )

    async def _execute(self, actor: ActorDTO | None = None):
        return await self.use_case.execute(
            ListPendingReviewsInputDTO(actor=actor or _trainer())
        )

    async def test_trainer_with_active_can_validate_receives_pending_routines(
        self,
    ) -> None:
        """A jefe de sala with a vigente can_validate grant sees his program's
        PENDING_REVIEW routines only."""
        pending = _routine(status=RoutineStatus.PENDING_REVIEW, id_routine=1)
        approved = _routine(
            status=RoutineStatus.APPROVED, id_routine=2, name="Rutina aprobada"
        )
        other_program = _routine(
            status=RoutineStatus.PENDING_REVIEW,
            id_workout_program=OTHER_PROGRAM_ID,
            id_routine=3,
            name="Otro programa",
        )
        self.routines.routines = {
            pending.id_routine: pending,
            approved.id_routine: approved,
            other_program.id_routine: other_program,
        }
        self.authorisations = InMemoryAuthorisationRepository([_authorisation()])
        self.use_case = ListPendingReviewsUseCase(self.routines, self.authorisations)

        result = await self._execute()

        self.assertEqual(len(result), 1)
        self.assertEqual(result[0].id_routine, 1)
        self.assertEqual(result[0].status, RoutineStatus.PENDING_REVIEW.value)

    async def test_trainer_without_can_validate_receives_empty_list(
        self,
    ) -> None:
        """No can_validate grant means an empty list, never an error."""
        self.routines.routines = {
            1: _routine(status=RoutineStatus.PENDING_REVIEW, id_routine=1)
        }
        self.authorisations = InMemoryAuthorisationRepository(
            [_authorisation(can_generate=True, can_validate=False)]
        )
        self.use_case = ListPendingReviewsUseCase(self.routines, self.authorisations)

        result = await self._execute()

        self.assertEqual(result, ())

    async def test_trainer_with_expired_authorisation_receives_empty_list(
        self,
    ) -> None:
        """An authorisation not active on today yields an empty list."""
        self.routines.routines = {
            1: _routine(status=RoutineStatus.PENDING_REVIEW, id_routine=1)
        }
        self.authorisations = InMemoryAuthorisationRepository(
            [
                _authorisation(
                    start_date=date(2025, 1, 1),
                    end_date=date(2026, 1, 1),
                )
            ]
        )
        self.use_case = ListPendingReviewsUseCase(self.routines, self.authorisations)

        result = await self._execute()

        self.assertEqual(result, ())

    async def test_client_receives_permission_denied(self) -> None:
        client = ActorDTO(id_user=30, role=UserRole.CLIENT)

        with self.assertRaises(PermissionDenied):
            await self._execute(actor=client)

    async def test_admin_receives_permission_denied(self) -> None:
        admin = ActorDTO(id_user=1, role=UserRole.ADMIN)

        with self.assertRaises(PermissionDenied):
            await self._execute(actor=admin)

    async def test_rejected_and_draft_routines_do_not_appear(self) -> None:
        """Only PENDING_REVIEW routines are listed."""
        self.routines.routines = {
            1: _routine(status=RoutineStatus.PENDING_REVIEW, id_routine=1),
            2: _routine(
                status=RoutineStatus.REJECTED, id_routine=2, name="Rutina rechazada"
            ),
            3: _routine(
                status=RoutineStatus.DRAFT, id_routine=3, name="Borrador"
            ),
        }
        self.authorisations = InMemoryAuthorisationRepository([_authorisation()])
        self.use_case = ListPendingReviewsUseCase(self.routines, self.authorisations)

        result = await self._execute()

        self.assertEqual(len(result), 1)
        self.assertEqual(result[0].id_routine, 1)


if __name__ == "__main__":
    unittest.main()
