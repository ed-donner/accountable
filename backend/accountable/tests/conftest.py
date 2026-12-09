import datetime as dt

import pytest
from fastapi.testclient import TestClient

from accountable import config, db
from accountable.main import create_app

TODAY = dt.date(2026, 6, 15)


@pytest.fixture(autouse=True)
def _frozen_today():
    """Tests run on a fixed day unless they freeze another one."""
    config.freeze(dt.datetime(2026, 6, 15, 12, 0))
    yield
    config.freeze(None)


@pytest.fixture
def db_file(tmp_path, monkeypatch):
    path = tmp_path / "test.db"
    monkeypatch.setenv("ACCOUNTABLE_DB", str(path))
    return path


@pytest.fixture
def client(db_file):
    """A client on an empty database: the tables exist, so startup doesn't seed."""
    engine = db.make_engine(db_file)
    db.create_tables(engine)
    engine.dispose()
    with TestClient(create_app()) as c:
        yield c


@pytest.fixture
def engine(client):
    return client.app.state.engine
