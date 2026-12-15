from datetime import date

from sqlalchemy import func, insert, select

from backend import db
from backend.main import startup

TODAY = date(2026, 12, 9)
WHO = {"created_by_name": "Test", "updated_by_name": "Test"}


def count(engine, table):
    with engine.connect() as conn:
        return conn.scalar(select(func.count()).select_from(table))


def test_data_survives_a_restart(tmp_path):
    path = tmp_path / "restart.db"
    first = db.make_engine(path)
    startup(first, TODAY)
    with first.begin() as conn:
        conn.execute(insert(db.organizations), {"name": "Kept Ltd", "created_at": TODAY, **WHO})
    first.dispose()

    second = db.make_engine(path)
    with second.connect() as conn:
        assert conn.scalar(select(db.organizations.c.name).where(db.organizations.c.name == "Kept Ltd"))
    assert count(second, db.organizations) == 13


def test_startup_seeds_a_new_database_and_leaves_an_existing_one_alone(tmp_path):
    engine = db.make_engine(tmp_path / "new.db")
    startup(engine, TODAY)
    assert count(engine, db.deals) == 30
    with engine.begin() as conn:
        conn.execute(insert(db.organizations), {"name": "Extra", "created_at": TODAY, **WHO})
    startup(engine, TODAY)
    assert count(engine, db.organizations) == 13
    assert count(engine, db.deals) == 30
