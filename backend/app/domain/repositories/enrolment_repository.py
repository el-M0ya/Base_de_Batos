"""Persistence contract for client enrollments in workout programs."""

from __future__ import annotations

from abc import ABC, abstractmethod
from datetime import date
from typing import Optional

from app.domain.entities.enrolment import Enrolment


class EnrolmentRepository(ABC):
    @abstractmethod
    async def client_exists(self, id_client: int) -> bool:
        """Return whether a client profile exists."""

    @abstractmethod
    async def workout_program_exists(self, id_workout_program: int) -> bool:
        """Return whether a workout program exists."""

    @abstractmethod
    async def get(self, id_client: int, id_workout_program: int) -> Enrolment | None:
        """Return an enrollment for a client/program pair."""

    @abstractmethod
    async def create(self, enrolment: Enrolment) -> Enrolment:
        """Persist and return an enrollment."""

    @abstractmethod
    async def list_for_client(self, id_client: int) -> list[Enrolment]:
        """Return all programs in which the client is enrolled."""

    @abstractmethod
    async def list(
        self,
        id_client: Optional[int] = None,
        id_workout_program: Optional[int] = None,
    ) -> list[Enrolment]:
        """Return all enrollments, optionally filtered by client or program."""

    @abstractmethod
    async def delete(
        self, id_client: int, id_workout_program: int
    ) -> bool:
        """Delete an enrollment. Return ``True`` if a row was removed."""

    @abstractmethod
    async def update(
        self,
        id_client: int,
        id_workout_program: int,
        enrollment_date: Optional[date] = None,
    ) -> Enrolment | None:
        """Update an enrollment's date. Return the updated entity or ``None``."""
