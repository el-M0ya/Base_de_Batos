"""Unit tests for FastAPI dependency providers in app.adapters.dependencies."""

from __future__ import annotations

import unittest
from unittest.mock import Mock

from app.adapters.dependencies import (
    get_informational_performance_reports_query,
    get_informational_reports_query,
    get_list_routine_validations_use_case,
)
from app.application.use_cases.list_routine_validations import (
    ListRoutineValidationsUseCase,
)
from app.infrastructure.persistence.queries.informational_performance_reports_sql import (
    InformationalPerformanceReportsSql,
)
from app.infrastructure.persistence.queries.informational_reports_sql import (
    InformationalReportsSql,
)


class ListRoutineValidationsUseCaseProviderTests(unittest.IsolatedAsyncioTestCase):
    async def test_provider_returns_use_case_instance(self) -> None:
        routines = Mock()
        authorisations = Mock()

        generator = get_list_routine_validations_use_case(
            routines=routines, authorisations=authorisations
        )
        use_case = await generator.__anext__()

        self.assertIsInstance(use_case, ListRoutineValidationsUseCase)
        self.assertIs(use_case._routines, routines)
        self.assertIs(use_case._authorisations, authorisations)

        with self.assertRaises(StopAsyncIteration):
            await generator.__anext__()



class ReportQueryProviderTests(unittest.TestCase):
    def test_providers_build_the_sql_report_adapters(self) -> None:
        tm = Mock()

        reports = get_informational_reports_query(tm=tm)
        performance = get_informational_performance_reports_query(tm=tm)

        self.assertIsInstance(reports, InformationalReportsSql)
        self.assertIsInstance(performance, InformationalPerformanceReportsSql)


if __name__ == "__main__":
    unittest.main()
