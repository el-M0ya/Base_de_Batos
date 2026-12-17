"""Use case: retrieve a client's active routine with parameters, composition
and JSONB structure (issue E8-02).

Delegates to an optimized SQL repository that performs a single parameterized
JOIN across assignment, routine, parameters_routine, contains and
routine_structure. The use case enforces that clients can only consult their
own routines; administrators may consult any client.
"""

from __future__ import annotations

from datetime import date
from typing import Optional

from app.application.dto.actor import ActorDTO
from app.application.dto.client_routine_dto import (
    ClientActiveRoutineOutputDTO,
    GetClientActiveRoutineInputDTO,
)
from app.application.exceptions import PermissionDenied, ResourceNotFound
from app.domain.entities.routine import RoutineStatus
from app.domain.repositories.client_active_routine_repository import ClientActiveRoutineRepository


class GetClientActiveRoutineUseCase:
    """Retrieve the active routine assigned to a client."""

    def __init__(
        self,
        assignment_repository: ClientActiveRoutineRepository,
    ) -> None:
        self._assignments = assignment_repository

    async def execute(
        self, input_dto: GetClientActiveRoutineInputDTO
    ) -> ClientActiveRoutineOutputDTO:
        """Return the client's active routine or raise ``ResourceNotFound``.

        Clients may only retrieve their own active routine. Administrators may
        retrieve any client's active routine.
        """
        actor = input_dto.actor
        id_client = input_dto.id_client

        if not actor.is_admin() and actor.id_user != id_client:
            raise PermissionDenied(
                "clients can only consult their own active routine; "
                f"the actor (id={actor.id_user}, role={actor.role.value}) "
                f"requested client id={id_client}."
            )

        result = await self._assignments.get_active_routine_for_client(
            id_client, input_dto.on_date
        )
        if result is None:
            raise ResourceNotFound(
                "active routine", f"client {id_client}"
            )

        routine, parameters, composition, structure = result

        return ClientActiveRoutineOutputDTO(
            id_routine=routine.id_routine,
            name=routine.name,
            id_workout_program=routine.id_workout_program,
            id_trainer_creator=routine.id_trainer_creator,
            creation_date=routine.creation_date,
            status=routine.status.value,
            parameters=parameters,
            composition=composition,
            structure=structure,
        )
