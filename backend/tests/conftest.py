from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from backend.app import create_app
from backend.db import activities, contacts, deals, organizations, write_transaction


@pytest.fixture
def clock():
    now = [datetime(2025, 3, 1, 0, 10, tzinfo=timezone(timedelta(hours=-5)))]
    return now


@pytest.fixture
def client(tmp_path, clock):
    with TestClient(create_app(tmp_path / "test.db", clock=lambda: clock[0])) as test_client:
        with write_transaction(test_client.app.state.engine) as connection:
            for table in (activities, deals, contacts, organizations):
                connection.execute(table.delete())
        yield test_client


def post(client, path, **values):
    response = client.post(f"/api/{path}", json=values)
    assert response.status_code == 201, response.text
    return response.json()


@pytest.fixture
def company(client):
    return post(client, "organizations", name="Test Company")


@pytest.fixture
def deal_payload(company):
    return {"name": "Example deal", "organization_id": company["id"], "value": "10000.00"}
