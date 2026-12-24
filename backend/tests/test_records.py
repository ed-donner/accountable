import pytest
from sqlalchemy import select

from backend.db import activities, contacts, deals, insert_record, write_transaction

from conftest import post


@pytest.mark.parametrize(("path", "body", "field"), [
    ("organizations", {"name": "  "}, "name"),
    ("organizations", {"name": "Acme", "website": "javascript:alert(1)"}, "website"),
    ("contacts", {"name": "Person"}, "organization_id"),
    ("contacts", {"name": "Person", "organization_id": 1, "status": "Prospect"}, "status"),
    ("deals", {"name": "Example", "organization_id": 1, "stage": "Lead", "value": 1}, "stage"),
])
def test_required_fields_and_enums(client, path, body, field):
    response = client.post(f"/api/{path}", json=body)
    assert response.status_code == 422
    assert any(error["loc"][-1] == field for error in response.json()["detail"])


@pytest.mark.parametrize(("field", "value"), [
    ("value", -1), ("value", "1.001"), ("value", float("inf").__str__()),
    ("value", "90071992547409.92"), ("probability", 101), ("probability", -1),
    ("probability", "12.345"), ("expected_close_date", "2025-02-29"),
    ("expected_close_date", "2025-03-01T00:00:00"), ("expected_close_date", 0),
])
def test_date_and_number_bounds(client, deal_payload, field, value):
    response = client.post("/api/deals", json={**deal_payload, field: value})
    assert response.status_code == 422
    assert any(error["loc"][-1] == field for error in response.json()["detail"])


def test_conflicts_when_reassigning_deal_or_contact(client, company, deal_payload):
    other = post(client, "organizations", name="Other Company")
    person = post(client, "contacts", name="Primary", organization_id=company["id"])
    body = {**deal_payload, "main_contact_id": person["id"]}
    deal = post(client, "deals", **body)
    mismatched = {**body, "organization_id": other["id"]}
    for response in (client.post("/api/deals", json=mismatched),
                     client.put(f"/api/deals/{deal['id']}", json=mismatched)):
        assert response.status_code == 422
        assert "main_contact_id" in response.json()["detail"]["fields"]
    response = client.put(f"/api/contacts/{person['id']}", json={**person, "organization_id": other["id"]})
    assert response.status_code == 409
    assert deal["name"] in response.json()["detail"]["message"]
    assert client.get(f"/api/deals/{deal['id']}").json() == deal
    assert client.get(f"/api/contacts/{person['id']}").json() == person


def test_linked_deletions(client, company, deal_payload):
    person = post(client, "contacts", name="Primary", organization_id=company["id"])
    other = post(client, "contacts", name="Other", organization_id=company["id"])
    body = {**deal_payload, "main_contact_id": person["id"]}
    deal = post(client, "deals", **body)
    engine = client.app.state.engine
    with write_transaction(engine) as connection:
        for owner in ({"deal_id": deal["id"]}, {"contact_id": person["id"]}, {"contact_id": other["id"]}):
            insert_record(connection, activities, {
                **owner, "type": "Note", "description": "Manual", "occurred_at": "2025-02-27T15:00:00.000000+00:00",
            })
    assert client.put(f"/api/deals/{deal['id']}", json={**body, "stage": "Proposal"}).is_success
    organization_url = f"/api/organizations/{company['id']}"
    assert not client.get(organization_url + "/deletion").json()["allowed"]
    assert client.delete(organization_url).status_code == 409

    assert client.delete(f"/api/contacts/{person['id']}").status_code == 204
    assert client.get(f"/api/deals/{deal['id']}").json()["main_contact_id"] is None
    with engine.connect() as connection:
        assert connection.scalars(select(activities.c.type).where(activities.c.deal_id == deal["id"])).all() == [
            "Note", "Stage change",
        ]
        assert connection.scalars(select(activities.c.contact_id).where(activities.c.contact_id.is_not(None))).all() == [
            other["id"],
        ]

    assert client.delete(f"/api/deals/{deal['id']}").status_code == 204
    with engine.connect() as connection:
        assert connection.scalars(select(activities.c.contact_id)).all() == [other["id"]]
        assert connection.scalar(select(contacts.c.id)) == other["id"]
        assert connection.scalar(select(deals.c.id)) is None
    assert client.get(organization_url).is_success
    assert client.delete(f"/api/contacts/{other['id']}").is_success
    assert client.delete(organization_url).status_code == 204


@pytest.mark.parametrize("kind", ["organizations", "contacts", "deals", "activities"])
def test_stale_delete_cannot_remove_replacement_record(client, company, deal_payload, kind):
    path = kind
    body = {"name": "Temporary"}
    if kind == "contacts":
        body["organization_id"] = company["id"]
    elif kind == "deals":
        body = deal_payload
    elif kind == "activities":
        owner = post(client, "contacts", name="Owner", organization_id=company["id"])
        path = f"contacts/{owner['id']}/activities"
        body = {
            "type": "Note", "description": "Follow up", "occurred_at": "2025-02-27T15:00:00Z",
            "follow_up_date": "2025-03-01",
        }

    original = post(client, path, **body)
    stale_url = f"/api/{path}/{original['id']}"
    assert client.get(stale_url + "/deletion").json()["allowed"]
    assert client.delete(stale_url).status_code == 204

    replacement = post(client, path, **body)
    assert replacement["id"] > original["id"]
    assert client.put(stale_url, json=body).status_code == 404
    assert client.delete(stale_url).status_code == 404
    if kind == "activities":
        assert client.post(f"/api/activities/{original['id']}/complete").status_code == 404
    assert replacement in client.get(f"/api/{path}").json()


@pytest.mark.parametrize(("stage", "probability"), [
    ("New", 1000), ("Qualified", 2500), ("Proposal", 5000),
    ("Negotiation", 7500), ("Won", 10000), ("Lost", 0),
])
def test_creation_uses_stage_defaults(client, deal_payload, stage, probability):
    deal = post(client, "deals", **deal_payload, stage=stage, probability=11.5)
    assert deal["probability_bps"] == probability
    assert deal["actual_close_date"] == ("2025-03-01" if stage in {"Won", "Lost"} else None)


def test_form_close_reopen_lifecycle_and_position(client, deal_payload):
    expected = "2025-04-15"
    body = {**deal_payload, "stage": "Proposal", "expected_close_date": expected}
    deal = post(client, "deals", **body)
    second = post(client, "deals", **{**body, "name": "Second"})
    post(client, "deals", **{**body, "name": "Existing Won", "stage": "Won"})
    url = f"/api/deals/{deal['id']}"

    def edit(**changes):
        response = client.put(url, json={**body, **changes})
        assert response.status_code == 200, response.text
        return response.json()

    assert edit(probability="12.34")["probability_bps"] == 1234
    assert edit(name="Changed")["probability_bps"] == 1234
    closed = edit(stage="Won", probability=20, expected_close_date=None)
    assert closed["actual_close_date"] == "2025-03-01"
    assert closed["expected_close_date"] == expected
    assert closed["probability_bps"] == 10000
    assert closed["position"] == 1
    assert client.get(f"/api/deals/{second['id']}").json()["position"] == 0
    assert edit(stage="Won", actual_close_date="2025-02-28")["actual_close_date"] == "2025-02-28"
    lost = edit(stage="Lost", actual_close_date="2025-01-01")
    assert lost["actual_close_date"] == "2025-02-28"
    assert lost["probability_bps"] == 0
    reopened = edit(stage="Proposal", probability=20)
    assert reopened["actual_close_date"] is None
    assert reopened["expected_close_date"] == expected
    assert reopened["position"] == 1
    assert reopened["probability_bps"] == 5000
    with client.app.state.engine.connect() as connection:
        assert connection.execute(select(activities.c.from_stage, activities.c.to_stage).order_by(
            activities.c.id,
        )).all() == [("Proposal", "Won"), ("Won", "Lost"), ("Lost", "Proposal")]
