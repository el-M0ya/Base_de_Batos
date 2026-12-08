"""Domain contract for retrieving a client's active routine."""

from __future__ import annotations

from datetime import date
from typing import Optional

from app.domain.entities.routine import Routine
from app.domain.entities.routine_parameters import RoutineParameters
from app.domain.entities.routine_structure import RoutineStructure


class ClientActiveRoutineRepository:
    """Read-only optimized repository for a client's active routine."""

    async def get_active_routine_for_client(
        self, id_client: int, on_date: Optional[date] = None
    ) -> Optional[tuple[Routine, RoutineParameters, tuple, RoutineStructure]]:
        """Return the client's active routine with parameters, composition
        and JSONB structure in one optimized query.

        Returns ``None`` when the client has no active assignment on
        ``on_date`` (today by default).
        """
        ...
