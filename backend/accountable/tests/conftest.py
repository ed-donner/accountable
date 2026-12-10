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


class Api:
    """Small helpers for building records through the API."""

    def __init__(self, client):
        self.c = client

    def ok(self, resp, status=200):
        assert resp.status_code == status, resp.text
        return resp.json() if resp.content else None

    def org(self, **kw):
        return self.ok(self.c.post("/api/organizations", json={"name": "Northwind Traders", **kw}), 201)

    def contact(self, **kw):
        return self.ok(self.c.post("/api/contacts", json={"name": "Priya Shah", **kw}), 201)

    def deal(self, **kw):
        return self.ok(self.c.post("/api/deals", json={"name": "Scanners", "value": 1000, **kw}), 201)

    def put_deal(self, deal, **changes):
        body = {
            k: deal[k] for k in ("name", "organization_id", "contact_id", "stage", "value", "probability", "close_date")
        }
        return self.ok(self.c.put(f"/api/deals/{deal['id']}", json={**body, **changes}))

    def entries(self, engine, **where):
        from sqlalchemy import select

        q = select(db.activities).order_by(db.activities.c.id)
        for k, v in where.items():
            q = q.where(db.activities.c[k] == v)
        with engine.connect() as conn:
            return [dict(r._mapping) for r in conn.execute(q)]

    def activity(self, engine, contact_id=None, deal_id=None, type_="note", description="Called"):
        from sqlalchemy import insert

        with engine.begin() as conn:
            return conn.execute(
                insert(db.activities).values(
                    type=type_,
                    description=description,
                    occurred_at="2026-06-01T10:00:00",
                    contact_id=contact_id,
                    deal_id=deal_id,
                    done=False,
                    created_at="2026-06-01T10:00:00",
                    updated_at="2026-06-01T10:00:00",
                )
            ).inserted_primary_key[0]


@pytest.fixture
def api(client):
    return Api(client)


def log(api, **body):
    return api.ok(api.c.post("/api/activities", json={"type": "call", "description": "Called", **body}), 201)
