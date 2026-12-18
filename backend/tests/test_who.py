"""Who added and last changed each record."""

import pytest
from fastapi.testclient import TestClient

from backend.tests.conftest import ok
from backend.tests.tokens import bearer, make_token

SAM = bearer(make_token(sub="sam-id", email="sam@example.com", name="Sam Roy"))


@pytest.fixture
def sam(app):
    """A second person, signed in."""
    with TestClient(app, headers={**SAM, "X-Timezone": "UTC"}) as client:
        yield client


def who(record):
    return record["added_by"], record["changed_by"]


@pytest.mark.parametrize(
    ("path", "body"),
    [
        ("organizations", {"name": "Acme"}),
        ("contacts", {"name": "Jane"}),
    ],
)
def test_creating_records_both_added_and_changed(client, path, body):
    assert who(ok(client.post(f"/api/{path}", json=body), 201)) == ("Ada Tester", None)


def test_creating_a_deal_and_an_activity(client, make_deal, make_contact, make_activity):
    assert who(make_deal()) == ("Ada Tester", None)
    assert who(make_activity(contact_id=make_contact()["id"])) == ("Ada Tester", None)


def test_a_second_persons_edit_changes_only_the_changed_pair(client, sam, make_org, make_contact, make_deal):
    org = make_org()
    contact = make_contact()
    deal = make_deal(organization_id=org["id"])
    edited = [
        ok(sam.put(f"/api/organizations/{org['id']}", json={"name": "Acme 2"})),
        ok(sam.put(f"/api/contacts/{contact['id']}", json={"name": "Jane 2"})),
        ok(sam.put(f"/api/deals/{deal['id']}", json={"name": "Deal 2", "organization_id": org["id"], "value": 5})),
    ]
    assert [who(r) for r in edited] == [("Ada Tester", "Sam Roy")] * 3


def test_an_activity_edit_and_marking_a_follow_up_done_count_as_changes(client, sam, make_contact, make_activity):
    activity = make_activity(contact_id=make_contact()["id"], follow_up_date="2026-06-20")
    done = ok(sam.put(f"/api/activities/{activity['id']}", json={"done": True}))
    assert done["done"] is True
    assert who(done) == ("Ada Tester", "Sam Roy")


def test_moving_a_deal_counts_as_a_change_by_the_mover_in_both_ways(client, sam, make_deal):
    first, second = make_deal("First"), make_deal("Second")
    other_column = ok(sam.post(f"/api/deals/{first['id']}/move", json={"stage": "proposal", "position": 0}))
    assert who(other_column) == ("Ada Tester", "Sam Roy")
    within = ok(client.post(f"/api/deals/{second['id']}/move", json={"stage": "new", "position": 0}))
    assert who(within) == ("Ada Tester", None)
    again = ok(sam.post(f"/api/deals/{second['id']}/move", json={"stage": "new", "position": 0}))
    assert who(again) == ("Ada Tester", "Sam Roy")


def test_renumbered_neighbours_keep_their_who(client, sam, make_deal):
    low, high = make_deal("Low"), make_deal("High")
    ok(sam.post(f"/api/deals/{high['id']}/move", json={"stage": "new", "position": 1}))
    assert who(ok(client.get(f"/api/deals/{low['id']}"))) == ("Ada Tester", None)


def test_winning_a_deal_sets_the_contacts_changed_pair_to_the_mover(client, sam, make_org, make_contact, make_deal):
    contact = make_contact()
    deal = make_deal(contact_id=contact["id"])
    ok(sam.post(f"/api/deals/{deal['id']}/move", json={"stage": "won", "position": 0}))
    assert who(ok(client.get(f"/api/contacts/{contact['id']}"))) == ("Ada Tester", "Sam Roy")


def test_the_stored_name_does_not_follow_the_token(app, make_org):
    first = TestClient(app, headers=bearer(make_token(name="Ada Tester")))
    renamed = TestClient(app, headers=bearer(make_token(name="Ada Lovelace")))
    org = ok(first.post("/api/organizations", json={"name": "Acme"}), 201)
    assert who(ok(renamed.get(f"/api/organizations/{org['id']}"))) == ("Ada Tester", None)


def test_the_same_person_under_a_new_name_is_not_someone_else(app, make_org):
    renamed = TestClient(app, headers=bearer(make_token(name="Ada Lovelace")))
    org = make_org()
    assert who(ok(renamed.put(f"/api/organizations/{org['id']}", json={"name": "Acme 2"}))) == ("Ada Tester", None)


def test_a_different_person_with_the_same_name_is_someone_else(app, make_org):
    namesake = TestClient(app, headers=bearer(make_token(sub="other-id")))
    org = make_org()
    edited = ok(namesake.put(f"/api/organizations/{org['id']}", json={"name": "Acme 2"}))
    assert who(edited) == ("Ada Tester", "Ada Tester")


def test_winning_a_deal_leaves_an_existing_customer_unchanged(client, sam, make_contact, make_deal):
    contact = make_contact(status="customer")
    deal = make_deal(contact_id=contact["id"])
    ok(sam.post(f"/api/deals/{deal['id']}/move", json={"stage": "won", "position": 0}))
    assert who(ok(client.get(f"/api/contacts/{contact['id']}"))) == ("Ada Tester", None)


def test_the_body_cannot_name_who(client):
    body = {"name": "Acme", "created_by_name": "Mallory", "added_by": "Mallory", "updated_by_name": "Mallory"}
    org = ok(client.post("/api/organizations?added_by=Mallory&created_by_name=Mallory", json=body), 201)
    assert who(org) == ("Ada Tester", None)
    updated = ok(client.put(f"/api/organizations/{org['id']}", json={**body, "changed_by": "Mallory"}))
    assert who(updated) == ("Ada Tester", None)


def test_lists_and_details_carry_who(client, make_org, make_contact, make_deal):
    org = make_org()
    contact = make_contact(organization_id=org["id"])
    deal = make_deal(organization_id=org["id"], contact_id=contact["id"])
    assert who(ok(client.get("/api/organizations"))[0]) == ("Ada Tester", None)
    assert who(ok(client.get("/api/contacts"))["items"][0]) == ("Ada Tester", None)
    assert who(ok(client.get("/api/deals"))[0]) == ("Ada Tester", None)
    detail = ok(client.get(f"/api/organizations/{org['id']}"))
    assert who(detail["contacts"][0]) == who(detail["deals"][0]) == ("Ada Tester", None)
    assert deal["id"] == detail["deals"][0]["id"]


def test_timeline_entries_carry_who_and_stage_changes_carry_none(client, sam, make_deal, make_activity):
    deal = make_deal()
    make_activity(deal_id=deal["id"])
    ok(sam.post(f"/api/deals/{deal['id']}/move", json={"stage": "qualified", "position": 0}))
    entries = ok(client.get(f"/api/deals/{deal['id']}/timeline"))
    by_kind = {e["kind"]: e for e in entries}
    assert (by_kind["activity"]["added_by"], by_kind["activity"]["changed_by"]) == ("Ada Tester", None)
    assert by_kind["stage_change"]["added_by"] is None and by_kind["stage_change"]["changed_by"] is None
