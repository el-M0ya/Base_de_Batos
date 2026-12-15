"""Official Test Dataset Module (E10-01/E10-02).

This package provides:
- builders: Reusable database builders for all domain entities
- dataset: Official test dataset definition with deterministic data
- loaders: Modular loading functions for the official dataset
- factories: Edge case and variation factories for testing constraints
- test_dataset_consistency: Unit tests validating dataset correctness

The dataset is designed to be independent from the frontend demo seed
and provides sufficient data to verify all informational queries (REP-01
to REP-06) and integrity constraints (U-1 to U-12, R1 to R13, RI-01
to RI-35).

Minimum quantities:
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

Usage:
    from backend.tests.testdata.dataset import create_official_dataset
    from backend.tests.testdata.loaders import load_full_dataset
    from backend.tests.integration.support.database import apply_schema_scripts

    apply_schema_scripts()
    result = create_official_dataset()
    # or for modular loading:
    # result = load_full_dataset()
"""

from backend.tests.testdata.builders import *
from backend.tests.testdata.dataset import *
from backend.tests.testdata.factories import *
from backend.tests.testdata.loaders import *

__all__ = [
    # Builders
    "build_site",
    "build_muscle_group",
    "build_user",
    "build_trainer",
    "build_client",
    "build_admin",
    "build_workout_program",
    "build_covers",
    "build_exercise",
    "build_authorisation",
    "build_enrolment",
    "build_routine_parameters",
    "build_routine",
    "build_routine_contains",
    "build_routine_structure",
    "build_validation",
    "build_assignment",
    "build_training_session",
    "build_adjustment_request",
    "build_adjustment_result",
    "build_complete_routine",
    "CompleteRoutineSpec",
    # Dataset
    "create_official_dataset",
    # Loaders
    "load_sites",
    "load_muscle_groups",
    "load_admin",
    "load_trainers",
    "load_clients",
    "load_workout_programs",
    "load_covers",
    "load_exercises",
    "load_authorisations",
    "load_enrolments",
    "load_routines",
    "load_assignments",
    "load_sessions",
    "load_adjustment_requests",
    "load_full_dataset",
    # Factories
    "create_duplicate_exercise_scenario",
    "create_exercise_same_name_different_muscle_group",
    "create_routine_with_invalid_proportions",
    "create_routine_with_zero_exercises",
    "create_exercise_with_zero_order",
    "create_duplicate_routine_client_assignment",
    "create_session_before_assignment",
    "create_session_with_end_before_start",
    "create_adjustment_request_while_pending_exists",
    "create_adjustment_result_wrong_trainer",
    "create_routine_replacement_chain",
    "create_program_without_routines",
    "create_exercises_never_used",
    "create_client_not_enrolled_in_program",
    "create_trainer_without_authorisation",
    "create_invalid_routine_status_transition",
    "create_validation_without_observations_on_rejection",
    "create_routine_variations",
    "build_varied_routine_block_structure",
    "RoutineVariation",
]