from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from backend.db import (
    activities, contacts, deals, initialized, insert_record, make_engine, metadata, organizations, write_transaction,
)
from backend.seed import initialize

NOW = datetime(2025, 3, 1, 0, 10, tzinfo=timezone(timedelta(hours=-5)))


def test_initialize_restart_and_reset(tmp_path):
    path = tmp_path / "test.db"
    engine = make_engine(path)
    initialize(engine, clock=lambda: NOW)
    with write_transaction(engine) as connection:
        tables = (activities, deals, contacts, organizations)
        original_max = {table.name: connection.scalar(select(func.max(table.c.id))) for table in tables}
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
        for table in tables:
            connection.execute(table.delete())
    engine.dispose()

    engine = make_engine(path)
    initialize(engine)
    with engine.connect() as connection:
        for table in tables:
            assert connection.scalar(select(func.count()).select_from(table)) == 0
    initialize(engine, reset=True, clock=lambda: NOW)
    with engine.connect() as connection:
        assert "Northstar Supply" in connection.scalars(select(organizations.c.name)).all()
        for table in tables:
            assert connection.scalar(select(func.min(table.c.id))) > original_max[table.name]
    engine.dispose()


def test_legacy_database_keeps_existing_links_and_allocates_new_ids_after_restart(tmp_path):
    path = tmp_path / "legacy.db"
    engine = make_engine(path)
    with write_transaction(engine) as connection:
        metadata.create_all(connection, tables=[initialized, organizations, contacts, deals, activities])
        connection.execute(initialized.insert().values(id=1))
        connection.execute(organizations.insert().values(id=25, name="Legacy company"))
        connection.execute(contacts.insert().values(id=30, name="Legacy contact", organization_id=25, status="Lead"))
    engine.dispose()

    engine = make_engine(path)
    initialize(engine)
    with write_transaction(engine) as connection:
        assert connection.scalar(select(contacts.c.organization_id).where(contacts.c.id == 30)) == 25
        assert connection.scalar(select(organizations.c.name).where(organizations.c.id == 25)) == "Legacy company"
        connection.execute(contacts.delete().where(contacts.c.id == 30))
        connection.execute(organizations.delete().where(organizations.c.id == 25))
    engine.dispose()

    engine = make_engine(path)
    initialize(engine)
    with write_transaction(engine) as connection:
        assert connection.scalar(select(func.count()).select_from(organizations)) == 0
        organization_id = insert_record(connection, organizations, {"name": "New company"})
        contact_id = insert_record(connection, contacts, {
            "name": "New contact", "organization_id": organization_id, "status": "Lead",
        })
        assert organization_id > 25
        assert contact_id > 30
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
