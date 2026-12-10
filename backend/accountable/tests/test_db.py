import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, insert, select
from sqlalchemy.exc import IntegrityError

from accountable import db
from accountable.main import create_app


def count(engine, table):
    with engine.connect() as conn:
        return conn.execute(select(func.count()).select_from(table)).scalar_one()


def test_a_missing_database_is_created_and_seeded(db_file):
    assert not db_file.exists()
    app = create_app()
    with TestClient(app):
        engine = app.state.engine
        assert count(engine, db.organizations) == 50
        assert count(engine, db.deals) == 100


def test_an_existing_database_is_never_reseeded(db_file):
    app = create_app()
    with TestClient(app), app.state.engine.begin() as conn:
        for table in (db.activities, db.deals, db.contacts, db.organizations):
            conn.execute(table.delete())
    app = create_app()
    with TestClient(app):
        assert count(app.state.engine, db.organizations) == 0
        assert count(app.state.engine, db.deals) == 0


def test_an_activity_needs_a_contact_or_a_deal(engine):
    row = {
        "type": "note",
        "description": "x",
        "occurred_at": "2026-01-01T10:00:00",
        "done": False,
        "created_at": "2026-01-01T10:00:00",
        "updated_at": "2026-01-01T10:00:00",
    }
    with pytest.raises(IntegrityError), engine.begin() as conn:
        conn.execute(insert(db.activities).values(**row))


def test_data_survives_a_restart(db_file):
    """R2 at the database level: a write is still there after the app is created again."""
    app = create_app()
    with TestClient(app), app.state.engine.begin() as conn:
        conn.execute(db.organizations.update().where(db.organizations.c.id == 1).values(name="Renamed Ltd"))
    app = create_app()
    with TestClient(app), app.state.engine.connect() as conn:
        name = conn.execute(select(db.organizations.c.name).where(db.organizations.c.id == 1)).scalar_one()
    assert name == "Renamed Ltd"
