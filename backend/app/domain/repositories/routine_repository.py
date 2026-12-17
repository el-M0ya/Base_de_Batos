"""Domain contract for routine persistence and validation history."""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Optional

from app.domain.entities.routine import Routine, RoutineStatus
from app.domain.entities.routine_structure import RoutineStructure
from app.domain.entities.routine_validation import RoutineValidation


class RoutineRepository(ABC):
    """Persistence operations for complete routines and validations."""

    @abstractmethod
    async def save(
        self, routine: Routine, structure: RoutineStructure
    ) -> Routine:
        """Persist a routine with its complete variable structure."""

    @abstractmethod
    async def get_complete(
        self, id_routine: int
    ) -> Optional[tuple[Routine, RoutineStructure]]:
        """Return a routine and its complete structure, or ``None``."""

    @abstractmethod
    async def list_by_program(self, id_workout_program: int) -> list[Routine]:
        """Return routines belonging to a workout program."""

    @abstractmethod
    async def list_by_creator(
        self,
        id_trainer: int,
        status: RoutineStatus | None = None,
        id_workout_program: int | None = None,
    ) -> list[Routine]:
        """Return routines created by a trainer, newest first.

        Every status is included unless a filter is supplied.
        """
    @abstractmethod
    async def list_all(
        self,
        *,
        id_workout_program: int | None = None,
        status: RoutineStatus | None = None,
    ) -> list[Routine]:
        """Return all routine summaries, newest first."""

    @abstractmethod
    async def resubmit_rejected(self, id_routine: int, id_trainer_creator: int) -> Routine:
        """Move a creator-owned rejected routine back to pending review."""

    @abstractmethod
    async def submit_draft(self, id_routine: int, id_trainer_creator: int) -> Routine:
        """Move a creator-owned draft routine to pending review, in place."""

    @abstractmethod
    async def save_validation(
        self, validation: RoutineValidation
    ) -> RoutineValidation:
        """Persist a routine validation and return the stored entity."""

    @abstractmethod
    async def list_validations(self, id_routine: int) -> list[RoutineValidation]:
        """Return the validation history of a routine."""

    @abstractmethod
    async def mark_replaced(
        self, id_routine: int, expected_status: RoutineStatus
    ) -> Routine:
        """Set a reviewed routine to REPLACED after its successor is persisted.

        Implementations must only update the status, preserving all validation
        history, and must require a linked successor in the same transaction.
        """

    @abstractmethod
    async def get_replacement_successor_id(self, id_routine: int) -> int | None:
        """Return the routine that replaced ``id_routine``, if any.

        Adjusted routines also point to their origin but belong to a client,
        so they are not replacement successors.
        """
