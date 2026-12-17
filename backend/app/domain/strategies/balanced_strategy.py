"""Balanced routine-generation strategy (issue E6-01).

Selects exercises so that the number of exercises per type respects the
requested proportions (which sum to 1) and the total number of exercises, while
only using exercises whose muscle group is covered by the program (R9).
"""

from __future__ import annotations

from decimal import Decimal
from collections.abc import Mapping
from app.domain.value_objects.intensity_level import IntensityLevel

from app.domain.entities.routine_structure import BlockType, RoutineBlock
from app.domain.exceptions.domain_exceptions import InvalidParameters
from app.domain.strategies.routine_generation_strategy import (
    GeneratedExercise,
    RoutineGenerationRequest,
    RoutineGenerationResult,
    RoutineGenerationStrategy,
)
from app.domain.value_objects.exercise_type import ExerciseType

# Default prescription when the request does not specify per-exercise values.
# Demo volume scale. Preserve the existing high-intensity prescription.
SETS_BY_INTENSITY = {IntensityLevel.LOW: 1, IntensityLevel.MEDIUM: 2, IntensityLevel.HIGH: 3}
DEFAULT_REPETITIONS = 10
DEFAULT_REST_SECONDS = 60


def _distribute_by_largest_remainder(
    total: int, proportions: Mapping[ExerciseType, Decimal]
) -> dict[ExerciseType, int]:
    """Distribute ``total`` items across exercise types (largest-remainder method).

    Guarantees the returned counts sum exactly to ``total`` and stay as close as
    possible to ``total * proportion`` for each type.
    """
    exact = {
        exercise_type: Decimal(total) * proportion
        for exercise_type, proportion in proportions.items()
    }
    counts = {exercise_type: int(value) for exercise_type, value in exact.items()}
    remaining = total - sum(counts.values())

    # Give the leftover slots to the types with the largest fractional remainders.
    ordered_types = sorted(
        exact.keys(),
        key=lambda exercise_type: (
            exact[exercise_type] - counts[exercise_type],
            str(exercise_type.value),
        ),
        reverse=True,
    )
    for exercise_type in ordered_types[:remaining]:
        counts[exercise_type] += 1

    return counts


class BalancedRoutineGenerationStrategy(RoutineGenerationStrategy):
    """Generates a routine whose type distribution matches the requested proportions.

    The strategy:

    1. Filters candidates to the muscle groups covered by the program (R9).
    2. Distributes ``total_exercises`` across exercise types according to
       ``exercise_type_proportions`` (which sum to 1).
    3. Raises :class:`InvalidParameters` naming the type that could not be filled
       when there are not enough candidates of a given type (CA-06).
    """

    _name = "balanced"

    @property
    def name(self) -> str:
        return self._name

    def generate(self, request: RoutineGenerationRequest) -> RoutineGenerationResult:
        covered_ids = {
            group.id_muscle_group for group in request.covered_muscle_groups
        }

        candidates = [
            exercise
            for exercise in request.candidate_exercises
            if not covered_ids
            or exercise.muscle_group.id_muscle_group in covered_ids
        ]

        target_count_by_type = _distribute_by_largest_remainder(
            request.total_exercises, request.exercise_type_proportions
        )

        # Match groups to exercise types with remaining capacity. If a group
        # can only use a full type, move a previously matched group elsewhere.
        available = {
            kind: {ex.muscle_group.id_muscle_group for ex in candidates if ex.exercise_type is kind}
            for kind, count in target_count_by_type.items() if count
        }
        matched: dict[ExerciseType, list[int]] = {kind: [] for kind in available}

        def place(group: int, seen: set[ExerciseType]) -> bool:
            for kind, groups in available.items():
                if kind in seen or group not in groups:
                    continue
                seen.add(kind)
                bucket = matched[kind]
                if len(bucket) < target_count_by_type[kind]:
                    bucket.append(group)
                    return True
                for index, previous in enumerate(bucket):
                    if place(previous, seen):
                        bucket[index] = group
                        return True
            return False

        for group in sorted(g for g in covered_ids if g is not None):
            place(group, set())

        selected: list[GeneratedExercise] = []
        order = 1

        for exercise_type, needed in target_count_by_type.items():
            if needed == 0:
                continue

            by_type = [
                exercise
                for exercise in candidates
                if exercise.exercise_type is exercise_type
            ]

            if len(by_type) < needed:
                raise InvalidParameters(
                    f"Not enough {exercise_type.value} exercises: "
                    f"{needed} required by the proportions, "
                    f"{len(by_type)} available in the covered muscle groups."
                )

            required = set(matched[exercise_type])
            chosen = []
            remaining = []
            for candidate in by_type:
                group_id = candidate.muscle_group.id_muscle_group
                if group_id is not None and group_id in required:
                    chosen.append(candidate)
                    required.remove(group_id)
                else:
                    remaining.append(candidate)
            chosen.extend(remaining[:needed - len(chosen)])

            for exercise in chosen:
                selected.append(
                    GeneratedExercise(
                        exercise=exercise,
                        order=order,
                        sets=SETS_BY_INTENSITY[request.target_intensity],
                        repetitions=DEFAULT_REPETITIONS,
                        rest_seconds=DEFAULT_REST_SECONDS,
                    )
                )
                order += 1

        blocks = [
            RoutineBlock(
                block_type=BlockType.SET,
                order=item.order,
                id_exercise=item.exercise.id_exercise,
                sets=item.sets,
                repetitions=item.repetitions,
                rest_seconds=item.rest_seconds,
            )
            for item in selected
        ]

        return RoutineGenerationResult(
            exercises=tuple(selected),
            block_structure=tuple(blocks),
        )
