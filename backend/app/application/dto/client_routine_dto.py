"""DTOs for client active-routine retrieval (issue E8-02).

The output DTO exposes a client's active routine together with its generation
parameters, exercise composition, and nested JSONB structure.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date
from typing import Optional

from app.application.dto.actor import ActorDTO
from app.domain.entities.routine import RoutineStatus
from app.domain.entities.routine_parameters import RoutineParameters
from app.domain.entities.routine_structure import RoutineStructure
from app.domain.exceptions.domain_exceptions import InvalidDomainValue


@dataclass(frozen=True)
class GetClientActiveRoutineInputDTO:
    """Data required to retrieve a client's active routine."""

    actor: ActorDTO
    id_client: int
    on_date: Optional[date] = None

    def __post_init__(self) -> None:
        from app.application.dto.muscle_group_dto import validate_actor, validate_positive_id

        validate_actor(self.actor)
        validate_positive_id("id_client", self.id_client)
        if self.on_date is not None and not isinstance(self.on_date, date):
            raise InvalidDomainValue("on_date", self.on_date, "a date")


@dataclass(frozen=True)
class ClientActiveRoutineOutputDTO:
    """Public representation of a client's active routine."""

    id_routine: int
    name: str
    id_workout_program: int
    id_trainer_creator: int
    creation_date: date
    status: str
    parameters: RoutineParameters
    composition: tuple
    structure: RoutineStructure
