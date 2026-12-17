"""Pytest bootstrap for the backend.

Integration tests and the official dataset import through the repository
root (``backend.tests...``), so the root must be importable when pytest runs
from ``backend/`` as CI does.
"""

import sys
from pathlib import Path

_REPOSITORY_ROOT = str(Path(__file__).resolve().parent.parent)
if _REPOSITORY_ROOT not in sys.path:
    sys.path.insert(0, _REPOSITORY_ROOT)
