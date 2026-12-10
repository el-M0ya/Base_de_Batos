"""Deprecated: error handling now lives in ``app.adapters.routers._errors``.

This file is kept empty to avoid breaking any lingering imports. All
application/domain errors are translated to the uniform
``{"message", "code", "details}`` contract by ``install_error_handlers``.
"""
