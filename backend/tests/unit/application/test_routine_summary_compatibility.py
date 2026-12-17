"""Regression coverage for routine lists with and without parameter projections."""
from datetime import date

import pytest

from app.application.dto.routine_dto import AdminRoutineSummaryDTO, RoutineSummaryDTO
from app.domain.entities.routine import Routine
from app.domain.exceptions.domain_exceptions import InvalidDomainValue


def summary_source(identifier: int | None) -> Routine:
    return Routine(
        id_routine=identifier, name="Fuerza", id_workout_program=1,
        id_trainer_creator=2, creation_date=date(2026, 1, 1),
    )


def test_missing_projection_does_not_break_summary_list():
    rows = [summary_source(i) for i in (34, 33, 35)]
    result = [AdminRoutineSummaryDTO.from_entity(row) for row in rows]
    assert [item.id_routine for item in result] == [34, 33, 35]
    assert result[0].parameters is None
    assert result[0].name == "Fuerza"
    assert RoutineSummaryDTO.from_entity(rows[0]).id_routine == 34


def test_unpersisted_routine_is_still_invalid():
    with pytest.raises(InvalidDomainValue):
        AdminRoutineSummaryDTO.from_entity(summary_source(None))
