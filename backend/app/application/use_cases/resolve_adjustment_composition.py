"""Atomically resolve a routine adjustment with an edited composition."""

from __future__ import annotations

from datetime import date
from decimal import Decimal, ROUND_DOWN
from app.domain.value_objects.exercise_type import ExerciseType
from typing import Sequence

from app.application.exceptions import AdjustmentWorkflowError
from app.application.dto.actor import ActorDTO
from app.domain.entities.adjustment_request import RequestStatus
from app.domain.entities.adjustment_result import AdjustmentResult
from app.domain.entities.assignment import Assignment
from app.domain.entities.routine import Routine, RoutineStatus
from app.domain.entities.routine_parameters import RoutineParameters
from app.domain.entities.routine_structure import BlockType, RoutineBlock, RoutineStructure
from app.domain.exceptions.domain_exceptions import DomainException
from app.domain.repositories.adjustment_repository import AdjustmentRepository
from app.domain.repositories.assignment_repository import AssignmentRepository
from app.domain.repositories.enrolment_repository import EnrolmentRepository
from app.domain.repositories.routine_repository import RoutineRepository
from app.domain.repositories.workout_program_repository import WorkoutProgramRepository


class ResolveAdjustmentCompositionUseCase:
    """Create and assign an approved successor routine in the same transaction."""

    def __init__(
        self,
        adjustments: AdjustmentRepository,
        assignments: AssignmentRepository,
        routines: RoutineRepository,
        enrolments: EnrolmentRepository,
        programs: WorkoutProgramRepository,
    ) -> None:
        self._adjustments = adjustments
        self._assignments = assignments
        self._routines = routines
        self._enrolments = enrolments
        self._programs = programs

    async def execute(
        self,
        *,
        actor: ActorDTO,
        id_request: int,
        id_trainer_resolver: int,
        description: str,
        composition: Sequence[dict[str, int]],
        response_date: date | None = None,
    ) -> dict[str, int | str]:
        if not actor.is_trainer() or actor.id_user != id_trainer_resolver:
            raise AdjustmentWorkflowError(
                "TRAINER_MISMATCH", 403, "Only the authenticated selected trainer can resolve this request."
            )

        request = await self._adjustments.find_by_id(id_request)
        if request is None:
            raise AdjustmentWorkflowError("REQUEST_NOT_FOUND", 404, "Adjustment request not found.")
        if request.id_trainer != actor.id_user:
            raise AdjustmentWorkflowError(
                "TRAINER_MISMATCH", 403, "This request is assigned to another trainer."
            )
        if request.status not in (RequestStatus.PENDING, RequestStatus.IN_PROGRESS):
            raise AdjustmentWorkflowError(
                "REQUEST_NOT_OPEN", 409, "The adjustment request is already closed."
            )

        today = response_date or date.today()
        assignment = await self._assignments.find_by_routine_and_client(
            request.id_routine, request.id_client
        )
        if assignment is None or not assignment.is_active(today):
            raise AdjustmentWorkflowError(
                "ROUTINE_NOT_ASSIGNED", 422, "The original routine is no longer assigned to this client."
            )
        loaded = await self._routines.get_complete(request.id_routine)
        if loaded is None:
            raise AdjustmentWorkflowError("REQUEST_NOT_FOUND", 404, "The original routine was not found.")
        original, _original_structure = loaded

        authorization = await self._programs.get_authorisation(
            actor.id_user, original.id_workout_program
        )
        if authorization is None or not authorization.allows_generation_on(today):
            raise AdjustmentWorkflowError(
                "TRAINER_MISMATCH", 403, "The trainer is no longer authorized for this program."
            )
        if await self._enrolments.get(request.id_client, original.id_workout_program) is None:
            raise AdjustmentWorkflowError(
                "ROUTINE_NOT_ASSIGNED", 422, "The client is no longer enrolled in this program."
            )

        normalized = self._validate_composition(composition, original.contains or [])
        if original.parameters is None or original.id_routine is None:
            raise AdjustmentWorkflowError(
                "INVALID_COMPOSITION", 422, "The original routine has no complete parameters."
            )
        try:
            original_items = {item["id_exercise"]: item for item in original.contains or []}
            retained = [original_items[item["id_exercise"]] for item in normalized]
            snapshot = original.parameters
            if len(retained) != len(original_items):
                kinds = [ExerciseType.from_value(item["exercise_type"]) for item in retained]
                def percentage(kind: ExerciseType) -> Decimal:
                    return (Decimal(100 * kinds.count(kind)) / len(kinds)).quantize(
                        Decimal("0.01"), rounding=ROUND_DOWN
                    )
                snapshot = RoutineParameters(
                    id_routine=1,
                    total_exercises=len(retained),
                    intensity_level=original.parameters.intensity_level,
                    cardio_ratio=percentage(ExerciseType.CARDIO),
                    strength_ratio=percentage(ExerciseType.STRENGTH),
                    flexibility_ratio=percentage(ExerciseType.FLEXIBILITY),
                    covered_muscle_group_ids=sorted({item["id_muscle_group"] for item in retained}),
                )
            routine = Routine(
                id_workout_program=original.id_workout_program,
                id_trainer_creator=actor.id_user,
                name=f"{original.name[:88].rstrip()} (ajustada)",
                status=RoutineStatus.APPROVED,
                creation_date=today,
                id_client=request.id_client,
                id_routine_origin=original.id_routine,
                parameters=snapshot,
                contains=normalized,
            )
            structure = RoutineStructure(
                id_routine=1,
                blocks=[
                    RoutineBlock(
                        block_type=BlockType.SET,
                        order=item["execution_order"],
                        id_exercise=item["id_exercise"],
                        sets=item["sets"],
                        repetitions=item["repetitions"],
                        rest_seconds=item["rest_time_seconds"],
                    )
                    for item in normalized
                ],
            )
        except DomainException as error:
            raise AdjustmentWorkflowError("INVALID_COMPOSITION", 422, str(error)) from error

        saved_routine = await self._routines.save(routine, structure)
        if saved_routine.id_routine is None:
            raise AdjustmentWorkflowError(
                "INVALID_COMPOSITION", 422, "The adjusted routine could not be persisted."
            )
        if assignment.id_assignment is None:
            raise AdjustmentWorkflowError(
                "ROUTINE_NOT_ASSIGNED", 422, "The original assignment has no identifier."
            )
        await self._assignments.close_assignment(assignment.id_assignment, today)
        await self._assignments.save(
            Assignment(
                id_routine=saved_routine.id_routine,
                id_client=request.id_client,
                assignment_date=today,
            )
        )

        result = AdjustmentResult(
            id_request=id_request,
            id_trainer_resolver=actor.id_user,
            adjustment_description=description,
            response_date=today,
            id_routine_resulting=saved_routine.id_routine,
        )
        try:
            result.validate_for(request)
            result.resolve_request(request)
        except DomainException as error:
            raise AdjustmentWorkflowError("REQUEST_NOT_OPEN", 409, str(error)) from error
        await self._adjustments.save_result(result)
        await self._adjustments.save_request(request)
        return {"id_request": id_request, "id_routine_resulting": saved_routine.id_routine}

    @staticmethod
    def _validate_composition(
        requested: Sequence[dict[str, int]], original: list[dict]
    ) -> list[dict[str, int]]:
        original_ids = {int(item["id_exercise"]) for item in original}
        if not requested:
            raise AdjustmentWorkflowError(
                "INVALID_COMPOSITION", 422, "The adjusted composition cannot be empty."
            )
        ordered = sorted(requested, key=lambda item: item["execution_order"])
        exercise_ids: set[int] = set()
        normalized: list[dict[str, int]] = []
        for index, item in enumerate(ordered, start=1):
            exercise_id = item["id_exercise"]
            if (
                exercise_id not in original_ids
                or exercise_id in exercise_ids
                or item["execution_order"] != index
                or item["sets"] <= 0
                or item["repetitions"] <= 0
                or item["rest_seconds"] < 0
            ):
                raise AdjustmentWorkflowError(
                    "INVALID_COMPOSITION",
                    422,
                    "Use unique original exercises, consecutive order values, positive sets/repetitions, and non-negative rest.",
                )
            exercise_ids.add(exercise_id)
            normalized.append(
                {
                    "id_exercise": exercise_id,
                    "execution_order": index,
                    "sets": item["sets"],
                    "repetitions": item["repetitions"],
                    "rest_time_seconds": item["rest_seconds"],
                }
            )
        return normalized
