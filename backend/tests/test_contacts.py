from datetime import datetime

import pytest


def test_create_and_read(client, insert):
    novalys = insert.organization()
    fields = {
        "name": "Camille Roy",
        "email": "c.roy@novalys.example",
        "phone": "01 02 03 04 05",
        "job_title": "Directrice",
        "status": "customer",
    }
    created = client.post("/api/contacts", json={**fields, "organization_id": novalys})
    assert created.status_code == 201
    expected = {
        **fields,
        "id": created.json()["id"],
        "organization": {"id": novalys, "name": "Novalys"},
        "deal_count": 0,
        "activity_count": 0,
        "deals": [],
        "activities": [],
    }
    assert created.json() == expected
    assert client.get(f"/api/contacts/{expected['id']}").json() == expected
    [listed] = client.get("/api/contacts").json()
    assert listed == {key: value for key, value in expected.items() if key not in ("deals", "activities")}


def test_defaults(client):
    created = client.post("/api/contacts", json={"name": "Camille Roy"}).json()
    assert created["status"] == "lead"
    assert created["organization"] is None


def test_update_changes_only_what_is_sent(client, insert):
    contact = insert.contact(organization_id=insert.organization(), phone="01")
    url = f"/api/contacts/{contact}"
    assert client.patch(url, json={"status": "qualified"}).json()["phone"] == "01"
    updated = client.patch(url, json={"organization_id": None}).json()
    assert updated["organization"] is None
    assert updated["status"] == "qualified"


@pytest.mark.parametrize("method", ["post", "patch"])
def test_unknown_organization_is_refused(client, insert, method):
    url = "/api/contacts" if method == "post" else f"/api/contacts/{insert.contact()}"
    response = getattr(client, method)(url, json={"name": "X", "organization_id": 99})
    assert response.status_code == 422
    assert response.json() == {"errors": {"organization_id": "Cette organisation n'existe plus."}}


def test_delete_keeps_deals_and_their_activities(client, insert, db):
    camille, other = insert.contact(), insert.contact("Autre")
    deal = insert.deal(contact_id=camille)
    insert.activity("Du contact", contact_id=camille)
    insert.activity("De l'affaire", deal_id=deal)
    insert.activity("D'un autre", contact_id=other)

    assert client.get(f"/api/contacts/{camille}").json()["activity_count"] == 1
    assert client.delete(f"/api/contacts/{camille}").status_code == 204

    from app.schema import activities, deals
    from sqlalchemy import select

    with db.read() as conn:
        assert conn.scalars(select(deals.c.contact_id)).all() == [None]
        assert conn.scalars(select(activities.c.description)).all() == ["De l'affaire", "D'un autre"]


def test_timeline_joins_the_contact_and_its_deals(client, insert):
    camille, other = insert.contact(), insert.contact("Autre")
    first, second = insert.deal("Première", contact_id=camille), insert.deal("Seconde", position=1, contact_id=camille)
    unrelated = insert.deal("Ailleurs", position=2, contact_id=other)
    insert.activity("ancienne", contact_id=camille, occurred_at=datetime(2026, 12, 1, 9))
    insert.activity("récente", deal_id=first, occurred_at=datetime(2026, 12, 20, 9))
    insert.activity("milieu", deal_id=second, occurred_at=datetime(2026, 12, 10, 9))
    insert.activity("même minute, ajoutée après", contact_id=camille, occurred_at=datetime(2026, 12, 10, 9))
    insert.activity("ailleurs", deal_id=unrelated)

    page = client.get(f"/api/contacts/{camille}").json()
    assert [(a["description"], a["deal"] and a["deal"]["name"]) for a in page["activities"]] == [
        ("récente", "Première"),
        ("même minute, ajoutée après", None),
        ("milieu", "Seconde"),
        ("ancienne", None),
    ]
    assert (page["deal_count"], page["activity_count"]) == (2, 2)
