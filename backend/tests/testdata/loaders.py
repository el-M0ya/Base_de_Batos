"""Data Loaders for Official Test Dataset (E10-01/E10-02).

This module provides functions to load the official test dataset into
a database using the builders and dataset definitions. It separates
the loading logic from the dataset definition for reusability.
"""

from __future__ import annotations

from typing import Sequence

from backend.tests.testdata.dataset import (
    create_official_dataset,
    create_sites,
    create_muscle_groups,
    create_admin,
    create_trainers,
    create_clients,
    create_workout_programs,
    create_covers,
    create_exercises,
    create_authorisations,
    create_enrolments,
    create_routines,
    create_assignments,
    create_sessions,
    create_adjustment_requests,
)
from backend.tests.testdata.builders import (
    build_site,
    build_muscle_group,
    build_user,
    build_trainer,
    build_client,
    build_admin,
    build_workout_program,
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
)


def load_sites() -> list[int]:
    """Load 3 sites and return their IDs."""
    return create_sites()


def load_muscle_groups() -> list:
    """Load 8 muscle groups and return their entities."""
    return create_muscle_groups()


def load_admin() -> object:
    """Load the single administrator."""
    return create_admin()


def load_trainers() -> list[object]:
    """Load 6 trainers and return their user entities."""
    return create_trainers()


def load_clients(site_ids: Sequence[int]) -> list[object]:
    """Load 60 clients distributed across sites."""
    return create_clients(site_ids)


def load_workout_programs() -> list[int]:
    """Load 4 workout programs and return their IDs."""
    return create_workout_programs()


def load_covers(program_ids: Sequence[int], muscle_group_ids: Sequence[int]) -> None:
    """Associate programs with muscle groups."""
    create_covers(program_ids, muscle_group_ids)


def load_exercises(trainer_ids: Sequence[int], muscle_groups: Sequence) -> list:
    """Load 150 exercises with varied type/intensity/MG."""
    return create_exercises(trainer_ids, muscle_groups)


def load_authorisations(trainer_ids: Sequence[int], program_ids: Sequence[int]) -> None:
    """Create trainer authorisations for programs."""
    create_authorisations(trainer_ids, program_ids)


def load_enrolments(client_ids: Sequence[int], program_ids: Sequence[int]) -> None:
    """Enroll clients in programs."""
    create_enrolments(client_ids, program_ids)


def load_routines(
    program_ids: Sequence[int],
    trainer_ids: Sequence[int],
    exercises: Sequence,
    muscle_groups: Sequence,
) -> list[int]:
    """Load 40 routines with varied states and JSONB structures."""
    return create_routines(program_ids, trainer_ids, exercises, muscle_groups)


def load_assignments(
    routine_ids: Sequence[int],
    client_ids: Sequence[int],
    program_ids: Sequence[int],
) -> tuple[list[int], dict]:
    """Load assignments and return (assignment_ids, assignment_dates)."""
    return create_assignments(routine_ids, client_ids, program_ids)


def load_sessions(
    assignment_ids: Sequence[int],
    assignment_dates: dict,
) -> int:
    """Load 800+ sessions and return count."""
    return create_sessions(assignment_ids, assignment_dates)


def load_adjustment_requests(
    routine_ids: Sequence[int],
    client_ids: Sequence[int],
    trainer_ids: Sequence[int],
    assignment_ids: Sequence[int],
) -> list[int]:
    """Load 15 adjustment requests."""
    return create_adjustment_requests(routine_ids, client_ids, trainer_ids, assignment_ids)


def load_full_dataset() -> dict:
    """Load the complete official dataset in the correct order.

    Returns a dictionary with counts and IDs for verification.
    """
    # 1. Sites (3)
    site_ids = load_sites()
    
    # 2. Muscle Groups (8)
    muscle_groups = load_muscle_groups()
    muscle_group_ids = [mg.id_muscle_group for mg in muscle_groups]
    
    # 3. Admin (1)
    load_admin()
    
    # 4. Trainers (6, at least 2 with can_validate)
    trainers = load_trainers()
    trainer_ids = [t.id_user for t in trainers]
    
    # 5. Clients (60)
    clients = load_clients(site_ids)
    client_ids = [c.id_user for c in clients]
    
    # 6. Workout Programs (4)
    program_ids = load_workout_programs()
    
    # 7. Covers (program-muscle group relationships)
    load_covers(program_ids, muscle_group_ids)
    
    # 8. Exercises (150)
    exercises = load_exercises(trainer_ids, muscle_groups)
    
    # 9. Authorisations
    load_authorisations(trainer_ids, program_ids)
    
    # 10. Enrolments
    load_enrolments(client_ids, program_ids)
    
    # 11. Routines (40)
    routine_ids = load_routines(program_ids, trainer_ids, exercises, muscle_groups)
    
    # 12. Validations (created implicitly by state transitions)
    
    # 13. Assignments
    assignment_ids, assignment_dates = load_assignments(routine_ids, client_ids, program_ids)
    
    # 14. Sessions (800+)
    session_count = load_sessions(assignment_ids, assignment_dates)
    
    # 15. Adjustment Requests (15)
    request_ids = load_adjustment_requests(routine_ids, client_ids, trainer_ids, assignment_ids)
    
    return {
        "sites": len(site_ids),
        "muscle_groups": len(muscle_group_ids),
        "admins": 1,
        "trainers": len(trainer_ids),
        "trainers_with_validate": 3,
        "clients": len(client_ids),
        "programs": len(program_ids),
        "exercises": len(exercises),
        "routines": len(routine_ids),
        "assignments": len(assignment_ids),
        "sessions": session_count,
        "adjustment_requests": len(request_ids),
    }