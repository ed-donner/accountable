from datetime import date, datetime, timedelta
from itertools import count

import pytest
from fastapi.testclient import TestClient

from backend import db
from backend.deps import get_now, get_today
from backend.main import create_app
from backend.tests.tokens import TEST_KEY, bearer, make_token

TODAY = date(2026, 6, 15)


@pytest.fixture
def engine(tmp_path):
    """A fresh SQLite file for each test."""
    engine = db.make_engine(tmp_path / "test.db")
    db.create_all(engine)
    yield engine
    engine.dispose()


@pytest.fixture
def app(engine):
    """The app on an empty database. Today is TODAY, and the clock moves on a minute per call."""
    app = create_app(engine, load_sample_data=False, test_key=TEST_KEY)
    ticks = count()
    app.dependency_overrides[get_today] = lambda: TODAY
    app.dependency_overrides[get_now] = lambda: datetime(2026, 6, 15, 9, 0) + timedelta(minutes=next(ticks))
    return app


@pytest.fixture
def client(app):
    """An API client signed in as Ada Tester, with the browser's time zone."""
    headers = {**bearer(make_token()), "X-Timezone": "UTC"}
    with TestClient(app, headers=headers) as client:
        yield client


@pytest.fixture
def anonymous_client(app):
    """An API client with no token."""
    with TestClient(app) as client:
        yield client


def ok(response, status=200):
    assert response.status_code == status, response.text
    return response.json() if response.content else None


@pytest.fixture
def make_org(client):
    def make(name="Acme", **fields):
        return ok(client.post("/api/organizations", json={"name": name, **fields}), 201)

    return make


@pytest.fixture
def make_contact(client):
    def make(name="Jane Doe", **fields):
        return ok(client.post("/api/contacts", json={"name": name, **fields}), 201)

    return make


@pytest.fixture
def make_deal(client, make_org):
    def make(name="Acme renewal", organization_id=None, value=10000, **fields):
        org_id = organization_id or make_org()["id"]
        return ok(
            client.post("/api/deals", json={"name": name, "organization_id": org_id, "value": value, **fields}), 201
        )

    return make


@pytest.fixture
def make_activity(client):
    def make(description="Called them", type="call", **fields):
        return ok(client.post("/api/activities", json={"type": type, "description": description, **fields}), 201)

    return make
