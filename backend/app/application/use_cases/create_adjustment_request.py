"""Use case for creating a routine adjustment request (issue E8-07).

The checks and the insert use repositories bound to the same request
transaction, so a caller opening a ``TransactionManager`` block gets one atomic
unit of work.
"""

from __future__ import annotations

from app.application.dto.adjustment_dto import (
    CreateAdjustmentRequestInputDTO,
    CreateAdjustmentRequestOutputDTO,
)
from app.application.dto.actor import ActorDTO
from app.application.exceptions import BusinessRuleViolation, ResourceNotFound
from app.domain.entities.adjustment_request import AdjustmentRequest
from app.domain.exceptions.domain_exceptions import (
    DomainException,
    PendingRequestAlreadyExists,
    RequestNotAllowed,
)
from app.domain.repositories.adjustment_repository import AdjustmentRepository
from app.domain.repositories.assignment_repository import AssignmentRepository


class CreateAdjustmentRequestUseCase:
    """Request an adjustment to a routine assigned to the client."""

    def __init__(
        self,
        adjustment_repository: AdjustmentRepository,
        assignment_repository: AssignmentRepository,
    ) -> None:
        self._adjustments = adjustment_repository
        self._assignments = assignment_repository

    async def execute(
        self, input_dto: CreateAdjustmentRequestInputDTO
    ) -> CreateAdjustmentRequestOutputDTO:
        """Validate the request and persist it once every rule passes."""
        actor = input_dto.actor

        # Only clients can request adjustments.
        if not actor.is_client():
            raise BusinessRuleViolation("only clients can request adjustments.")

        # The routine must be assigned to the client.
        assignment = await self._assignments.find_by_routine_and_client(
            input_dto.id_routine, actor.id_user
        )
        if assignment is None:
            raise BusinessRuleViolation(
                f"The routine {input_dto.id_routine} is not assigned to the "
                f"client {actor.id_user}."
            )

        # No pending request may already exist for the same client/routine.
        pending = await self._adjustments.find_pending_for_client_and_routine(
            actor.id_user, input_dto.id_routine
        )
        if pending is not None:
            raise PendingRequestAlreadyExists(input_dto.id_routine)

        try:
            request = AdjustmentRequest(
                id_client=actor.id_user,
                id_routine=input_dto.id_routine,
                id_trainer=input_dto.id_trainer,
                reason=input_dto.reason,
                request_date=input_dto.request_date,
            )
            request.validate_for(
                routine_is_assigned_to_client=True,
                has_pending_request_for_same_routine=False,
            )
        except DomainException as error:
            raise BusinessRuleViolation(str(error)) from error

        saved = await self._adjustments.save_request(request)
        return CreateAdjustmentRequestOutputDTO(
            id_request=saved.id_request,
            id_client=saved.id_client,
            id_routine=saved.id_routine,
            id_trainer=saved.id_trainer,
            reason=saved.reason,
            request_date=saved.request_date,
            status=saved.status,
        )
