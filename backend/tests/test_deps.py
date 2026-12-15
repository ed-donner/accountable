from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient

from backend.main import create_app
from backend.tests.tokens import TEST_KEY, bearer, make_token


@pytest.fixture
def real_clock(engine):
    """A client whose "today" comes from the X-Timezone header, as in production."""
    app = create_app(engine, load_sample_data=False, test_key=TEST_KEY)
    with TestClient(app, headers=bearer(make_token())) as client:
        yield client


def today(client, zone=None):
    headers = {} if zone is None else {"X-Timezone": zone}
    return client.get("/api/dashboard", headers=headers).json()["today"]


def test_the_time_zone_header_sets_today(real_clock):
    east, west = today(real_clock, "Pacific/Kiritimati"), today(real_clock, "Pacific/Pago_Pago")
    assert datetime.fromisoformat(east) - datetime.fromisoformat(west) >= timedelta(days=1)


def test_a_missing_or_unknown_zone_falls_back_to_utc(real_clock):
    utc_today = datetime.now(UTC).date().isoformat()
    assert today(real_clock) == today(real_clock, "Not/AZone") == today(real_clock, "../etc") == utc_today
