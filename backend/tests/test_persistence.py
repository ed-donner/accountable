from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from backend.db import activities, contacts, deals, make_engine, organizations, write_transaction
from backend.seed import initialize

NOW = datetime(2025, 3, 1, 0, 10, tzinfo=timezone(timedelta(hours=-5)))


def test_initialize_restart_and_reset(tmp_path):
    path = tmp_path / "test.db"
    engine = make_engine(path)
    initialize(engine, clock=lambda: NOW)
    with write_transaction(engine) as connection:
        assert set(connection.scalars(select(contacts.c.status))) == {"Lead", "Qualified", "Customer"}
        assert len(set(connection.scalars(select(deals.c.stage)))) == 6
        assert len(set(connection.scalars(select(organizations.c.industry)))) >= 3
        dates = [date for date in connection.scalars(select(deals.c.expected_close_date)) if date]
        assert min(dates) < NOW.date() < max(dates)
        follow_ups = [date for date in connection.scalars(select(activities.c.follow_up_date)) if date]
        assert min(follow_ups) < NOW.date() < max(follow_ups)
        connection.execute(organizations.update().values(name="Edited"))
    engine.dispose()

    engine = make_engine(path)
    initialize(engine)
    with write_transaction(engine) as connection:
        assert set(connection.scalars(select(organizations.c.name))) == {"Edited"}
        for table in (activities, deals, contacts, organizations):
            connection.execute(table.delete())
    engine.dispose()

    engine = make_engine(path)
    initialize(engine)
    with engine.connect() as connection:
        for table in (activities, deals, contacts, organizations):
            assert connection.scalar(select(func.count()).select_from(table)) == 0
    initialize(engine, reset=True, clock=lambda: NOW)
    with engine.connect() as connection:
        assert "Northstar Supply" in connection.scalars(select(organizations.c.name)).all()
    engine.dispose()


def test_foreign_keys_and_reset_rollback(tmp_path, monkeypatch):
    engine = make_engine(tmp_path / "test.db")
    initialize(engine)
    with pytest.raises(IntegrityError), write_transaction(engine) as connection:
        connection.execute(organizations.update().values(name="Rolled back"))
        connection.execute(contacts.insert().values(organization_id=999, name="Missing parent", status="Lead"))

    def fail_after_delete(connection, now):
        connection.execute(organizations.insert().values(name="Partial reset"))
        raise RuntimeError("reset failed")

    monkeypatch.setattr("backend.seed.sample_data", fail_after_delete)
    with pytest.raises(RuntimeError, match="reset failed"):
        initialize(engine, reset=True)
    with engine.connect() as connection:
        names = connection.scalars(select(organizations.c.name)).all()
        assert "Northstar Supply" in names
        assert "Rolled back" not in names
        assert "Partial reset" not in names
    engine.dispose()
