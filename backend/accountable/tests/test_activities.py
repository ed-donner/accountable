from .conftest import log


def test_logged_from_a_deal_links_its_main_contact(api):
    c = api.contact()
    d = api.deal(contact_id=c["id"])
    a = log(api, deal_id=d["id"])
    assert (a["deal_id"], a["contact_id"]) == (d["id"], c["id"])
    assert a["deal_name"] == "Scanners" and a["contact_name"] == "Priya Shah"


def test_logged_from_a_deal_without_a_contact(api):
    d = api.deal()
    a = log(api, deal_id=d["id"])
    assert a["contact_id"] is None


def test_logged_from_a_contact_links_the_contact_only(api):
    c = api.contact()
    api.deal(contact_id=c["id"])
    a = log(api, contact_id=c["id"])
    assert (a["contact_id"], a["deal_id"]) == (c["id"], None)


def test_fields(api, client):
    c = api.contact()
    a = log(
        api,
        contact_id=c["id"],
        type="email",
        description="Sent the proposal",
        occurred_at="2026-06-10T14:30:00",
        follow_up_date="2026-06-20",
    )
    assert a["occurred_at"] == "2026-06-10T14:30:00" and a["follow_up_date"] == "2026-06-20"
    assert a["done"] is False and a["system"] is False
    assert log(api, contact_id=c["id"])["occurred_at"] == "2026-06-15T12:00:00"  # defaults to now


def test_validation(api, client):
    c = api.contact()

    def err(body):
        r = client.post("/api/activities", json={"type": "call", "description": "x", "contact_id": c["id"], **body})
        assert r.status_code == 422, r.text
        return r.json()["detail"][0]["loc"][-1]

    assert err({"contact_id": None}) == "contact_id"
    assert err({"description": "  "}) == "description"
    assert err({"type": "stage_change"}) == "type"
    assert err({"contact_id": 999}) == "contact_id"
    assert client.post("/api/activities", json={"type": "call", "description": "x", "deal_id": 999}).status_code == 404


def test_edit_and_delete(api, client):
    c = api.contact()
    a = log(api, contact_id=c["id"])
    edited = api.ok(
        client.put(
            f"/api/activities/{a['id']}",
            json={"type": "note", "description": "Changed", "occurred_at": a["occurred_at"]},
        )
    )
    assert (edited["type"], edited["description"], edited["contact_id"]) == ("note", "Changed", c["id"])
    assert client.delete(f"/api/activities/{a['id']}").status_code == 204
    assert client.delete(f"/api/activities/{a['id']}").status_code == 404


def test_system_entries_cannot_be_changed_on_their_own(api, client, engine):
    d = api.deal()
    api.put_deal(d, stage="qualified")
    [entry] = api.entries(engine, type="stage_change")
    path = f"/api/activities/{entry['id']}"
    assert client.put(path, json={"type": "note", "description": "x"}).status_code == 409
    assert client.delete(path).status_code == 409
    assert client.patch(f"{path}/done", json={"done": True}).status_code == 409


def test_done_and_undone(api, client):
    c = api.contact()
    a = log(api, contact_id=c["id"], follow_up_date="2026-06-20")
    assert api.ok(client.patch(f"/api/activities/{a['id']}/done", json={"done": True}))["done"] is True
    assert api.ok(client.patch(f"/api/activities/{a['id']}/done", json={"done": False}))["done"] is False
