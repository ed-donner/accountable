import pytest

BASE = {"type": "call", "description": "Point sur le devis", "occurred_at": "2026-12-22T14:30"}


@pytest.fixture
def camille(insert):
    return insert.contact()


def create(client, **fields):
    response = client.post("/api/activities", json={**BASE, **fields})
    assert response.status_code == 201, response.text
    return response.json()


def test_on_a_contact(client, camille):
    created = create(client, contact_id=camille)
    assert created == {
        "id": created["id"], "type": "call", "description": "Point sur le devis",
        "occurred_at": "2026-12-22T14:30:00", "follow_up_date": None, "done": False, "is_overdue": False,
        "contact": {"id": camille, "name": "Camille Roy"}, "deal": None,
    }
    assert client.get(f"/api/contacts/{camille}").json()["activities"] == [created]


@pytest.mark.parametrize("type_", ["note", "call", "email"])
def test_on_a_deal(client, insert, type_):
    deal = insert.deal()
    created = create(client, deal_id=deal, type=type_)
    assert (created["contact"], created["deal"]["id"], created["type"]) == (None, deal, type_)
    assert client.get(f"/api/deals/{deal}").json()["activities"] == [created]


def test_needs_exactly_one_parent(client, insert, camille):
    for parents in ({}, {"contact_id": camille, "deal_id": insert.deal()}):
        response = client.post("/api/activities", json={**BASE, **parents})
        assert response.status_code == 422
        assert response.json() == {
            "errors": {"contact_id": "Rattachez l'activité à un contact ou à une affaire."}
        }


@pytest.mark.parametrize("field", ["contact_id", "deal_id"])
def test_unknown_parent(client, field):
    response = client.post("/api/activities", json={**BASE, field: 99})
    assert response.status_code == 422
    assert list(response.json()["errors"]) == [field]


@pytest.mark.parametrize(("day", "overdue"), [("2026-12-22", True), ("2026-12-23", False), ("2026-12-24", False)])
def test_follow_up(client, camille, day, overdue):
    created = create(client, contact_id=camille, follow_up_date=day)
    assert (created["follow_up_date"], created["done"], created["is_overdue"]) == (day, False, overdue)
    done = client.patch(f"/api/activities/{created['id']}", json={"done": True}).json()
    assert (done["done"], done["is_overdue"]) == (True, False)
    undone = client.patch(f"/api/activities/{created['id']}", json={"done": False}).json()
    assert undone == created


def test_done_needs_a_follow_up_date(client, camille):
    assert create(client, contact_id=camille, done=True)["done"] is False
    done = create(client, contact_id=camille, done=True, follow_up_date="2026-12-22")
    assert done["done"] is True
    url = f"/api/activities/{done['id']}"
    cleared = client.patch(url, json={"follow_up_date": None}).json()
    assert (cleared["follow_up_date"], cleared["done"]) == (None, False)
    assert client.patch(url, json={"done": True}).json()["done"] is False
    assert client.patch(url, json={"follow_up_date": "2026-12-30"}).json()["done"] is False


def test_update_and_delete(client, camille):
    created = create(client, contact_id=camille, follow_up_date="2026-12-30")
    url = f"/api/activities/{created['id']}"
    updated = client.patch(url, json={"type": "note", "description": "Autre", "occurred_at": "2026-12-01T09:00"})
    assert updated.json() == {
        **created, "type": "note", "description": "Autre", "occurred_at": "2026-12-01T09:00:00"
    }
    assert client.patch(url, json={"description": " "}).status_code == 422
    assert client.delete(url).status_code == 204
    assert client.delete(url).status_code == 404
    assert client.patch(url, json={"done": True}).status_code == 404


def test_stage_changes_are_locked(client, insert):
    deal = insert.deal()
    page = client.patch(f"/api/deals/{deal}", json={"stage": "qualified"}).json()
    url = f"/api/activities/{page['activities'][0]['id']}"
    for response in (client.patch(url, json={"description": "X"}), client.delete(url)):
        assert response.status_code == 422
        assert response.json() == {
            "errors": {"type": "Un changement d'étape ne peut être ni modifié ni supprimé."}
        }
    assert client.get(f"/api/deals/{deal}").json() == page
    refused = client.post("/api/activities", json={**BASE, "type": "stage_change", "deal_id": deal})
    assert refused.json() == {"errors": {"type": "Choisissez un type."}}
