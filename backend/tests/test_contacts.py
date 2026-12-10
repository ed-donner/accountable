from backend.tests.conftest import ok


def test_list_filters_by_status_with_counts(client, make_contact):
    make_contact("Lee", status="lead")
    make_contact("Quinn", status="qualified")
    make_contact("Cara", status="customer")
    make_contact("Cole", status="customer")
    customers = ok(client.get("/api/contacts", params={"status": "customer"}))
    assert [c["name"] for c in customers["items"]] == ["Cara", "Cole"]
    assert customers["counts"] == {"all": 4, "lead": 1, "qualified": 1, "customer": 2}
    assert len(ok(client.get("/api/contacts"))["items"]) == 4


def test_list_includes_organization_name(client, make_org, make_contact):
    org = make_org("Acme")
    make_contact("Jane", organization_id=org["id"])
    assert ok(client.get("/api/contacts"))["items"][0]["organization_name"] == "Acme"


def test_get_includes_counts_for_the_delete_message(client, make_contact, make_deal, make_activity):
    contact = make_contact()
    make_deal(contact_id=contact["id"])
    make_activity(contact_id=contact["id"])
    make_activity(contact_id=contact["id"])
    detail = ok(client.get(f"/api/contacts/{contact['id']}"))
    assert (detail["activity_count"], detail["deal_count"]) == (2, 1)


def test_bad_email_is_refused(client):
    response = client.post("/api/contacts", json={"name": "Jane", "email": "not-an-email"})
    assert response.status_code == 400
    assert response.json()["detail"].startswith("Email")


def test_delete_removes_own_activities_keeps_deal_activities_and_deals(client, make_contact, make_deal, make_activity):
    contact = make_contact()
    deal = make_deal(contact_id=contact["id"])
    make_activity("On the contact", contact_id=contact["id"])
    make_activity("On the deal", deal_id=deal["id"])
    ok(client.delete(f"/api/contacts/{contact['id']}"), 204)
    assert client.get(f"/api/contacts/{contact['id']}").status_code == 404
    kept = ok(client.get(f"/api/deals/{deal['id']}"))
    assert kept["contact_id"] is None
    assert [e["description"] for e in ok(client.get(f"/api/deals/{deal['id']}/timeline"))] == ["On the deal"]
