"""DTOs for program-scoped routine consultation."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date
from typing import Optional

from app.application.dto.actor import ActorDTO
from app.application.dto.muscle_group_dto import validate_actor, validate_positive_id
from app.domain.entities.routine import Routine, RoutineStatus
from app.domain.entities.routine_parameters import RoutineParameters
from app.domain.exceptions.domain_exceptions import InvalidDomainValue


@dataclass(frozen=True)
class ListRoutinesForTrainerInputDTO:
    """Input required to consult routines from another trainer."""

    actor: ActorDTO
    id_workout_program: int
    on_date: Optional[date] = None

    def __post_init__(self) -> None:
        if not isinstance(self.actor, ActorDTO):
            raise InvalidDomainValue("actor", self.actor, "an ActorDTO instance")
        if (
            not isinstance(self.id_workout_program, int)
            or isinstance(self.id_workout_program, bool)
            or self.id_workout_program <= 0
        ):
            raise InvalidDomainValue(
                "id_workout_program",
                self.id_workout_program,
                "an integer greater than 0",
            )
        if self.on_date is not None and not isinstance(self.on_date, date):
            raise InvalidDomainValue("on_date", self.on_date, "a date")


@dataclass(frozen=True)
class ListMyRoutinesInputDTO:
    """Filters supplied by a trainer who lists routines they created."""

    actor: ActorDTO
    status: Optional[RoutineStatus | str] = None
    id_workout_program: Optional[int] = None

    def __post_init__(self) -> None:
        """Validate the actor and optional filters."""
        validate_actor(self.actor)
        if self.id_workout_program is not None:
            validate_positive_id("id_workout_program", self.id_workout_program)
        if self.status is not None:
            try:
                object.__setattr__(self, "status", RoutineStatus(self.status))
            except ValueError as error:
                raise InvalidDomainValue(
                    "status",
                    self.status,
                    f"one of {[status.value for status in RoutineStatus]}",
                ) from error


@dataclass(frozen=True)
class RoutineSummaryDTO:
    """Routine metadata exposed by the consultation query."""

    id_routine: int
    name: str
    id_workout_program: int
    id_trainer_creator: int
    creation_date: date
    status: str

    @classmethod
    def from_entity(cls, routine: Routine) -> "RoutineSummaryDTO":
        if routine.id_routine is None:
            raise InvalidDomainValue(
                "id_routine", routine.id_routine, "a persisted routine"
            )
        return cls(
            id_routine=routine.id_routine,
            name=routine.name,
            id_workout_program=routine.id_workout_program,
            id_trainer_creator=routine.id_trainer_creator,
            creation_date=routine.creation_date,
            status=routine.status.value,
        )


@dataclass(frozen=True)
class AdminRoutineParametersDTO:
    total_exercises: int
    intensity_level: str
    cardio_ratio: str
    strength_ratio: str
    flexibility_ratio: str


@dataclass(frozen=True)
class AdminRoutineSummaryDTO:
    """Routine list shape consumed by the administrator assignment screen."""

    id_routine: int
    name: str
    id_workout_program: int
    id_trainer_creator: int
    creation_date: date
    status: str
    parameters: AdminRoutineParametersDTO

    @classmethod
    def from_entity(cls, routine: Routine) -> "AdminRoutineSummaryDTO":
        if routine.id_routine is None or routine.parameters is None:
            raise InvalidDomainValue(
                "routine", routine.id_routine, "a persisted routine with parameters"
            )
        parameters: RoutineParameters = routine.parameters
        return cls(
            id_routine=routine.id_routine,
            name=routine.name,
            id_workout_program=routine.id_workout_program,
            id_trainer_creator=routine.id_trainer_creator,
            creation_date=routine.creation_date,
            status=routine.status.value,
            parameters=AdminRoutineParametersDTO(
                total_exercises=parameters.total_exercises,
                intensity_level=parameters.intensity_level.value,
                cardio_ratio=str(parameters.cardio_ratio),
                strength_ratio=str(parameters.strength_ratio),
                flexibility_ratio=str(parameters.flexibility_ratio),
            ),
        )
