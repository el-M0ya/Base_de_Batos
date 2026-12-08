"""Use case for resolving an adjustment request with a result (issue E8-07).

The checks and the insert use repositories bound to the same request
transaction, so a caller opening a ``TransactionManager`` block gets one atomic
unit of work.
"""

from __future__ import annotations

from app.application.dto.adjustment_dto import (
    ResolveAdjustmentRequestInputDTO,
    ResolveAdjustmentRequestOutputDTO,
)
from app.application.dto.actor import ActorDTO
from app.application.exceptions import BusinessRuleViolation, ResourceNotFound
from app.domain.entities.adjustment_result import AdjustmentResult
from app.domain.exceptions.domain_exceptions import (
    AdjustmentResultNotAllowed,
    AdjustmentTrainerMismatch,
    DomainException,
    ResultBeforeRequest,
)
from app.domain.repositories.adjustment_repository import AdjustmentRepository


class ResolveAdjustmentRequestUseCase:
    """Resolve a pending adjustment request by recording its result."""

    def __init__(
        self,
        adjustment_repository: AdjustmentRepository,
    ) -> None:
        self._adjustments = adjustment_repository

    async def execute(
        self, input_dto: ResolveAdjustmentRequestInputDTO
    ) -> ResolveAdjustmentRequestOutputDTO:
        """Validate the result against the request and persist it atomically."""
        actor = input_dto.actor

        # Only trainers can resolve adjustments.
        if not actor.is_trainer():
            raise BusinessRuleViolation("only trainers can resolve adjustments.")

        request = await self._adjustments.find_by_id(input_dto.id_request)
        if request is None:
            raise ResourceNotFound("adjustment request", input_dto.id_request)

        try:
            result = AdjustmentResult(
                id_request=request.id_request,
                id_trainer_resolver=actor.id_user,
                adjustment_description=input_dto.adjustment_description,
                response_date=input_dto.response_date,
                id_routine_resulting=input_dto.id_routine_resulting,
            )
            result.validate_for(request)
            result.resolve_request(request)
        except DomainException as error:
            raise BusinessRuleViolation(str(error)) from error

        # Persist the result and the resolved request status in the same unit
        # of work.
        saved = await self._adjustments.save_result(result)
        await self._adjustments.save_request(request)

        return ResolveAdjustmentRequestOutputDTO(
            id_request=saved.id_request,
            id_trainer_resolver=saved.id_trainer_resolver,
            adjustment_description=saved.adjustment_description,
            response_date=saved.response_date,
            id_routine_resulting=saved.id_routine_resulting,
        )
