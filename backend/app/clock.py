"""Seule source de date du backend. Les tests remplacent `now`."""

from datetime import date, datetime


def now() -> datetime:
    """L'heure locale de l'ordinateur, à la minute, comme dans l'interface."""
    return datetime.now().replace(second=0, microsecond=0)


def today() -> date:
    return now().date()
