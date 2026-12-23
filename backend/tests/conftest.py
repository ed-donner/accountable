import os
from datetime import date, datetime
from pathlib import Path

import pytest
from app import clock, schema
from app.config import USER_DATABASE, Settings, load_settings
from app.db import Database
from app.main import create_app
from fastapi.testclient import TestClient

if os.environ.get("ACCOUNTABLE_DB") and load_settings().database == USER_DATABASE:
    pytest.exit("Les tests refusent de toucher à data/accountable.db.", returncode=2)

NOW = datetime(2026, 12, 23, 10, 30)
TODAY = NOW.date()


@pytest.fixture(autouse=True)
def set_now(monkeypatch):
    """Fige l'horloge. Un test peut la changer : set_now(datetime(...))."""

    def set_to(moment: datetime) -> None:
        monkeypatch.setattr(clock, "now", lambda: moment)

    set_to(NOW)
    return set_to


@pytest.fixture
def settings(tmp_path: Path) -> Settings:
    return Settings(database=tmp_path / "test.db", api_port=8000, web_port=5173)


@pytest.fixture
def db(settings: Settings):
    """Une base vide, avec ses tables."""
    database = Database(settings.database)
    schema.metadata.create_all(database.engine)
    yield database
    database.close()


@pytest.fixture
def client(settings: Settings, db: Database):
    with TestClient(
        create_app(settings), base_url="http://127.0.0.1:8000", raise_server_exceptions=False
    ) as client:
        yield client


class Insert:
    """Insère directement dans la base, sans passer par l'API."""

    def __init__(self, db: Database):
        self.db = db

    def _insert(self, table, values: dict) -> int:
        with self.db.write() as conn:
            return conn.execute(table.insert().values(values)).inserted_primary_key[0]

    def organization(self, name="Novalys", **values) -> int:
        return self._insert(schema.organizations, {"name": name, **values})

    def contact(self, name="Camille Roy", **values) -> int:
        return self._insert(schema.contacts, {"name": name, "status": "lead", **values})

    def deal(self, name="Entrepôt", stage="new", position=0, **values) -> int:
        closed = {"won": 100, "lost": 0}
        defaults = {"value_cents": 0, "probability": closed.get(stage, 10)}
        if stage in closed:
            defaults["close_date"] = TODAY
        if stage == "lost":
            defaults["lost_from_stage"] = "new"
        return self._insert(
            schema.deals, {"name": name, "stage": stage, "position": position, **defaults, **values}
        )

    def activity(self, description="Appel", type="call", occurred_at=NOW, **values) -> int:
        return self._insert(
            schema.activities,
            {"description": description, "type": type, "occurred_at": occurred_at, **values},
        )


@pytest.fixture
def insert(db: Database) -> Insert:
    return Insert(db)


@pytest.fixture
def d():
    """Raccourci : d(20) est le 20 décembre 2026."""
    return lambda day, month=12, year=2026: date(year, month, day)
