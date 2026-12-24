from datetime import date

import pytest

from backend.deal_rules import is_overdue

from conftest import post


@pytest.mark.parametrize(("due", "overdue"), [
    (None, False), (date(2025, 2, 28), True), (date(2025, 3, 1), False), (date(2025, 3, 2), False),
])
def test_past_today_future_missing(due, overdue):
    assert is_overdue(due, date(2025, 3, 1)) is overdue


@pytest.mark.parametrize("owner", ["contacts", "deals"])
def test_manual_activity_lifecycle(client, company, deal_payload, owner):
    if owner == "contacts":
        record = post(client, owner, name="Contact", organization_id=company["id"])
    else:
        record = post(client, owner, **deal_payload)
    path = f"{owner}/{record['id']}/activities"
    activity_url = "/api/" + path
    data = {
        "type": "Call", "description": "Review requirements",
        "occurred_at": "2025-03-01T02:00:00+01:00", "follow_up_date": "2025-03-05",
    }
    earlier = post(client, path, **data)
    later = post(client, path, **{
        **data, "description": "Share the proposal", "occurred_at": "2025-02-28T22:00:00-05:00",
        "follow_up_date": "2025-02-28",
    })
    assert earlier["occurred_at"].startswith("2025-03-01T01:00:00")
    assert not earlier["completed"]
    assert [row["id"] for row in client.get(activity_url).json()] == [later["id"], earlier["id"]]
    next_url = f"/api/organizations/{company['id']}/next-follow-up"
    assert client.get(next_url).json()["id"] == later["id"]
    complete = f"/api/activities/{later['id']}/complete"
    assert client.post(complete).json()["completed"]
    assert client.post(complete).json()["follow_up_date"] == "2025-02-28"
    assert client.get(next_url).json()["id"] == earlier["id"]

    edit = activity_url + f"/{later['id']}"
    corrected = {**data, "type": "Email", "description": "Edited", "occurred_at": "2025-02-25T09:00:00-05:00"}
    done = client.put(edit, json={**corrected, "follow_up_date": "2025-03-02"}).json()
    assert done["completed"]
    assert [row["id"] for row in client.get(activity_url).json()] == [earlier["id"], later["id"]]
    removed = client.put(edit, json={**corrected, "follow_up_date": None}).json()
    assert removed["follow_up_date"] is None
    assert not removed["completed"]
    assert client.post(complete).status_code == 409
    assert not client.put(edit, json=corrected).json()["completed"]
    assert "follow-up" in client.get(edit + "/deletion").json()["message"]
    assert client.delete(edit).status_code == 204
    assert [row["id"] for row in client.get(activity_url).json()] == [earlier["id"]]


def test_timezone_validation_scope_and_read_only_stage_history(client, company, deal_payload):
    deal = post(client, "deals", **deal_payload)
    other = post(client, "deals", **{**deal_payload, "name": "Other"})
    timeline = f"/api/deals/{deal['id']}/activities"
    body = {"type": "Note", "occurred_at": "2025-03-01T00:00:00", "description": "Missing timezone"}
    assert client.post(timeline, json=body).status_code == 422
    assert client.post(timeline, json={**body, "type": "Stage change"}).status_code == 422
    assert client.put(f"/api/deals/{deal['id']}", json={**deal_payload, "stage": "Won"}).is_success
    history = client.get(timeline).json()[0]
    assert history["description"] == "Moved from New to Won"
    assert client.get(timeline).json()[0]["type"] == "Stage change"
    assert client.put(timeline + f"/{history['id']}", json={**body, "occurred_at": body["occurred_at"] + "Z"}).status_code == 409
    assert client.delete(timeline + f"/{history['id']}").status_code == 409
    assert client.delete(f"/api/deals/{other['id']}/activities/{history['id']}").status_code == 404
