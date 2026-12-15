"""In-memory adjustment repository for application use-case tests."""

from __future__ import annotations

from dataclasses import replace
from typing import Optional

from app.domain.entities.adjustment_request import AdjustmentRequest, RequestStatus
from app.domain.entities.adjustment_result import AdjustmentResult
from app.domain.repositories.adjustment_repository import AdjustmentRepository


class InMemoryAdjustmentRepository(AdjustmentRepository):
    """Dictionary-backed adjustment store with configurable save failures."""

    def __init__(self) -> None:
        self.requests: dict[int, AdjustmentRequest] = {}
        self.results: dict[int, AdjustmentResult] = {}
        self.save_calls = 0
        self.fail_on_save_request: Optional[Exception] = None
        self.fail_on_save_result: Optional[Exception] = None
        self._next_id = 1

    async def save_request(
        self, request: AdjustmentRequest
    ) -> AdjustmentRequest:
        self.save_calls += 1
        if self.fail_on_save_request is not None:
            raise self.fail_on_save_request

        if request.id_request is None:
            saved = replace(request, id_request=self._next_id)
            self._next_id += 1
        else:
            saved = request
            self._next_id = max(self._next_id, saved.id_request + 1)
        self.requests[saved.id_request] = saved
        return saved

    async def find_pending_for_client_and_routine(
        self, id_client: int, id_routine: int
    ) -> Optional[AdjustmentRequest]:
        return next(
            (
                request
                for request in self.requests.values()
                if request.id_client == id_client
                and request.id_routine == id_routine
                and request.status in (RequestStatus.PENDING, RequestStatus.IN_PROGRESS)
            ),
            None,
        )

    async def find_by_id(self, id_request: int) -> Optional[AdjustmentRequest]:
        return self.requests.get(id_request)

    async def save_result(self, result: AdjustmentResult) -> AdjustmentResult:
        self.save_calls += 1
        if self.fail_on_save_result is not None:
            raise self.fail_on_save_result

        saved = replace(result)
        self.results[saved.id_request] = saved
        return saved
