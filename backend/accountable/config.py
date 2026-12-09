"""Settings and the app's notion of "today", which tests can freeze."""

from __future__ import annotations

import datetime as dt
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_DB = ROOT / "backend" / "data" / "accountable.db"

_frozen: dt.datetime | None = None


def db_path() -> Path:
    """The SQLite file, from ACCOUNTABLE_DB or the default under backend/data."""
    return Path(os.environ.get("ACCOUNTABLE_DB") or DEFAULT_DB).resolve()


def now() -> dt.datetime:
    """Local time without seconds' fractions, or the frozen time in tests."""
    if _frozen is not None:
        return _frozen
    return dt.datetime.now().replace(microsecond=0)


def today() -> dt.date:
    return now().date()


def freeze(moment: dt.datetime | dt.date | None) -> None:
    """Freeze now() and today() at a moment; None unfreezes."""
    global _frozen
    if isinstance(moment, dt.date) and not isinstance(moment, dt.datetime):
        moment = dt.datetime.combine(moment, dt.time(12, 0))
    _frozen = moment
