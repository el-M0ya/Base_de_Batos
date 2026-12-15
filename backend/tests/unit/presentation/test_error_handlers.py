"""Unit tests for the stable HTTP error contract."""

from __future__ import annotations

import json
import unittest

from fastapi import HTTPException, Request

from app.adapters.routers._errors import (
    http_exception_handler,
    unhandled_exception_handler,
    to_http_exception,
)
from app.application.exceptions import (
    ApplicationError,
    AuthenticationFailed,
    BusinessRuleViolation,
    DuplicateResource,
    InvalidInput,
    InvalidToken,
    PermissionDenied,
    ResourceNotFound,
)

request = Request(
    {"type": "http", "method": "GET", "path": "/test", "headers": []}
)


def body(response: object) -> dict:
    content = getattr(response, "body", None)
    if not isinstance(content, bytes):
        raise AssertionError("Expected a JSON response body.")
    value = json.loads(content.decode("utf-8"))
    if not isinstance(value, dict):
        raise AssertionError("Expected a JSON object response body.")
    return value


class ErrorHandlerTests(unittest.IsolatedAsyncioTestCase):
    """Verify application error mappings."""

    async def assert_mapping(
        self, error: ApplicationError, status_code: int, code: str
    ) -> None:
        http_error = to_http_exception(error)
        response = await http_exception_handler(request, http_error)
        self.assertEqual(response.status_code, status_code)
        payload = body(response)
        self.assertEqual(payload["code"], code)

    async def test_not_found(self) -> None:
        await self.assert_mapping(
            ResourceNotFound("exercise", 1), 404, "EXERCISE_NOT_FOUND"
        )

    async def test_duplicate(self) -> None:
        await self.assert_mapping(
            DuplicateResource("exercise", "same name"), 409, "EXERCISE_DUPLICATE"
        )

    async def test_permission_denied(self) -> None:
        await self.assert_mapping(
            PermissionDenied("trainer required"), 403, "PERMISSION_DENIED"
        )

    async def test_invalid_input(self) -> None:
        await self.assert_mapping(InvalidInput("invalid name"), 422, "INVALID_INPUT")

    async def test_authentication_failed(self) -> None:
        await self.assert_mapping(
            AuthenticationFailed("Invalid email or password."), 401, "AUTHENTICATION_FAILED"
        )

    async def test_invalid_token(self) -> None:
        await self.assert_mapping(
            InvalidToken("The access token is invalid."), 401, "INVALID_TOKEN"
        )

    async def test_business_rule(self) -> None:
        await self.assert_mapping(
            BusinessRuleViolation("not allowed"), 409, "BUSINESS_RULE_VIOLATION"
        )

    async def test_unexpected_error_is_generic(self) -> None:
        response = await unhandled_exception_handler(
            request, RuntimeError("internal database detail")
        )
        self.assertEqual(response.status_code, 500)
        payload = body(response)
        self.assertEqual(payload["code"], "INTERNAL_ERROR")
        self.assertEqual(
            payload["message"], "An unexpected error occurred."
        )
