from backend.tests.conftest import ok


def move(client, deal_id, stage):
    ok(client.post(f"/api/deals/{deal_id}/move", json={"stage": stage, "position": 0}))


def describe(entries):
    return [e["description"] if e["kind"] == "activity" else f"{e['from_stage']}>{e['to_stage']}" for e in entries]


def test_deal_timeline_newest_first(client, make_deal, make_activity):
    deal = make_deal()
    make_activity("First call", deal_id=deal["id"])
    move(client, deal["id"], "qualified")
    make_activity("Sent pricing", deal_id=deal["id"], type="email")
    move(client, deal["id"], "proposal")
    entries = ok(client.get(f"/api/deals/{deal['id']}/timeline"))
    assert describe(entries) == ["qualified>proposal", "Sent pricing", "new>qualified", "First call"]
    assert entries[0]["deal"]["name"] == "Acme renewal"


def test_contact_timeline_includes_their_deals(client, make_contact, make_deal, make_activity):
    jane = make_contact("Jane")
    other = make_contact("Other")
    deal = make_deal(contact_id=jane["id"])
    make_activity("Own note", contact_id=jane["id"], type="note")
    make_activity("On the deal", deal_id=deal["id"])
    move(client, deal["id"], "qualified")
    make_activity("Someone else", contact_id=other["id"])
    entries = ok(client.get(f"/api/contacts/{jane['id']}/timeline"))
    assert describe(entries) == ["new>qualified", "On the deal", "Own note"]
    assert entries[1]["deal"] == {"id": deal["id"], "name": "Acme renewal"}


def test_changing_main_contact_moves_deal_entries(client, make_contact, make_deal, make_activity):
    jane, sam = make_contact("Jane"), make_contact("Sam")
    deal = make_deal(contact_id=jane["id"])
    make_activity("On the deal", deal_id=deal["id"])
    body = {
        "name": deal["name"],
        "organization_id": deal["organization_id"],
        "contact_id": sam["id"],
        "value": deal["value"],
    }
    ok(client.put(f"/api/deals/{deal['id']}", json=body))
    assert ok(client.get(f"/api/contacts/{jane['id']}/timeline")) == []
    assert describe(ok(client.get(f"/api/contacts/{sam['id']}/timeline"))) == ["On the deal"]


def test_follow_up_state_on_entries(client, make_contact, make_activity):
    contact = make_contact()
    make_activity("Overdue", contact_id=contact["id"], follow_up_date="2026-06-10")
    [entry] = ok(client.get(f"/api/contacts/{contact['id']}/timeline"))
    assert entry["follow_up_state"] == "overdue"
