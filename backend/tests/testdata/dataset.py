"""Official Test Dataset Definition for E10-01.

This module defines the complete official test dataset with deterministic data
distribution. It uses the builders to create all entities with the required
minimum quantities and variety for testing all informational queries (REP-01
to REP-06) and integrity constraints (U-1 to U-12, R1 to R13, RI-01 to RI-35).

The dataset is designed to be deterministic: running it multiple times on an
empty test database produces identical results.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, time, timedelta
from decimal import Decimal
from typing import Sequence

from app.domain.entities.routine import RoutineStatus
from app.domain.entities.routine_structure import RoutineBlock, BlockType
from app.domain.entities.adjustment_request import RequestStatus
from app.domain.value_objects.exercise_type import ExerciseType
from app.domain.value_objects.intensity_level import IntensityLevel as VOIntensityLevel
from app.domain.value_objects.user_role import UserRole

from backend.tests.testdata.builders import (
    build_site,
    build_muscle_group,
    build_default_muscle_groups,
    build_user,
    build_trainer,
    build_client,
    build_admin,
    build_workout_program,
    build_default_workout_programs,
    build_covers,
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
)


# =============================================================================
# Dataset Constants
# =============================================================================

# Minimum quantities required by E10-01
MIN_SITES = 3
MIN_PROGRAMS = 4
MIN_MUSCLE_GROUPS = 8
MIN_ADMINS = 1
MIN_TRAINERS = 6
MIN_TRAINERS_WITH_VALIDATE = 2
MIN_CLIENTS = 60
MIN_EXERCISES = 150
MIN_ROUTINES = 40
MIN_SESSIONS = 800
MIN_ADJUSTMENT_REQUESTS = 15

# IDs are assigned deterministically for reproducibility
SITE_IDS = list(range(1, MIN_SITES + 1))
PROGRAM_IDS = list(range(1, MIN_PROGRAMS + 1))
MUSCLE_GROUP_IDS = list(range(1, MIN_MUSCLE_GROUPS + 1))
ADMIN_ID = 1
TRAINER_IDS = list(range(2, 2 + MIN_TRAINERS))  # 2-7
CLIENT_IDS = list(range(100, 100 + MIN_CLIENTS))  # 100-159
EXERCISE_IDS = list(range(1, MIN_EXERCISES + 1))
ROUTINE_IDS = list(range(1, MIN_ROUTINES + 1))
VALIDATION_IDS = list(range(1, MIN_ROUTINES + 1))  # ~one per routine
ASSIGNMENT_IDS = list(range(1, MIN_ROUTINES + 1))  # one per routine (some routines may have multiple)
SESSION_IDS = list(range(1, MIN_SESSIONS + 1))
REQUEST_IDS = list(range(1, MIN_ADJUSTMENT_REQUESTS + 1))


# =============================================================================
# Dataset Creation Functions
# =============================================================================

def create_sites() -> list[int]:
    """Create 3 sites and return their IDs."""
    sites_data = [
        (1, "Gimnasio Central", "Av. Siempre Viva 123"),
        (2, "Gimnasio Norte", "Calle del Norte 456"),
        (3, "Gimnasio Sur", "Avenida del Sur 789"),
    ]
    for id_site, name, address in sites_data:
        build_site(name=name, address=address, id_site=id_site)
    return SITE_IDS


def create_muscle_groups() -> list[MuscleGroup]:
    """Create 8 muscle groups and return their entities."""
    return build_default_muscle_groups()


def create_admin() -> User:
    """Create the single administrator."""
    return build_admin(
        name="Administrador Principal",
        email="admin@ejemplo.com",
        id_user=ADMIN_ID,
    )


def create_trainers() -> list[User]:
    """Create 6 trainers, at least 2 with can_validate capability.

    Returns list of trainer users with IDs 2-7.
    Trainers 2 and 3 will have can_validate = True for some programs.
    """
    trainer_specs = [
        (2, "Entrenador Carlos Ruiz", "carlos.ruiz@ejemplo.com", "FUERZA"),
        (3, "Entrenadora Ana López", "ana.lopez@ejemplo.com", "HIPERTROFIA"),
        (4, "Entrenador Miguel Torres", "miguel.torres@ejemplo.com", "CARDIO"),
        (5, "Entrenadora Sara Gómez", "sara.gomez@ejemplo.com", "FLEXIBILIDAD"),
        (6, "Entrenador David Martín", "david.martin@ejemplo.com", "ROOM_CHIEF"),
        (7, "Entrenadora Laura Jiménez", "laura.jimenez@ejemplo.com", "GENERAL"),
    ]
    users = []
    for tid, name, email, specialty in trainer_specs:
        user = build_user(name=name, email=email, role=UserRole.TRAINER, id_user=tid)
        build_trainer(user=user, specialty=specialty, id_trainer=tid)
        users.append(user)
    return users


def create_clients(site_ids: Sequence[int]) -> list[User]:
    """Create 60 clients distributed across the 3 sites.

    Returns list of client users with IDs 100-159.
    """
    users = []
    for i, cid in enumerate(CLIENT_IDS):
        site_id = site_ids[i % len(site_ids)]
        age = 18 + (i % 45)  # Ages 18-62
        user = build_user(
            name=f"Cliente {cid}",
            email=f"cliente{cid}@ejemplo.com",
            role=UserRole.CLIENT,
            id_user=cid,
        )
        build_client(user=user, age=age, id_site=site_id, id_client=cid)
        users.append(user)
    return users


def create_workout_programs() -> list[int]:
    """Create 4 workout programs with IDs 1-4."""
    return build_default_workout_programs()


def create_covers(program_ids: Sequence[int], muscle_group_ids: Sequence[int]) -> None:
    """Associate programs with muscle groups for balanced coverage."""
    # Program 1 (Fuerza Básica): Pecho, Espalda, Piernas, Hombros
    build_covers(program_ids[0], [muscle_group_ids[0], muscle_group_ids[1], muscle_group_ids[2], muscle_group_ids[3]])
    # Program 2 (Hipertrofia Superior): Pecho, Espalda, Hombros, Brazos
    build_covers(program_ids[1], [muscle_group_ids[0], muscle_group_ids[1], muscle_group_ids[3], muscle_group_ids[4]])
    # Program 3 (Potencia Inferior): Piernas, Glúteos, Abdomen
    build_covers(program_ids[2], [muscle_group_ids[2], muscle_group_ids[6], muscle_group_ids[5]])
    # Program 4 (Resistencia Cardiovascular): Cardio, Piernas, Abdomen
    build_covers(program_ids[3], [muscle_group_ids[7], muscle_group_ids[2], muscle_group_ids[5]])


def create_exercises(trainer_ids: Sequence[int], muscle_groups: Sequence[MuscleGroup]) -> list[Exercise]:
    """Create 150 exercises with varied type, intensity, and muscle group.

    Distribution:
    - 60 fuerza (40%)
    - 50 cardio (33%)
    - 40 flexibilidad (27%)
    - Intensities: bajo/medio/alto distributed across types
    - Each trainer creates ~25 exercises
    - All 8 muscle groups used
    """
    exercises = []
    
    # Exercise templates by type and muscle group
    exercise_templates = {
        "fuerza": [
            ("Press de banca", "Pecho"),
            ("Press inclinado", "Pecho"),
            ("Fondos en paralelas", "Pecho"),
            ("Aperturas con mancuernas", "Pecho"),
            ("Dominadas", "Espalda"),
            ("Remo con barra", "Espalda"),
            ("Remo con mancuerna", "Espalda"),
            ("Jalón al pecho", "Espalda"),
            ("Sentadilla libre", "Piernas"),
            ("Prensa de piernas", "Piernas"),
            ("Zancadas", "Piernas"),
            ("Peso muerto", "Piernas"),
            ("Press militar", "Hombros"),
            ("Elevaciones laterales", "Hombros"),
            ("Face pulls", "Hombros"),
            ("Curl de bíceps", "Brazos"),
            ("Extensiones de tríceps", "Brazos"),
            ("Curl martillo", "Brazos"),
            ("Plancha abdominal", "Abdomen"),
            ("Crunch", "Abdomen"),
            ("Elevación de piernas", "Abdomen"),
        ],
        "cardio": [
            ("Cinta de correr", "Cardio"),
            ("Bicicleta estática", "Cardio"),
            ("Elíptica", "Cardio"),
            ("Remo ergómetro", "Cardio"),
            ("Escaladora", "Cardio"),
            ("Cuerda de saltar", "Cardio"),
            ("Sprints", "Cardio"),
            ("Burpees", "Cardio"),
            ("Mountain climbers", "Cardio"),
            ("Jumping jacks", "Cardio"),
        ],
        "flexibilidad": [
            ("Estiramiento de pecho", "Pecho"),
            ("Estiramiento de dorsal", "Espalda"),
            ("Estiramiento de cuádriceps", "Piernas"),
            ("Estiramiento de isquiotibiales", "Piernas"),
            ("Estiramiento de glúteos", "Glúteos"),
            ("Estiramiento de hombros", "Hombros"),
            ("Estiramiento de tríceps", "Brazos"),
            ("Estiramiento de bíceps", "Brazos"),
            ("Estiramiento de zona lumbar", "Abdomen"),
            ("Yoga flow", "Abdomen"),
        ],
    }
    
    intensity_by_type = {
        "fuerza": ["bajo", "medio", "alto"],
        "cardio": ["bajo", "medio", "alto"],
        "flexibilidad": ["bajo", "medio"],
    }
    
    muscle_group_by_name = {mg.name: mg for mg in muscle_groups}
    
    exercise_id = 1
    
    # Calculate how many exercises per type to reach MIN_EXERCISES
    total_templates = sum(len(t) for t in exercise_templates.values())
    # Distribute proportionally: fuerza ~60, cardio ~50, flexibilidad ~40
    target_counts = {
        "fuerza": 60,
        "cardio": 50,
        "flexibilidad": 40,
    }
    
    for ex_type, templates in exercise_templates.items():
        target = target_counts[ex_type]
        intensities = intensity_by_type[ex_type]
        
        # Repeat templates as needed to reach target count
        for i in range(target):
            if exercise_id > MIN_EXERCISES:
                break
            
            # Cycle through templates
            template_idx = i % len(templates)
            name, mg_name = templates[template_idx]
            
            # Distribute exercises among trainers
            trainer_id = trainer_ids[i % len(trainer_ids)]
            # Distribute intensities
            intensity = intensities[i % len(intensities)]
            # Add variation to names to avoid duplicates (U-12)
            unique_name = f"{name} {exercise_id}"
            
            mg = muscle_group_by_name[mg_name]
            exercises.append(build_exercise(
                name=unique_name,
                exercise_type=ex_type,
                intensity=intensity,
                muscle_group=mg,
                id_trainer_creator=trainer_id,
                id_exercise=exercise_id,
            ))
            exercise_id += 1
        
        if exercise_id > MIN_EXERCISES:
            break
    
    return exercises


def create_authorisations(trainer_ids: Sequence[int], program_ids: Sequence[int]) -> None:
    """Create authorisations for trainers on programs.

    At least 2 trainers (IDs 2, 3) have can_validate on some programs.
    All trainers have can_generate on at least one program.
    """
    # Trainer 2 (Carlos) - can_generate on all, can_validate on programs 1, 2
    for pid in program_ids:
        build_authorisation(2, pid, can_generate=True, can_validate=pid in [1, 2])
    
    # Trainer 3 (Ana) - can_generate on all, can_validate on programs 2, 3
    for pid in program_ids:
        build_authorisation(3, pid, can_generate=True, can_validate=pid in [2, 3])
    
    # Trainer 4 (Miguel) - can_generate on 3, 4
    build_authorisation(4, 3, can_generate=True)
    build_authorisation(4, 4, can_generate=True)
    
    # Trainer 5 (Sara) - can_generate on 1, 4
    build_authorisation(5, 1, can_generate=True)
    build_authorisation(5, 4, can_generate=True)
    
    # Trainer 6 (David - ROOM_CHIEF) - can_generate on 1, 2, can_validate on 1, 2, 3, 4
    for pid in program_ids:
        build_authorisation(6, pid, can_generate=pid in [1, 2], can_validate=True)
    
    # Trainer 7 (Laura) - can_generate on 2, 3
    build_authorisation(7, 2, can_generate=True)
    build_authorisation(7, 3, can_generate=True)


def create_enrolments(client_ids: Sequence[int], program_ids: Sequence[int]) -> None:
    """Enroll all 60 clients in programs.

    Each client enrolled in 1-2 programs for variety.
    Ensures programs have clients for assignment testing.
    """
    for i, cid in enumerate(client_ids):
        # Each client in 1-2 programs
        num_programs = 1 + (i % 2)
        for j in range(num_programs):
            pid = program_ids[(i + j) % len(program_ids)]
            build_enrolment(cid, pid)


def create_routines(
    program_ids: Sequence[int],
    trainer_ids: Sequence[int],
    exercises: Sequence,
    muscle_groups: Sequence[MuscleGroup],
) -> list[int]:
    """Create 40 routines with varied states, structures, and replacements.

    Distribution:
    - 10 PENDING_REVIEW
    - 10 APPROVED
    - 10 REJECTED
    - 5 REPLACED (with origin references)
    - 5 DRAFT
    - Varied block structures (warmup, circuits, sets, rest)
    - Replaced routines preserve origin references
    """
    routine_ids = []
    
    # Group exercises by program's covered muscle groups for realistic routines
    # For simplicity, use all exercises but ensure variety
    ex_by_type = {}
    for ex in exercises:
        et = ex.exercise_type.value
        if et not in ex_by_type:
            ex_by_type[et] = []
        ex_by_type[et].append(ex)
    
    routine_specs = [
        # PENDING_REVIEW routines (10)
        *(CompleteRoutineSpec(
            id_workout_program=program_ids[i % len(program_ids)],
            id_trainer_creator=trainer_ids[i % 2],
            name=f"Hipertrofia tren superior · semana {i + 1}",
            status=RoutineStatus.PENDING_REVIEW,
            creation_date=date(2026, 1, 15) + timedelta(days=i),
            total_exercises=8 + (i % 5),
            intensity_level="MEDIUM",
            cardio_ratio=Decimal("0.2"),
            strength_ratio=Decimal("0.6"),
            flexibility_ratio=Decimal("0.2"),
            covered_muscle_group_ids=[1, 2, 3, 4],
            exercises=[],
            blocks=[],
            id_routine=i + 1,
        ) for i in range(10)),
        
        # APPROVED routines (10)
        *(CompleteRoutineSpec(
            id_workout_program=program_ids[i % len(program_ids)],
            id_trainer_creator=trainer_ids[i % 2],
            name=f"Fuerza básica · semana {i + 1}",
            status=RoutineStatus.APPROVED,
            creation_date=date(2026, 2, 1) + timedelta(days=i),
            total_exercises=8 + (i % 5),
            intensity_level="HIGH" if i % 2 == 0 else "MEDIUM",
            cardio_ratio=Decimal("0.15"),
            strength_ratio=Decimal("0.7"),
            flexibility_ratio=Decimal("0.15"),
            covered_muscle_group_ids=[1, 2, 3, 4],
            exercises=[],
            blocks=[],
            id_routine=11 + i,
        ) for i in range(10)),
        
        # REJECTED routines (10)
        *(CompleteRoutineSpec(
            id_workout_program=program_ids[i % len(program_ids)],
            id_trainer_creator=trainer_ids[i % 2],
            name=f"Cardio progresivo · semana {i + 1}",
            status=RoutineStatus.REJECTED,
            creation_date=date(2026, 2, 15) + timedelta(days=i),
            total_exercises=6 + (i % 4),
            intensity_level="MEDIUM",
            cardio_ratio=Decimal("0.25"),
            strength_ratio=Decimal("0.5"),
            flexibility_ratio=Decimal("0.25"),
            covered_muscle_group_ids=[1, 2, 3, 4],
            exercises=[],
            blocks=[],
            id_routine=21 + i,
        ) for i in range(10)),
        
        # REPLACED routines (5) - these will have origin references
        *(CompleteRoutineSpec(
            id_workout_program=program_ids[i % len(program_ids)],
            id_trainer_creator=trainer_ids[i % 2],
            name=f"Fuerza revisada · semana {i + 1}",
            status=RoutineStatus.REPLACED,
            creation_date=date(2026, 3, 1) + timedelta(days=i),
            total_exercises=10,
            intensity_level="HIGH",
            cardio_ratio=Decimal("0.1"),
            strength_ratio=Decimal("0.8"),
            flexibility_ratio=Decimal("0.1"),
            covered_muscle_group_ids=[1, 2, 3, 4],
            exercises=[],
            blocks=[],
            id_routine=31 + i,
            id_routine_origin=21 + i,  # Origin from rejected routines
        ) for i in range(5)),
        
        # DRAFT routines (5)
        *(CompleteRoutineSpec(
            id_workout_program=program_ids[i % len(program_ids)],
            id_trainer_creator=trainer_ids[i % 2],
            name=f"Movilidad y fuerza · semana {i + 1}",
            status=RoutineStatus.DRAFT,
            creation_date=date(2026, 3, 15) + timedelta(days=i),
            total_exercises=8,
            intensity_level="LOW",
            cardio_ratio=Decimal("0.3"),
            strength_ratio=Decimal("0.4"),
            flexibility_ratio=Decimal("0.3"),
            covered_muscle_group_ids=[1, 2, 3, 4],
            exercises=[],
            blocks=[],
            id_routine=36 + i,
        ) for i in range(5)),
    ]
    
    # Populate exercises and blocks for each routine
    for i, spec in enumerate(routine_specs):
        # Select exercises for this routine
        total = spec.total_exercises
        strength_count = max(1, int(total * 0.6))
        cardio_count = max(1, int(total * 0.2))
        flex_count = max(1, total - strength_count - cardio_count)
        
        selected_exercises = []
        # Add strength exercises
        strength_exs = ex_by_type.get("fuerza", [])
        for j in range(strength_count):
            if j < len(strength_exs):
                selected_exercises.append(strength_exs[(i * 7 + j) % len(strength_exs)])
        # Add cardio exercises
        cardio_exs = ex_by_type.get("cardio", [])
        for j in range(cardio_count):
            if j < len(cardio_exs):
                selected_exercises.append(cardio_exs[(i * 5 + j) % len(cardio_exs)])
        # Add flexibility exercises
        flex_exs = ex_by_type.get("flexibilidad", [])
        for j in range(flex_count):
            if j < len(flex_exs):
                selected_exercises.append(flex_exs[(i * 3 + j) % len(flex_exs)])
        
        # Build contains tuples
        spec.exercises = [
            (ex.id_exercise, idx + 1, 3 + (idx % 2), 10 + (idx % 3), 60 + idx * 15)
            for idx, ex in enumerate(selected_exercises[:total])
        ]
        
        # Build block structure
        spec.blocks = _build_routine_blocks(selected_exercises[:total])
        
        # Create the complete routine
        decision = spec.status
        if decision in (RoutineStatus.APPROVED, RoutineStatus.REJECTED):
            spec.status = RoutineStatus.PENDING_REVIEW
        routine = build_complete_routine(spec)
        if decision in (RoutineStatus.APPROVED, RoutineStatus.REJECTED):
            build_validation(routine.id_routine, 6, decision.value,
                             "Revisión del programa", spec.creation_date + timedelta(days=1))
        routine_ids.append(routine.id_routine)
    
    return routine_ids


def _build_routine_blocks(exercises: Sequence) -> list[RoutineBlock]:
    """Build a varied routine block structure for the given exercises.

    Note: RoutineBlock doesn't have rounds/rest_between_rounds_sec fields yet.
    We store circuit info in notes as JSON for now.
    """
    blocks = []
    order = 1
    
    # Warm-up block
    warmup_exs = [e for e in exercises if e.exercise_type == ExerciseType.FLEXIBILITY][:2]
    if warmup_exs:
        blocks.append(RoutineBlock(
            block_type=BlockType.WARM_UP,
            order=order,
            duration_seconds=480,
            children=[
                RoutineBlock(block_type=BlockType.EXERCISE, order=idx + 1, id_exercise=ex.id_exercise)
                for idx, ex in enumerate(warmup_exs)
            ],
        ))
        order += 1
    
    # Main circuit block
    strength_exs = [e for e in exercises if e.exercise_type == ExerciseType.STRENGTH][:4]
    cardio_exs = [e for e in exercises if e.exercise_type == ExerciseType.CARDIO][:2]
    main_exercises = strength_exs + cardio_exs
    
    if main_exercises:
        circuit_children = []
        for idx, ex in enumerate(main_exercises):
            circuit_children.append(RoutineBlock(
                block_type=BlockType.SET,
                order=idx + 1,
                id_exercise=ex.id_exercise,
                sets=3 + (idx % 2),
                repetitions=10 + (idx % 3) * 2,
                rest_seconds=60 + idx * 15,
            ))
        
        # Store circuit config in notes as JSON since RoutineBlock doesn't have rounds field yet
        import json
        circuit_config = {"rounds": 3, "rest_between_rounds_sec": 90}
        
        blocks.append(RoutineBlock(
            block_type=BlockType.CIRCUIT,
            order=order,
            notes=json.dumps(circuit_config),
            children=circuit_children,
        ))
        order += 1
    
    # Cool-down rest block
    blocks.append(RoutineBlock(
        block_type=BlockType.REST,
        order=order,
        duration_seconds=300,
    ))
    
    return blocks


def create_validations(routine_ids: Sequence[int], trainer_ids: Sequence[int]) -> None:
    """Create validations for routines based on their status.

    APPROVED routines: approved by trainer with can_validate
    REJECTED routines: rejected with observations
    REPLACED routines: replaced (decision = REPLACED)
    PENDING_REVIEW: no validation yet
    DRAFT: no validation
    """
    # For simplicity, we only create validations for routines that have a final decision
    # The actual validation records are created via the routine state transitions
    # This function creates the validation records directly for the dataset
    pass  # Validations are implicitly created by the state transitions in the app


def create_assignments(
    routine_ids: Sequence[int],
    client_ids: Sequence[int],
    program_ids: Sequence[int],
) -> tuple[list[int], dict[int, date]]:
    """Create assignments for routines to clients.

    Only APPROVED routines can be assigned.
    Each routine assigned to 1-3 clients.
    No duplicate routine-client pairs.
    Returns (assignment_ids, assignment_dates_mapping).
    """
    assignment_ids = []
    assignment_dates = {}
    aid = 1
    
    # Filter to routines that can be assigned (APPROVED)
    # IDs 11-20 are the ten approved routines in create_routines.
    for i, rid in enumerate(routine_ids[10:20]):
        eligible = client_ids[i % len(program_ids)::len(program_ids)]
        for j in range(6):
            cid = eligible[(i + j) % len(eligible)]
            assignment_date = date(2026, 4, 1) + timedelta(days=i * 2)
            assignment = build_assignment(
                id_routine=rid,
                id_client=cid,
                assignment_date=assignment_date,
                id_assignment=aid,
            )
            assignment_ids.append(assignment.id_assignment)
            assignment_dates[assignment.id_assignment] = assignment_date
            aid += 1
    
    return assignment_ids, assignment_dates


def create_sessions(assignment_ids: Sequence[int], assignment_dates: dict[int, date]) -> int:
    """Create 800+ sessions across assignments.

    Mix of completed and incomplete sessions.
    Multiple sessions per assignment on different dates.
    Session dates are guaranteed to be on or after assignment date.
    """
    session_id = 1
    session_count = 0
    
    # Calculate sessions needed per assignment to reach MIN_SESSIONS
    # Use a slightly higher multiplier to ensure we reach 800+
    sessions_per_assignment = max(15, (MIN_SESSIONS + len(assignment_ids) - 1) // len(assignment_ids))
    
    for aid in assignment_ids:
        if session_count >= MIN_SESSIONS:
            break
            
        assignment_date = assignment_dates.get(aid, date(2026, 4, 5))
        
        for i in range(sessions_per_assignment):
            if session_count >= MIN_SESSIONS:
                break
            
            # Ensure session date is on or after assignment date
            session_date = assignment_date + timedelta(days=i * 2 + 1)
            start_time = time(7, 0) if i % 2 == 0 else time(18, 30)
            end_time = time(8, 15) if i % 2 == 0 else time(19, 45)
            completed = i % 3 != 0  # ~66% completed
            intensity = 5 + (i % 5) if completed else None
            
            build_training_session(
                id_assignment=aid,
                session_date=session_date,
                start_time=start_time,
                end_time=end_time,
                completed=completed,
                intensity_perceived=intensity,
                id_session=session_id,
            )
            session_id += 1
            session_count += 1
    
    return session_count


def create_adjustment_requests(
    routine_ids: Sequence[int],
    client_ids: Sequence[int],
    trainer_ids: Sequence[int],
    assignment_ids: Sequence[int],
) -> list[int]:
    """Create 15 adjustment requests with varied statuses.

    Some PENDING, IN_PROGRESS, RESOLVED, CANCELLED.
    Each with a valid assignment and trainer.
    """
    request_ids = []
    
    from backend.tests.testdata.builders import _connect
    with _connect() as conn:
        assigned = {row[0]: row[1:] for row in conn.execute(
            "SELECT id_assignment, id_routine, a.id_client, id_trainer_creator "
            "FROM assignment a JOIN routine USING(id_routine)"
        ).fetchall()}
    # Create requests for first 15 assigned routines
    for i in range(min(MIN_ADJUSTMENT_REQUESTS, len(assignment_ids))):
        aid = assignment_ids[i]
        rid, cid, tid = assigned[aid]
        
        statuses = [RequestStatus.PENDING, RequestStatus.IN_PROGRESS, RequestStatus.RESOLVED, RequestStatus.CANCELLED]
        status = statuses[i % len(statuses)]
        
        request = build_adjustment_request(
            id_client=cid,
            id_routine=rid,
            id_trainer=tid,
            reason=f"Solicitud de ajuste {i+1}: molestias en ejercicio principal",
            status=status,
            request_date=date(2026, 5, 1) + timedelta(days=i * 2),
            id_request=i + 1,
        )
        request_ids.append(request.id_request)
        
        # If resolved, create a result
        if status == RequestStatus.RESOLVED:
            # Use an existing routine ID or None
            resulting_routine = None
            build_adjustment_result(
                id_request=request.id_request,
                id_trainer_resolver=tid,
                adjustment_description=f"Ajuste realizado: se sustituyó ejercicio principal por alternativa de menor impacto",
                response_date=date(2026, 5, 3) + timedelta(days=i * 2),
                id_routine_resulting=resulting_routine,
            )
    
    return request_ids


# =============================================================================
# Main Dataset Creation Function
# =============================================================================

def create_official_dataset() -> dict:
    """Create the complete official test dataset.

    Returns a dictionary with counts and IDs for verification.
    """
    # 1. Sites (3)
    site_ids = create_sites()
    
    # 2. Muscle Groups (8)
    muscle_groups = create_muscle_groups()
    muscle_group_ids = [mg.id_muscle_group for mg in muscle_groups]
    
    # 3. Admin (1)
    admin = create_admin()
    
    # 4. Trainers (6, at least 2 with can_validate)
    trainers = create_trainers()
    trainer_ids = [t.id_user for t in trainers]
    
    # 5. Clients (60)
    clients = create_clients(site_ids)
    client_ids = [c.id_user for c in clients]
    
    # 6. Workout Programs (4)
    program_ids = create_workout_programs()
    
    # 7. Covers (program-muscle group relationships)
    create_covers(program_ids, muscle_group_ids)
    
    # 8. Exercises (150)
    exercises = create_exercises(trainer_ids, muscle_groups)
    
    # 9. Authorisations
    create_authorisations(trainer_ids, program_ids)
    
    # 10. Enrolments
    create_enrolments(client_ids, program_ids)
    
    # 11. Routines (40)
    routine_ids = create_routines(program_ids, trainer_ids, exercises, muscle_groups)
    
    # 12. Validations (created implicitly by state transitions)
    
    # 13. Assignments
    assignment_ids, assignment_dates = create_assignments(routine_ids, client_ids, program_ids)
    
    # 14. Sessions (800+)
    session_count = create_sessions(assignment_ids, assignment_dates)
    
    # 15. Adjustment Requests (15)
    request_ids = create_adjustment_requests(routine_ids, client_ids, trainer_ids, assignment_ids)
    
    return {
        "sites": len(site_ids),
        "muscle_groups": len(muscle_group_ids),
        "admins": 1,
        "trainers": len(trainer_ids),
        "trainers_with_validate": 3,  # trainers 2, 3, 6
        "clients": len(client_ids),
        "programs": len(program_ids),
        "exercises": len(exercises),
        "routines": len(routine_ids),
        "assignments": len(assignment_ids),
        "sessions": session_count,
        "adjustment_requests": len(request_ids),
    }