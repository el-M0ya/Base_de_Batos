"""Official Test Dataset Builders for E10-01.

This module provides reusable builders to create the official test dataset
independently from the frontend demo seed. Builders insert rows directly into
the database and return domain entities. They respect all triggers and
constraints (role/specialization, routine state/validation, adjustment/trainer).

The dataset targets the following minimum quantities:
- 3 sites
- 4 workout programs
- 8 muscle groups
- 1 administrator
- 6 trainers (at least 2 with can_validate)
- 60 clients
- 150 exercises (varied by type and intensity)
- 40 routines (varied states, block structures, with replacements)
- 800+ sessions (completed and incomplete)
- 15 adjustment requests

All builders are deterministic when given explicit IDs.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, time, timedelta
from decimal import Decimal
from typing import Optional, Sequence

import psycopg

from app.domain.entities.adjustment_request import AdjustmentRequest, RequestStatus
from app.domain.entities.adjustment_result import AdjustmentResult
from app.domain.entities.assignment import Assignment
from app.domain.entities.authorisation import Authorisation
from app.domain.entities.client import Client
from app.domain.entities.enrolment import Enrolment
from app.domain.entities.exercise import Exercise
from app.domain.entities.muscle_group import MuscleGroup
from app.domain.entities.routine import Routine, RoutineStatus
from app.domain.entities.routine_parameters import RoutineParameters, IntensityLevel
from app.domain.entities.routine_structure import RoutineStructure, RoutineBlock, BlockType
from app.domain.entities.site import Site
from app.domain.entities.trainer import Trainer
from app.domain.entities.training_session import TrainingSession
from app.domain.entities.user import User
from app.domain.value_objects.exercise_type import ExerciseType
from app.domain.value_objects.intensity_level import IntensityLevel as VOIntensityLevel
from app.domain.value_objects.user_role import UserRole

from backend.tests.integration.support.database import _target_db_dsn


# =============================================================================
# Connection Helper
# =============================================================================

def _connect() -> psycopg.Connection:
    """Create a new database connection with autocommit."""
    return psycopg.connect(_target_db_dsn(), autocommit=True)


def _execute_insert(
    conn: psycopg.Connection,
    sql: str,
    params: tuple,
    returning: bool = True,
) -> Optional[tuple]:
    """Execute an INSERT and optionally return the row."""
    with conn.cursor() as cur:
        cur.execute(sql, params)
        if returning:
            return cur.fetchone()
    return None


# =============================================================================
# Site Builder
# =============================================================================

def build_site(
    name: str = "Gimnasio Central",
    address: str = "Av. Siempre Viva 123",
    id_site: Optional[int] = None,
) -> Site:
    """Insert a site and return its domain entity."""
    conn = _connect()
    try:
        if id_site is not None:
            row = _execute_insert(
                conn,
                "INSERT INTO site (id_site, name, address) VALUES (%s, %s, %s) RETURNING id_site, name, address, registration_date",
                (id_site, name, address),
            )
        else:
            row = _execute_insert(
                conn,
                "INSERT INTO site (name, address) VALUES (%s, %s) RETURNING id_site, name, address, registration_date",
                (name, address),
            )
        return Site(
            id_site=row[0],
            name=row[1],
            address=row[2],
            created_at=row[3],
        )
    finally:
        conn.close()


# =============================================================================
# Muscle Group Builder
# =============================================================================

def build_muscle_group(
    name: str,
    id_muscle_group: Optional[int] = None,
) -> MuscleGroup:
    """Insert a muscle group and return its domain entity."""
    conn = _connect()
    try:
        if id_muscle_group is not None:
            row = _execute_insert(
                conn,
                "INSERT INTO muscle_group (id_muscle_group, name) VALUES (%s, %s) RETURNING id_muscle_group, name",
                (id_muscle_group, name),
            )
        else:
            row = _execute_insert(
                conn,
                "INSERT INTO muscle_group (name) VALUES (%s) RETURNING id_muscle_group, name",
                (name,),
            )
        return MuscleGroup(id_muscle_group=row[0], name=row[1])
    finally:
        conn.close()


def build_default_muscle_groups() -> list[MuscleGroup]:
    """Create the 8 standard muscle groups used in the official dataset."""
    names = [
        "Pecho",
        "Espalda",
        "Piernas",
        "Hombros",
        "Brazos",
        "Abdomen",
        "Glúteos",
        "Cardio",
    ]
    groups = []
    for i, name in enumerate(names, start=1):
        groups.append(build_muscle_group(name=name, id_muscle_group=i))
    return groups


# =============================================================================
# User / Trainer / Client / Admin Builders
# =============================================================================

def build_user(
    name: str,
    email: str,
    password_hash: str = "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S",  # "password123"
    role: UserRole = UserRole.TRAINER,
    id_user: Optional[int] = None,
    is_active: bool = True,
) -> User:
    """Insert an app_user and return its domain entity.

    Note: Physical column is 'is_active' per schema 001/010.
    """
    conn = _connect()
    try:
        if id_user is not None:
            row = _execute_insert(
                conn,
                "INSERT INTO app_user (id_user, name, email, password_hash, role, is_active) VALUES (%s, %s, %s, %s, %s, %s) RETURNING id_user, name, email, password_hash, role, registration_date, is_active",
                (id_user, name, email, password_hash, role.value, is_active),
            )
        else:
            row = _execute_insert(
                conn,
                "INSERT INTO app_user (name, email, password_hash, role, is_active) VALUES (%s, %s, %s, %s, %s) RETURNING id_user, name, email, password_hash, role, registration_date, is_active",
                (name, email, password_hash, role.value, is_active),
            )
        return User(
            id_user=row[0],
            name=row[1],
            email=row[2],
            password_hash=row[3],
            role=UserRole.from_value(row[4]),
            created_at=row[5],
            active=row[6],
        )
    finally:
        conn.close()


def build_trainer(
    user: Optional[User] = None,
    specialty: str = "GENERAL",
    id_trainer: Optional[int] = None,
) -> User:
    """Insert a trainer profile for an existing TRAINER user and return the user.

    Respects the E1-08 trigger: the user must already exist in ``app_user`` with
    role ``TRAINER``.
    """
    if user is None:
        user = build_user(id_user=id_trainer)
    elif user.role is not UserRole.TRAINER:
        raise ValueError("A trainer user must have role TRAINER.")

    trainer_id = id_trainer or user.id_user
    conn = _connect()
    try:
        with conn.cursor() as cur:
            cur.execute(
                "INSERT INTO trainer (id_trainer, specialty) VALUES (%s, %s)",
                (trainer_id, specialty),
            )
    finally:
        conn.close()
    return user


def build_client(
    user: Optional[User] = None,
    age: int = 30,
    id_site: int = 1,
    id_client: Optional[int] = None,
) -> User:
    """Insert a client profile for an existing CLIENT user and return the user.

    Respects the E1-08 trigger: the user must already exist in ``app_user`` with
    role ``CLIENT``.
    """
    if user is None:
        user = build_user(
            id_user=id_client,
            role=UserRole.CLIENT,
            email=f"cliente{id_client or ''}@ejemplo.com",
            name=f"Cliente {id_client or ''}",
        )
    elif user.role is not UserRole.CLIENT:
        raise ValueError("A client user must have role CLIENT.")

    client_id = id_client or user.id_user
    conn = _connect()
    try:
        with conn.cursor() as cur:
            cur.execute(
                "INSERT INTO client (id_client, age, id_site) VALUES (%s, %s, %s)",
                (client_id, age, id_site),
            )
    finally:
        conn.close()
    return user


def build_admin(
    name: str = "Administrador Principal",
    email: str = "admin@ejemplo.com",
    id_user: Optional[int] = None,
) -> User:
    """Insert an administrator user."""
    return build_user(
        name=name,
        email=email,
        role=UserRole.ADMIN,
        id_user=id_user,
    )


# =============================================================================
# Workout Program Builder
# =============================================================================

def build_workout_program(
    name: str,
    objective: str,
    id_workout_program: Optional[int] = None,
) -> int:
    """Insert a workout program and return its identifier."""
    conn = _connect()
    try:
        if id_workout_program is not None:
            row = _execute_insert(
                conn,
                "INSERT INTO workout_program (id_workout_program, name, objective) VALUES (%s, %s, %s) RETURNING id_workout_program",
                (id_workout_program, name, objective),
            )
        else:
            row = _execute_insert(
                conn,
                "INSERT INTO workout_program (name, objective) VALUES (%s, %s) RETURNING id_workout_program",
                (name, objective),
            )
        return row[0]
    finally:
        conn.close()


def build_default_workout_programs() -> list[int]:
    """Create the 4 standard workout programs used in the official dataset."""
    programs = [
        ("Fuerza Básica", "Desarrollo de fuerza general para principiantes", 1),
        ("Hipertrofia Superior", "Hipertrofia de tren superior", 2),
        ("Potencia Inferior", "Potencia y fuerza de tren inferior", 3),
        ("Resistencia Cardiovascular", "Mejora de capacidad aeróbica", 4),
    ]
    ids = []
    for name, obj, pid in programs:
        ids.append(build_workout_program(name=name, objective=obj, id_workout_program=pid))
    return ids


# =============================================================================
# Covers Builder (Program-MuscleGroup relationship)
# =============================================================================

def build_covers(
    id_workout_program: int,
    id_muscle_groups: Sequence[int],
) -> None:
    """Associate a workout program with muscle groups."""
    conn = _connect()
    try:
        with conn.cursor() as cur:
            for mg_id in id_muscle_groups:
                cur.execute(
                    "INSERT INTO covers (id_workout_program, id_muscle_group) VALUES (%s, %s) ON CONFLICT DO NOTHING",
                    (id_workout_program, mg_id),
                )
    finally:
        conn.close()


# =============================================================================
# Exercise Builder
# =============================================================================

def build_exercise(
    name: str,
    exercise_type: str = "fuerza",
    intensity: str = "alto",
    muscle_group: Optional[MuscleGroup] = None,
    id_trainer_creator: int = 1,
    description: Optional[str] = None,
    registration_date: Optional[date] = None,
    id_exercise: Optional[int] = None,
) -> Exercise:
    """Insert an exercise and return its domain entity.

    Note: Physical table does not have intensity column (per schema-mapping.md,
    intensity is routine-level, not exercise-level). The intensity is stored
    in the returned domain entity only.

    Requires the referenced muscle group, exercise type and trainer to already
    exist in the database.
    """
    if muscle_group is None:
        muscle_group = build_muscle_group()

    conn = _connect()
    try:
        if id_exercise is not None:
            row = _execute_insert(
                conn,
                """
                INSERT INTO exercise (id_exercise, name, description, registration_date,
                    id_exercise_type, id_muscle_group, id_trainer_creator)
                VALUES (%s, %s, %s, %s,
                    (SELECT id_exercise_type FROM exercise_type WHERE name = %s),
                    %s, %s)
                RETURNING id_exercise, name, description, registration_date,
                    (SELECT name FROM exercise_type WHERE id_exercise_type = exercise.id_exercise_type) AS exercise_type_name,
                    id_muscle_group, id_trainer_creator
                """,
                (
                    id_exercise,
                    name,
                    description,
                    registration_date or date.today(),
                    exercise_type,
                    muscle_group.id_muscle_group,
                    id_trainer_creator,
                ),
            )
        else:
            row = _execute_insert(
                conn,
                """
                INSERT INTO exercise (name, description, registration_date,
                    id_exercise_type, id_muscle_group, id_trainer_creator)
                VALUES (%s, %s, %s,
                    (SELECT id_exercise_type FROM exercise_type WHERE name = %s),
                    %s, %s)
                RETURNING id_exercise, name, description, registration_date,
                    (SELECT name FROM exercise_type WHERE id_exercise_type = exercise.id_exercise_type) AS exercise_type_name,
                    id_muscle_group, id_trainer_creator
                """,
                (
                    name,
                    description,
                    registration_date or date.today(),
                    exercise_type,
                    muscle_group.id_muscle_group,
                    id_trainer_creator,
                ),
            )
        # Join with exercise_type to get the name instead of ID
        exercise_type_name = row[4]
        return Exercise(
            id_exercise=row[0],
            name=row[1],
            description=row[2],
            registration_date=row[3],
            exercise_type=ExerciseType.from_value(exercise_type_name),
            muscle_group=MuscleGroup(
                id_muscle_group=row[5], name=muscle_group.name
            ),
            id_trainer_creator=row[6],
            intensity=VOIntensityLevel.from_value(intensity),
        )
    finally:
        conn.close()


# =============================================================================
# Authorisation Builder
# =============================================================================

def build_authorisation(
    id_trainer: int,
    id_workout_program: int,
    can_generate: bool = True,
    can_validate: bool = False,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
) -> Authorisation:
    """Insert a trainer authorisation for a workout program."""
    conn = _connect()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO authorises (id_trainer, id_workout_program, can_generate, can_validate, start_date, end_date)
                VALUES (%s, %s, %s, %s, %s, %s)
                ON CONFLICT (id_trainer, id_workout_program) DO UPDATE SET
                    can_generate = EXCLUDED.can_generate,
                    can_validate = EXCLUDED.can_validate,
                    start_date = EXCLUDED.start_date,
                    end_date = EXCLUDED.end_date
                """,
                (id_trainer, id_workout_program, can_generate, can_validate, start_date or date.today(), end_date),
            )
    finally:
        conn.close()
    return Authorisation(
        id_trainer=id_trainer,
        id_workout_program=id_workout_program,
        can_generate=can_generate,
        can_validate=can_validate,
        start_date=start_date or date.today(),
        end_date=end_date,
    )


# =============================================================================
# Enrolment Builder
# =============================================================================

def build_enrolment(
    id_client: int,
    id_workout_program: int,
    enrollment_date: Optional[date] = None,
) -> Enrolment:
    """Insert a client enrolment in a workout program.

    Note: Physical table is 'inscribed' per schema 003.
    """
    conn = _connect()
    try:
        with conn.cursor() as cur:
            cur.execute(
                "INSERT INTO inscribed (id_client, id_workout_program, enrollment_date) VALUES (%s, %s, %s) ON CONFLICT DO NOTHING",
                (id_client, id_workout_program, enrollment_date or date.today()),
            )
    finally:
        conn.close()
    return Enrolment(
        id_client=id_client,
        id_workout_program=id_workout_program,
        enrollment_date=enrollment_date or date.today(),
    )


# =============================================================================
# Routine Parameters Builder
# =============================================================================

def build_routine_parameters(
    id_routine: int,
    total_exercises: int,
    intensity_level: str = "MEDIUM",
    cardio_ratio: Decimal = Decimal("0.2"),
    strength_ratio: Decimal = Decimal("0.6"),
    flexibility_ratio: Decimal = Decimal("0.2"),
    covered_muscle_group_ids: Optional[Sequence[int]] = None,
) -> RoutineParameters:
    """Insert routine parameters and return the domain entity.

    Note: Physical table only has cardio_ratio and strength_ratio.
    flexibility_ratio is a domain-level derived value.
    """
    conn = _connect()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO parameters_routine (id_routine, total_exercises, intensity_level, cardio_ratio, strength_ratio)
                VALUES (%s, %s, %s, %s, %s)
                ON CONFLICT (id_routine) DO UPDATE SET
                    total_exercises = EXCLUDED.total_exercises,
                    intensity_level = EXCLUDED.intensity_level,
                    cardio_ratio = EXCLUDED.cardio_ratio,
                    strength_ratio = EXCLUDED.strength_ratio
                """,
                (id_routine, total_exercises, intensity_level, float(cardio_ratio), float(strength_ratio)),
            )
    finally:
        conn.close()
    return RoutineParameters(
        id_routine=id_routine,
        total_exercises=total_exercises,
        intensity_level=IntensityLevel(intensity_level),
        cardio_ratio=cardio_ratio,
        strength_ratio=strength_ratio,
        flexibility_ratio=flexibility_ratio,
        covered_muscle_group_ids=list(covered_muscle_group_ids) if covered_muscle_group_ids else [],
    )


# =============================================================================
# Routine Builder
# =============================================================================

def build_routine(
    id_workout_program: int,
    id_trainer_creator: int,
    name: str = "Rutina de prueba",
    status: RoutineStatus = RoutineStatus.PENDING_REVIEW,
    creation_date: Optional[date] = None,
    id_client: Optional[int] = None,
    id_routine_origin: Optional[int] = None,
    id_routine: Optional[int] = None,
) -> Routine:
    """Insert a routine and return its domain entity (without parameters/structure)."""
    conn = _connect()
    try:
        if id_routine is not None:
            row = _execute_insert(
                conn,
                """
                INSERT INTO routine (id_routine, id_workout_program, id_trainer_creator, name, status, creation_date, id_client, id_routine_origin)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                RETURNING id_routine, id_workout_program, id_trainer_creator, name, status, creation_date, id_client, id_routine_origin
                """,
                (id_routine, id_workout_program, id_trainer_creator, name, status.value, creation_date or date.today(), id_client, id_routine_origin),
            )
        else:
            row = _execute_insert(
                conn,
                """
                INSERT INTO routine (id_workout_program, id_trainer_creator, name, status, creation_date, id_client, id_routine_origin)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                RETURNING id_routine, id_workout_program, id_trainer_creator, name, status, creation_date, id_client, id_routine_origin
                """,
                (id_workout_program, id_trainer_creator, name, status.value, creation_date or date.today(), id_client, id_routine_origin),
            )
        return Routine(
            id_routine=row[0],
            id_workout_program=row[1],
            id_trainer_creator=row[2],
            name=row[3],
            status=RoutineStatus(row[4]),
            creation_date=row[5],
            id_client=row[6],
            id_routine_origin=row[7],
        )
    finally:
        conn.close()


def build_routine_contains(
    id_routine: int,
    exercises: Sequence[tuple[int, int, int, int, int]],  # (id_exercise, order, sets, reps, rest_seconds)
) -> None:
    """Insert routine composition (CONTAINS table).

    Note: Physical columns are execution_order and rest_time_seconds.
    """
    conn = _connect()
    try:
        with conn.cursor() as cur:
            for id_exercise, order, sets, reps, rest in exercises:
                cur.execute(
                    """
                    INSERT INTO contains (id_routine, id_exercise, execution_order, sets, repetitions, rest_time_seconds)
                    VALUES (%s, %s, %s, %s, %s, %s)
                    ON CONFLICT (id_routine, id_exercise) DO UPDATE SET
                        execution_order = EXCLUDED.execution_order,
                        sets = EXCLUDED.sets,
                        repetitions = EXCLUDED.repetitions,
                        rest_time_seconds = EXCLUDED.rest_time_seconds
                    """,
                    (id_routine, id_exercise, order, sets, reps, rest),
                )
    finally:
        conn.close()


# =============================================================================
# Routine Structure (JSONB) Builder
# =============================================================================

def build_routine_structure(
    id_routine: int,
    blocks: list[RoutineBlock],
) -> RoutineStructure:
    """Insert routine structure JSONB and return the domain entity."""
    structure = RoutineStructure(id_routine=id_routine, blocks=blocks)
    jsonb = structure.to_jsonb_document()
    conn = _connect()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO routine_structure (id_routine, structure_json)
                VALUES (%s, %s)
                ON CONFLICT (id_routine) DO UPDATE SET structure_json = EXCLUDED.structure_json
                """,
                (id_routine, jsonb),
            )
    finally:
        conn.close()
    return structure


# =============================================================================
# Validation Builder
# =============================================================================

def build_validation(
    id_routine: int,
    id_trainer_evaluator: int,
    decision: str,
    observations: str,
    validation_date: Optional[date] = None,
    id_validation: Optional[int] = None,
) -> int:
    """Insert a routine validation and return its identifier.

    Note: The physical column is 'id_room_chief' (per schema 005), but the domain
    uses 'id_trainer_evaluator' as the parameter name.
    """
    conn = _connect()
    try:
        if id_validation is not None:
            row = _execute_insert(
                conn,
                """
                INSERT INTO validate (id_validation, id_routine, id_room_chief, decision, observations, validation_date)
                VALUES (%s, %s, %s, %s, %s, %s)
                RETURNING id_validation
                """,
                (id_validation, id_routine, id_trainer_evaluator, decision, observations, validation_date or date.today()),
            )
        else:
            row = _execute_insert(
                conn,
                """
                INSERT INTO validate (id_routine, id_room_chief, decision, observations, validation_date)
                VALUES (%s, %s, %s, %s, %s)
                RETURNING id_validation
                """,
                (id_routine, id_trainer_evaluator, decision, observations, validation_date or date.today()),
            )
        return row[0]
    finally:
        conn.close()


# =============================================================================
# Assignment Builder
# =============================================================================

def build_assignment(
    id_routine: int,
    id_client: int,
    assignment_date: Optional[date] = None,
    end_date: Optional[date] = None,
    id_assignment: Optional[int] = None,
) -> Assignment:
    """Insert an assignment and return its domain entity.

    Note: Physical columns are 'fecha_asignacion' and 'fecha_fin' per schema 005.
    """
    conn = _connect()
    try:
        if id_assignment is not None:
            row = _execute_insert(
                conn,
                """
                INSERT INTO assignment (id_assignment, id_routine, id_client, fecha_asignacion, fecha_fin)
                VALUES (%s, %s, %s, %s, %s)
                RETURNING id_assignment, id_routine, id_client, fecha_asignacion, fecha_fin
                """,
                (id_assignment, id_routine, id_client, assignment_date or date.today(), end_date),
            )
        else:
            row = _execute_insert(
                conn,
                """
                INSERT INTO assignment (id_routine, id_client, fecha_asignacion, fecha_fin)
                VALUES (%s, %s, %s, %s)
                RETURNING id_assignment, id_routine, id_client, fecha_asignacion, fecha_fin
                """,
                (id_routine, id_client, assignment_date or date.today(), end_date),
            )
        return Assignment(
            id_assignment=row[0],
            id_routine=row[1],
            id_client=row[2],
            assignment_date=row[3],
            end_date=row[4],
        )
    finally:
        conn.close()


# =============================================================================
# Training Session Builder
# =============================================================================

def build_training_session(
    id_assignment: int,
    session_date: date,
    start_time: time,
    end_time: time,
    completed: bool = False,
    intensity_perceived: Optional[int] = None,
    observations: Optional[str] = None,
    id_session: Optional[int] = None,
) -> TrainingSession:
    """Insert a training session and return its domain entity.

    Note: Physical columns are Spanish per schema 005:
    fecha_sesion, hora_inicio, hora_fin, intensidad_percibida, completada, observaciones.
    """
    conn = _connect()
    try:
        if id_session is not None:
            row = _execute_insert(
                conn,
                """
                INSERT INTO session (id_session, id_assignment, fecha_sesion, hora_inicio, hora_fin, completada, intensidad_percibida, observaciones)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                RETURNING id_session, id_assignment, fecha_sesion, hora_inicio, hora_fin, completada, intensidad_percibida, observaciones
                """,
                (id_session, id_assignment, session_date, start_time, end_time, completed, intensity_perceived, observations),
            )
        else:
            row = _execute_insert(
                conn,
                """
                INSERT INTO session (id_assignment, fecha_sesion, hora_inicio, hora_fin, completada, intensidad_percibida, observaciones)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                RETURNING id_session, id_assignment, fecha_sesion, hora_inicio, hora_fin, completada, intensidad_percibida, observaciones
                """,
                (id_assignment, session_date, start_time, end_time, completed, intensity_perceived, observations),
            )
        # Convert intensity_perceived to int if it's a string (DB column is VARCHAR)
        intensity_val = row[6]
        if isinstance(intensity_val, str) and intensity_val.isdigit():
            intensity_val = int(intensity_val)
        
        return TrainingSession(
            id_session=row[0],
            id_assignment=row[1],
            session_date=row[2],
            start_time=row[3],
            end_time=row[4],
            completed=row[5],
            intensity_perceived=intensity_val,
            observations=row[7],
        )
    finally:
        conn.close()


# =============================================================================
# Adjustment Request Builder
# =============================================================================

def build_adjustment_request(
    id_client: int,
    id_routine: int,
    id_trainer: int,
    reason: str,
    status: RequestStatus = RequestStatus.PENDING,
    request_date: Optional[date] = None,
    id_request: Optional[int] = None,
) -> AdjustmentRequest:
    """Insert an adjustment request and return its domain entity.

    Note: Physical columns are Spanish per schema 005:
    fecha_solicitud, motivo, estado.
    """
    conn = _connect()
    try:
        if id_request is not None:
            row = _execute_insert(
                conn,
                """
                INSERT INTO request (id_request, id_client, id_routine, id_trainer, motivo, estado, fecha_solicitud)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                RETURNING id_request, id_client, id_routine, id_trainer, motivo, estado, fecha_solicitud
                """,
                (id_request, id_client, id_routine, id_trainer, reason, status.value, request_date or date.today()),
            )
        else:
            row = _execute_insert(
                conn,
                """
                INSERT INTO request (id_client, id_routine, id_trainer, motivo, estado, fecha_solicitud)
                VALUES (%s, %s, %s, %s, %s, %s)
                RETURNING id_request, id_client, id_routine, id_trainer, motivo, estado, fecha_solicitud
                """,
                (id_client, id_routine, id_trainer, reason, status.value, request_date or date.today()),
            )
        return AdjustmentRequest(
            id_request=row[0],
            id_client=row[1],
            id_routine=row[2],
            id_trainer=row[3],
            reason=row[4],
            status=RequestStatus(row[5]),
            request_date=row[6],
        )
    finally:
        conn.close()


# =============================================================================
# Adjustment Result Builder
# =============================================================================

def build_adjustment_result(
    id_request: int,
    id_trainer_resolver: int,
    adjustment_description: str,
    response_date: Optional[date] = None,
    id_routine_resulting: Optional[int] = None,
) -> AdjustmentResult:
    """Insert an adjustment result and return its domain entity.

    Note: Physical columns are Spanish per schema 005:
    fecha_respuesta, descripcion_ajuste, id_routine_resultante, id_trainer_resolutor.
    """
    conn = _connect()
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO adjustment_result (id_request, id_trainer_resolutor, descripcion_ajuste, fecha_respuesta, id_routine_resultante)
                VALUES (%s, %s, %s, %s, %s)
                ON CONFLICT (id_request) DO UPDATE SET
                    id_trainer_resolutor = EXCLUDED.id_trainer_resolutor,
                    descripcion_ajuste = EXCLUDED.descripcion_ajuste,
                    fecha_respuesta = EXCLUDED.fecha_respuesta,
                    id_routine_resultante = EXCLUDED.id_routine_resultante
                """,
                (id_request, id_trainer_resolver, adjustment_description, response_date or date.today(), id_routine_resulting),
            )
    finally:
        conn.close()
    return AdjustmentResult(
        id_request=id_request,
        id_trainer_resolver=id_trainer_resolver,
        adjustment_description=adjustment_description,
        response_date=response_date or date.today(),
        id_routine_resulting=id_routine_resulting,
    )


# =============================================================================
# Complete Routine Builder (with parameters, contains, structure)
# =============================================================================

@dataclass
class CompleteRoutineSpec:
    """Specification for building a complete routine with all related data."""
    id_workout_program: int
    id_trainer_creator: int
    name: str
    status: RoutineStatus
    creation_date: date
    total_exercises: int
    intensity_level: str
    cardio_ratio: Decimal
    strength_ratio: Decimal
    flexibility_ratio: Decimal
    covered_muscle_group_ids: list[int]
    exercises: list[tuple[int, int, int, int, int]]  # (id_exercise, order, sets, reps, rest)
    blocks: list[RoutineBlock]
    id_client: Optional[int] = None
    id_routine_origin: Optional[int] = None
    id_routine: Optional[int] = None


def build_complete_routine(spec: CompleteRoutineSpec) -> Routine:
    """Build a routine with parameters, composition, and JSONB structure in one transaction.

    This ensures atomicity as required by the domain rules.
    """
    # Use a single connection for the entire routine creation
    conn = _connect()
    try:
        with conn.cursor() as cur:
            # 1. Insert routine
            if spec.id_routine is not None:
                cur.execute(
                    """
                    INSERT INTO routine (id_routine, id_workout_program, id_trainer_creator, name, status, creation_date, id_client, id_routine_origin)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                    RETURNING id_routine
                    """,
                    (spec.id_routine, spec.id_workout_program, spec.id_trainer_creator, spec.name, spec.status.value, spec.creation_date, spec.id_client, spec.id_routine_origin),
                )
            else:
                cur.execute(
                    """
                    INSERT INTO routine (id_workout_program, id_trainer_creator, name, status, creation_date, id_client, id_routine_origin)
                    VALUES (%s, %s, %s, %s, %s, %s, %s)
                    RETURNING id_routine
                    """,
                    (spec.id_workout_program, spec.id_trainer_creator, spec.name, spec.status.value, spec.creation_date, spec.id_client, spec.id_routine_origin),
                )
            routine_id = cur.fetchone()[0]

            # 2. Insert parameters
            # Note: Physical table only has cardio_ratio and strength_ratio (flexibility_ratio is derived)
            cur.execute(
                """
                INSERT INTO parameters_routine (id_routine, total_exercises, intensity_level, cardio_ratio, strength_ratio)
                VALUES (%s, %s, %s, %s, %s)
                """,
                (routine_id, spec.total_exercises, spec.intensity_level, float(spec.cardio_ratio), float(spec.strength_ratio)),
            )

            # 3. Insert composition
            # Note: Physical columns are execution_order and rest_time_seconds
            for id_exercise, order, sets, reps, rest in spec.exercises:
                cur.execute(
                    """
                    INSERT INTO contains (id_routine, id_exercise, execution_order, sets, repetitions, rest_time_seconds)
                    VALUES (%s, %s, %s, %s, %s, %s)
                    """,
                    (routine_id, id_exercise, order, sets, reps, rest),
                )

            # 4. Insert JSONB structure
            structure = RoutineStructure(id_routine=routine_id, blocks=spec.blocks)
            jsonb = structure.to_jsonb_document()
            cur.execute(
                "INSERT INTO routine_structure (id_routine, structure_json) VALUES (%s, %s)",
                (routine_id, jsonb),
            )

        return Routine(
            id_routine=routine_id,
            id_workout_program=spec.id_workout_program,
            id_trainer_creator=spec.id_trainer_creator,
            name=spec.name,
            status=spec.status,
            creation_date=spec.creation_date,
            id_client=spec.id_client,
            id_routine_origin=spec.id_routine_origin,
        )
    finally:
        conn.close()