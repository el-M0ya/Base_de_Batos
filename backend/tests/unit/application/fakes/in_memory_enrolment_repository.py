"""In-memory enrollment repository for application use-case tests."""

from __future__ import annotations

from dataclasses import replace
from datetime import date

from app.domain.entities.enrolment import Enrolment
from app.domain.repositories.enrolment_repository import EnrolmentRepository


class InMemoryEnrolmentRepository(EnrolmentRepository):
    def __init__(self, clients: set[int] | None = None, programs: set[int] | None = None):
        self.clients = set(clients or {1})
        self.programs = set(programs or {10, 11})
        self.enrolments: list[Enrolment] = []

    async def client_exists(self, id_client: int) -> bool:
        return id_client in self.clients

    async def workout_program_exists(self, id_workout_program: int) -> bool:
        return id_workout_program in self.programs

    async def get(self, id_client: int, id_workout_program: int) -> Enrolment | None:
        return next((item for item in self.enrolments
                     if item.id_client == id_client
                     and item.id_workout_program == id_workout_program), None)

    async def create(self, enrolment: Enrolment) -> Enrolment:
        self.enrolments.append(enrolment)
        return enrolment

    async def list_for_client(self, id_client: int) -> list[Enrolment]:
        return [item for item in self.enrolments if item.id_client == id_client]

    async def list(
        self,
        id_client: int | None = None,
        id_workout_program: int | None = None,
    ) -> list[Enrolment]:
        return [
            item
            for item in self.enrolments
            if (id_client is None or item.id_client == id_client)
            and (
                id_workout_program is None
                or item.id_workout_program == id_workout_program
            )
        ]

    async def delete(self, id_client: int, id_workout_program: int) -> bool:
        before = len(self.enrolments)
        self.enrolments = [
            item
            for item in self.enrolments
            if (item.id_client, item.id_workout_program)
            != (id_client, id_workout_program)
        ]
        return len(self.enrolments) != before

    async def update(
        self,
        id_client: int,
        id_workout_program: int,
        enrollment_date: date | None = None,
    ) -> Enrolment | None:
        for index, item in enumerate(self.enrolments):
            if (item.id_client, item.id_workout_program) == (
                id_client,
                id_workout_program,
            ):
                if enrollment_date is not None:
                    item = replace(item, enrollment_date=enrollment_date)
                    self.enrolments[index] = item
                return item
        return None
