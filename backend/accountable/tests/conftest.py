import pytest
from fastapi.testclient import TestClient

from accountable import config
from accountable.main import create_app


@pytest.fixture(autouse=True)
def _unfreeze():
    yield
    config.freeze(None)


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("ACCOUNTABLE_DB", str(tmp_path / "test.db"))
    with TestClient(create_app()) as c:
        yield c
