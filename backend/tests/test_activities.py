from backend.tests.conftest import ok


def test_create_on_a_contact_and_on_a_deal(make_contact, make_deal, make_activity):
    on_contact = make_activity(contact_id=make_contact()["id"])
    on_deal = make_activity(deal_id=make_deal()["id"], type="note", follow_up_date="2026-06-20")
    assert on_contact["deal_id"] is None and on_contact["happened_at"].startswith("2026-06-15T09:")
    assert on_deal["contact_id"] is None and on_deal["follow_up_date"] == "2026-06-20"


def test_refused_with_neither(client):
    response = client.post("/api/activities", json={"type": "call", "description": "x"})
    assert response.status_code == 400


def test_refused_with_both(client, make_contact, make_deal):
    body = {"type": "call", "description": "x", "contact_id": make_contact()["id"], "deal_id": make_deal()["id"]}
    assert client.post("/api/activities", json=body).status_code == 400


def test_edit(client, make_contact, make_activity):
    activity = make_activity(contact_id=make_contact()["id"])
    edited = ok(
        client.put(f"/api/activities/{activity['id']}", json={"description": "Emailed instead", "type": "email"})
    )
    assert (edited["description"], edited["type"]) == ("Emailed instead", "email")


def test_mark_done(client, make_contact, make_activity):
    activity = make_activity(contact_id=make_contact()["id"], follow_up_date="2026-06-14")
    assert ok(client.put(f"/api/activities/{activity['id']}", json={"done": True}))["done"] is True


def test_done_needs_a_follow_up(client, make_contact, make_activity):
    activity = make_activity(contact_id=make_contact()["id"])
    assert ok(client.put(f"/api/activities/{activity['id']}", json={"done": True}))["done"] is False


def test_removing_the_follow_up_clears_done(client, make_contact, make_activity):
    activity = make_activity(contact_id=make_contact()["id"], follow_up_date="2026-06-14", done=True)
    cleared = ok(client.put(f"/api/activities/{activity['id']}", json={"follow_up_date": None}))
    assert (cleared["follow_up_date"], cleared["done"]) == (None, False)


def test_delete(client, make_contact, make_activity):
    contact = make_contact()
    activity = make_activity(contact_id=contact["id"])
    ok(client.delete(f"/api/activities/{activity['id']}"), 204)
    assert ok(client.get(f"/api/contacts/{contact['id']}/timeline")) == []
