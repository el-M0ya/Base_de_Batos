"""Input and output DTOs for the routine adjustment workflow (E8-07)."""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date, datetime
from typing import Optional

from app.application.dto.actor import ActorDTO
from app.domain.entities.adjustment_request import RequestStatus
from app.domain.exceptions.domain_exceptions import InvalidDomainValue


def _ensure_positive_int(value: object, field_name: str) -> None:
    if not isinstance(value, int) or isinstance(value, bool) or value <= 0:
        raise InvalidDomainValue(field_name, value, "an integer greater than 0")


def _ensure_date(value: object, field_name: str) -> None:
    if not isinstance(value, date) or isinstance(value, datetime):
        raise InvalidDomainValue(field_name, value, "a date")


@dataclass(frozen=True)
class CreateAdjustmentRequestInputDTO:
    """Data required to request a routine adjustment from a trainer."""

    actor: ActorDTO
    id_routine: int
    id_trainer: int
    reason: str
    request_date: date = field(default_factory=date.today)

    def __post_init__(self) -> None:
        if not isinstance(self.actor, ActorDTO):
            raise InvalidDomainValue("actor", self.actor, "an ActorDTO instance")
        _ensure_positive_int(self.id_routine, "id_routine")
        _ensure_positive_int(self.id_trainer, "id_trainer")
        if not isinstance(self.reason, str) or not self.reason.strip():
            raise InvalidDomainValue("reason", self.reason, "a non-empty string")
        _ensure_date(self.request_date, "request_date")
        object.__setattr__(self, "reason", self.reason.strip())


@dataclass(frozen=True)
class CreateAdjustmentRequestOutputDTO:
    """Public representation of a persisted adjustment request."""

    id_request: int
    id_client: int
    id_routine: int
    id_trainer: int
    reason: str
    request_date: date
    status: RequestStatus


@dataclass(frozen=True)
class ResolveAdjustmentRequestInputDTO:
    """Data required to resolve an adjustment request with a result."""

    actor: ActorDTO
    id_request: int
    adjustment_description: str
    id_routine_resulting: Optional[int] = None
    response_date: date = field(default_factory=date.today)

    def __post_init__(self) -> None:
        if not isinstance(self.actor, ActorDTO):
            raise InvalidDomainValue("actor", self.actor, "an ActorDTO instance")
        _ensure_positive_int(self.id_request, "id_request")
        if not isinstance(self.adjustment_description, str) or not self.adjustment_description.strip():
            raise InvalidDomainValue(
                "adjustment_description", self.adjustment_description, "a non-empty string"
            )
        if self.id_routine_resulting is not None:
            _ensure_positive_int(self.id_routine_resulting, "id_routine_resulting")
        _ensure_date(self.response_date, "response_date")
        object.__setattr__(
            self, "adjustment_description", self.adjustment_description.strip()
        )


@dataclass(frozen=True)
class ResolveAdjustmentRequestOutputDTO:
    """Public representation of a persisted adjustment result."""

    id_request: int
    id_trainer_resolver: int
    adjustment_description: str
    response_date: date
    id_routine_resulting: Optional[int]
