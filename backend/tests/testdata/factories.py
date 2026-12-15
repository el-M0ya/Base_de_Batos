"""Factories for generating dataset variations and edge cases.

This module provides factory functions to create specific test scenarios,
edge cases, and constraint-violating data for testing business rules.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, time, timedelta
from decimal import Decimal
from typing import Optional

from app.domain.entities.routine import RoutineStatus
from app.domain.entities.routine_structure import RoutineBlock, BlockType
from app.domain.entities.adjustment_request import RequestStatus

from backend.tests.testdata.builders import (
    build_site,
    build_muscle_group,
    build_user,
    build_trainer,
    build_client,
    build_admin,
    build_workout_program,
    build_exercise,
    build_authorisation,
    build_enrolment,
    build_complete_routine,
    build_validation,
    build_assignment,
    build_training_session,
    build_adjustment_request,
    build_adjustment_result,
    CompleteRoutineSpec,
    _connect,
)


# =============================================================================
# Edge Case Factories
# =============================================================================

def create_duplicate_exercise_scenario(
    trainer_id: int,
    muscle_group_id: int,
) -> tuple:
    """Create two exercises with same normalized name in same muscle group.

    Used to test U-12 constraint and R1 rule (duplicate detection).
    Returns (exercise1, exercise2) where exercise2 should fail on insert.
    """
    from backend.tests.testdata.builders import build_exercise
    from app.domain.entities.muscle_group import MuscleGroup
    
    mg = MuscleGroup(id_muscle_group=muscle_group_id, name="Test")
    
    ex1 = build_exercise(
        name="Sentadilla",
        exercise_type="fuerza",
        intensity="alto",
        muscle_group=mg,
        id_trainer_creator=trainer_id,
        id_exercise=9998,
    )
    
    # Same name (case/space differences), same muscle group - should violate U-12
    ex2 = build_exercise(
        name="  sentadilla  ",
        exercise_type="fuerza",
        intensity="medio",
        muscle_group=mg,
        id_trainer_creator=trainer_id,
        id_exercise=9999,
    )
    
    return ex1, ex2


def create_exercise_same_name_different_muscle_group(
    trainer_id: int,
) -> tuple:
    """Create two exercises with same name but different muscle groups.

    This is VALID per U-12 (unique on name + muscle_group).
    """
    from backend.tests.testdata.builders import build_exercise
    from app.domain.entities.muscle_group import MuscleGroup
    
    mg1 = MuscleGroup(id_muscle_group=1, name="Pecho")
    mg2 = MuscleGroup(id_muscle_group=2, name="Espalda")
    
    ex1 = build_exercise(
        name="Press",
        exercise_type="fuerza",
        intensity="alto",
        muscle_group=mg1,
        id_trainer_creator=trainer_id,
        id_exercise=9996,
    )
    
    ex2 = build_exercise(
        name="Press",
        exercise_type="fuerza",
        intensity="medio",
        muscle_group=mg2,
        id_trainer_creator=trainer_id,
        id_exercise=9997,
    )
    
    return ex1, ex2


def create_routine_with_invalid_proportions() -> CompleteRoutineSpec:
    """Create a routine spec with proportions summing > 1 (invalid).

    Used to test domain validation of RoutineParameters.
    """
    return CompleteRoutineSpec(
        id_workout_program=1,
        id_trainer_creator=2,
        name="Rutina proporciones inválidas",
        status=RoutineStatus.DRAFT,
        creation_date=date.today(),
        total_exercises=10,
        intensity_level="MEDIUM",
        cardio_ratio=Decimal("0.5"),
        strength_ratio=Decimal("0.6"),  # Sum = 1.2 > 1
        flexibility_ratio=Decimal("0.2"),
        covered_muscle_group_ids=[1, 2],
        exercises=[],
        blocks=[],
    )


def create_routine_with_zero_exercises() -> CompleteRoutineSpec:
    """Create a routine spec with total_exercises = 0 (invalid)."""
    return CompleteRoutineSpec(
        id_workout_program=1,
        id_trainer_creator=2,
        name="Rutina sin ejercicios",
        status=RoutineStatus.DRAFT,
        creation_date=date.today(),
        total_exercises=0,  # Invalid
        intensity_level="MEDIUM",
        cardio_ratio=Decimal("0.3"),
        strength_ratio=Decimal("0.4"),
        flexibility_ratio=Decimal("0.3"),
        covered_muscle_group_ids=[1],
        exercises=[],
        blocks=[],
    )


def create_exercise_with_zero_order() -> tuple:
    """Create routine composition with order = 0 (invalid)."""
    return (1, 0, 3, 10, 60)  # (id_exercise, order, sets, reps, rest)


def create_duplicate_routine_client_assignment(
    routine_id: int,
    client_id: int,
) -> tuple:
    """Create two assignments for same routine-client pair.

    Used to test U-9 constraint and R5 rule.
    """
    a1 = build_assignment(routine_id, client_id, id_assignment=9998)
    a2 = build_assignment(routine_id, client_id, id_assignment=9999)
    return a1, a2


def create_session_before_assignment() -> tuple:
    """Create a session dated before its assignment (invalid per temporal rule)."""
    from backend.tests.testdata.builders import build_assignment, build_training_session
    
    assignment = build_assignment(
        id_routine=1,
        id_client=100,
        assignment_date=date(2026, 6, 1),
        id_assignment=9997,
    )
    
    session = build_training_session(
        id_assignment=assignment.id_assignment,
        session_date=date(2026, 5, 15),  # Before assignment
        start_time=time(7, 0),
        end_time=time(8, 0),
        id_session=9998,
    )
    
    return assignment, session


def create_session_with_end_before_start() -> tuple:
    """Create a session with end_time < start_time (invalid)."""
    return time(9, 0), time(8, 0)  # (end_time, start_time)


def create_adjustment_request_while_pending_exists(
    client_id: int,
    routine_id: int,
    trainer_id: int,
) -> tuple:
    """Create a second adjustment request for same routine while one is pending.

    Used to test R12 rule.
    """
    req1 = build_adjustment_request(
        id_client=client_id,
        id_routine=routine_id,
        id_trainer=trainer_id,
        reason="Primera solicitud",
        status=RequestStatus.PENDING,
        id_request=9998,
    )
    
    req2 = build_adjustment_request(
        id_client=client_id,
        id_routine=routine_id,
        id_trainer=trainer_id,
        reason="Segunda solicitud (debería fallar)",
        status=RequestStatus.PENDING,
        id_request=9999,
    )
    
    return req1, req2


def create_adjustment_result_wrong_trainer(
    request_id: int,
    requested_trainer_id: int,
    wrong_trainer_id: int,
) -> AdjustmentResult:
    """Create an adjustment result with different trainer than requested.

    Used to test trigger: resolver must match requested trainer.
    """
    return build_adjustment_result(
        id_request=request_id,
        id_trainer_resolver=wrong_trainer_id,
        adjustment_description="Ajuste por entrenador incorrecto",
    )


def create_routine_replacement_chain() -> list:
    """Create a chain of replaced routines: A -> B -> C.

    Returns list of routine IDs [A, B, C] where B replaces A, C replaces B.
    """
    from backend.tests.testdata.builders import build_complete_routine, CompleteRoutineSpec
    from app.domain.entities.routine import RoutineStatus
    from app.domain.entities.routine_structure import RoutineBlock, BlockType
    
    base_spec = CompleteRoutineSpec(
        id_workout_program=1,
        id_trainer_creator=2,
        name="Fuerza básica · semana 1",
        status=RoutineStatus.REPLACED,
        creation_date=date(2026, 1, 1),
        total_exercises=8,
        intensity_level="MEDIUM",
        cardio_ratio=Decimal("0.2"),
        strength_ratio=Decimal("0.6"),
        flexibility_ratio=Decimal("0.2"),
        covered_muscle_group_ids=[1, 2, 3, 4],
        exercises=[],
        blocks=[],
    )
    
    # Routine A (original)
    spec_a = base_spec.__replace__(id_routine=1000, status=RoutineStatus.REPLACED)
    routine_a = build_complete_routine(spec_a)
    
    # Routine B (replaces A)
    spec_b = base_spec.__replace__(
        id_routine=1001,
        status=RoutineStatus.REPLACED,
        id_routine_origin=routine_a.id_routine,
        creation_date=date(2026, 2, 1),
    )
    routine_b = build_complete_routine(spec_b)
    
    # Routine C (replaces B)
    spec_c = base_spec.__replace__(
        id_routine=1002,
        status=RoutineStatus.APPROVED,
        id_routine_origin=routine_b.id_routine,
        creation_date=date(2026, 3, 1),
    )
    routine_c = build_complete_routine(spec_c)
    
    return [routine_a.id_routine, routine_b.id_routine, routine_c.id_routine]


def create_program_without_routines(program_id: int = 999) -> int:
    """Create a workout program with no routines for REP-01 edge case testing."""
    return build_workout_program(
        name="Programa Sin Rutinas",
        objective="Programa de prueba sin rutinas generadas",
        id_workout_program=program_id,
    )


def create_exercises_never_used(count: int = 10, trainer_id: int = 2) -> list:
    """Create exercises that are never used in any routine.

    Used to test REP-02 edge case (exercises with zero usage).
    """
    from backend.tests.testdata.builders import build_muscle_group, build_exercise
    from app.domain.entities.muscle_group import MuscleGroup
    
    exercises = []
    mg = build_muscle_group(name="No Usado", id_muscle_group=999)
    
    for i in range(count):
        ex = build_exercise(
            name=f"Ejercicio No Usado {i+1}",
            exercise_type="fuerza",
            intensity="bajo",
            muscle_group=mg,
            id_trainer_creator=trainer_id,
            id_exercise=9000 + i,
        )
        exercises.append(ex)
    
    return exercises


def create_client_not_enrolled_in_program(
    client_id: int,
    routine_id: int,
) -> tuple:
    """Create assignment for client not enrolled in routine's program.

    Used to test R6 rule (assignment requires enrolment).
    """
    from backend.tests.testdata.builders import build_assignment
    
    # This will violate the business rule when validated
    assignment = build_assignment(
        id_routine=routine_id,
        id_client=client_id,
        id_assignment=9996,
    )
    
    return assignment


def create_trainer_without_authorisation(
    trainer_id: int,
    program_id: int,
) -> None:
    """Ensure a trainer has NO authorisation for a specific program.

    Used to test R3 rule (generation requires authorisation).
    """
    conn = _connect()
    try:
        with conn.cursor() as cur:
            cur.execute(
                "DELETE FROM authorises WHERE id_trainer = %s AND id_workout_program = %s",
                (trainer_id, program_id),
            )
    finally:
        conn.close()


def create_invalid_routine_status_transition(
    routine_id: int,
    target_status: RoutineStatus,
) -> None:
    """Attempt an invalid routine status transition directly in DB.

    Used to test State pattern and trigger enforcement.
    """
    conn = _connect()
    try:
        with conn.cursor() as cur:
            cur.execute(
                "UPDATE routine SET status = %s WHERE id_routine = %s",
                (target_status.value, routine_id),
            )
    finally:
        conn.close()


def create_validation_without_observations_on_rejection(
    routine_id: int,
    trainer_id: int,
) -> int:
    """Create a validation with REJECTED decision but no observations.

    Used to test R10 rule (observations mandatory on unfavorable decision).
    """
    from backend.tests.testdata.builders import build_validation
    
    return build_validation(
        id_routine=routine_id,
        id_trainer_evaluator=trainer_id,
        decision="REJECTED",
        observations="",  # Empty - should fail
    )


# =============================================================================
# Varied Data Factories
# =============================================================================

@dataclass
class RoutineVariation:
    """Parameters for creating a varied routine."""
    status: RoutineStatus
    total_exercises: int
    intensity: str
    cardio: Decimal
    strength: Decimal
    flexibility: Decimal
    block_type: str  # "simple", "circuit", "superset", "complex"


def create_routine_variations() -> list[RoutineVariation]:
    """Return a list of varied routine configurations for dataset diversity."""
    return [
        RoutineVariation(RoutineStatus.PENDING_REVIEW, 8, "LOW", Decimal("0.3"), Decimal("0.4"), Decimal("0.3"), "simple"),
        RoutineVariation(RoutineStatus.APPROVED, 10, "MEDIUM", Decimal("0.2"), Decimal("0.6"), Decimal("0.2"), "circuit"),
        RoutineVariation(RoutineStatus.REJECTED, 12, "HIGH", Decimal("0.1"), Decimal("0.8"), Decimal("0.1"), "superset"),
        RoutineVariation(RoutineStatus.APPROVED, 6, "MEDIUM", Decimal("0.25"), Decimal("0.5"), Decimal("0.25"), "complex"),
        RoutineVariation(RoutineStatus.PENDING_REVIEW, 15, "HIGH", Decimal("0.15"), Decimal("0.7"), Decimal("0.15"), "circuit"),
        RoutineVariation(RoutineStatus.REPLACED, 8, "MEDIUM", Decimal("0.2"), Decimal("0.6"), Decimal("0.2"), "simple"),
        RoutineVariation(RoutineStatus.DRAFT, 10, "LOW", Decimal("0.4"), Decimal("0.3"), Decimal("0.3"), "complex"),
        RoutineVariation(RoutineStatus.APPROVED, 12, "HIGH", Decimal("0.05"), Decimal("0.9"), Decimal("0.05"), "superset"),
    ]


def build_varied_routine_block_structure(variation_type: str, exercises: list) -> list[RoutineBlock]:
    """Build different types of routine block structures for variety."""
    blocks = []
    order = 1
    
    strength_exs = [e for e in exercises if e.exercise_type.value == "fuerza"]
    cardio_exs = [e for e in exercises if e.exercise_type.value == "cardio"]
    flex_exs = [e for e in exercises if e.exercise_type.value == "flexibilidad"]
    
    if variation_type == "simple":
        # Warmup + main + cooldown
        if flex_exs:
            blocks.append(RoutineBlock(
                block_type=BlockType.WARM_UP,
                order=order,
                duration_seconds=300,
                children=[RoutineBlock(BlockType.EXERCISE, 1, id_exercise=flex_exs[0].id_exercise)],
            ))
            order += 1
        
        main_exs = (strength_exs + cardio_exs)[:5]
        for idx, ex in enumerate(main_exs):
            blocks.append(RoutineBlock(
                block_type=BlockType.SET,
                order=order,
                id_exercise=ex.id_exercise,
                sets=3,
                repetitions=10,
                rest_seconds=60,
            ))
            order += 1
        
        blocks.append(RoutineBlock(BlockType.REST, order, duration_seconds=180))
    
    elif variation_type == "circuit":
        # Warmup + 2 circuits + cooldown
        if flex_exs:
            blocks.append(RoutineBlock(
                block_type=BlockType.WARM_UP,
                order=order,
                duration_seconds=300,
                children=[RoutineBlock(BlockType.EXERCISE, 1, id_exercise=flex_exs[0].id_exercise)],
            ))
            order += 1
        
        for circuit_num in range(2):
            circuit_exs = strength_exs[circuit_num*2:(circuit_num+1)*2] + cardio_exs[circuit_num:circuit_num+1]
            if circuit_exs:
                children = []
                for idx, ex in enumerate(circuit_exs):
                    children.append(RoutineBlock(
                        block_type=BlockType.SET,
                        order=idx + 1,
                        id_exercise=ex.id_exercise,
                        sets=3,
                        repetitions=12,
                        rest_seconds=45,
                    ))
                blocks.append(RoutineBlock(
                    block_type=BlockType.CIRCUIT,
                    order=order,
                    rounds=3,
                    rest_between_rounds_sec=90,
                    children=children,
                ))
                order += 1
        
        blocks.append(RoutineBlock(BlockType.REST, order, duration_seconds=240))
    
    elif variation_type == "superset":
        # Superset pairs
        if flex_exs:
            blocks.append(RoutineBlock(
                block_type=BlockType.WARM_UP,
                order=order,
                duration_seconds=240,
            ))
            order += 1
        
        # Pair strength exercises as supersets
        for i in range(0, min(len(strength_exs), 4), 2):
            if i + 1 < len(strength_exs):
                blocks.append(RoutineBlock(
                    block_type=BlockType.CIRCUIT,
                    order=order,
                    rounds=3,
                    rest_between_rounds_sec=120,
                    children=[
                        RoutineBlock(BlockType.SET, 1, id_exercise=strength_exs[i].id_exercise, sets=3, reps=10, rest=30),
                        RoutineBlock(BlockType.SET, 2, id_exercise=strength_exs[i+1].id_exercise, sets=3, reps=10, rest=30),
                    ],
                ))
                order += 1
        
        blocks.append(RoutineBlock(BlockType.REST, order, duration_seconds=180))
    
    elif variation_type == "complex":
        # Multiple nested blocks
        if flex_exs:
            blocks.append(RoutineBlock(
                block_type=BlockType.WARM_UP,
                order=order,
                duration_seconds=360,
                children=[RoutineBlock(BlockType.EXERCISE, 1, id_exercise=flex_exs[0].id_exercise)],
            ))
            order += 1
        
        # Main block with sub-circuits
        main_circuit = RoutineBlock(
            block_type=BlockType.CIRCUIT,
            order=order,
            rounds=2,
            rest_between_rounds_sec=120,
            children=[],
        )
        
        # Sub-circuit 1: strength
        strength_circuit = RoutineBlock(
            block_type=BlockType.CIRCUIT,
            order=1,
            rounds=1,
            rest_between_rounds_sec=0,
            children=[
                RoutineBlock(BlockType.SET, 1, id_exercise=strength_exs[0].id_exercise, sets=4, reps=8, rest=60),
                RoutineBlock(BlockType.SET, 2, id_exercise=strength_exs[1].id_exercise, sets=4, reps=8, rest=60),
            ] if len(strength_exs) >= 2 else [],
        )
        main_circuit.children.append(strength_circuit)
        
        # Sub-circuit 2: cardio
        if cardio_exs:
            cardio_circuit = RoutineBlock(
                block_type=BlockType.CIRCUIT,
                order=2,
                rounds=1,
                rest_between_rounds_sec=0,
                children=[
                    RoutineBlock(BlockType.SET, 1, id_exercise=cardio_exs[0].id_exercise, sets=3, reps=15, rest=45),
                ],
            )
            main_circuit.children.append(cardio_circuit)
        
        blocks.append(main_circuit)
        order += 1
        
        blocks.append(RoutineBlock(BlockType.REST, order, duration_seconds=300))
    
    return blocks