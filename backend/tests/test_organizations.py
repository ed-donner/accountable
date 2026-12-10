from backend.tests.conftest import ok


def test_list_counts_contacts_and_open_deals_and_sums_open_value(client, make_org, make_contact, make_deal):
    org = make_org("Acme")
    make_contact("A", organization_id=org["id"])
    make_contact("B", organization_id=org["id"])
    make_deal("Open 1", organization_id=org["id"], value=1000)
    make_deal("Open 2", organization_id=org["id"], value=2500, stage="proposal")
    make_deal("Won", organization_id=org["id"], value=9000, stage="won")
    [row] = ok(client.get("/api/organizations"))
    assert (row["contact_count"], row["open_deal_count"], row["deal_count"], row["open_value"]) == (2, 2, 3, 3500)


def test_get_includes_contacts_and_deals(client, make_org, make_contact, make_deal):
    org = make_org("Acme")
    make_contact("Jane", organization_id=org["id"])
    make_deal("Renewal", organization_id=org["id"])
    detail = ok(client.get(f"/api/organizations/{org['id']}"))
    assert [c["name"] for c in detail["contacts"]] == ["Jane"]
    assert [d["name"] for d in detail["deals"]] == ["Renewal"]


def test_update(client, make_org):
    org = make_org("Acme")
    updated = ok(client.put(f"/api/organizations/{org['id']}", json={"name": "Acme Ltd", "industry": "Retail"}))
    assert (updated["name"], updated["industry"]) == ("Acme Ltd", "Retail")


def test_delete_with_deals_is_refused(client, make_org, make_deal):
    org = make_org("Acme")
    for name in ("A", "B", "C"):
        make_deal(name, organization_id=org["id"])
    response = client.delete(f"/api/organizations/{org['id']}")
    assert response.status_code == 409
    assert response.json()["detail"] == "Acme has 3 deals. Move or delete them before deleting Acme."
    assert len(ok(client.get(f"/api/organizations/{org['id']}"))["deals"]) == 3


def test_delete_with_one_deal_says_deal(client, make_org, make_deal):
    org = make_org("Acme")
    make_deal(organization_id=org["id"])
    assert client.delete(f"/api/organizations/{org['id']}").json()["detail"].startswith("Acme has 1 deal.")


def test_delete_without_deals_keeps_contacts(client, make_org, make_contact):
    org = make_org("Acme")
    contact = make_contact("Jane", organization_id=org["id"])
    ok(client.delete(f"/api/organizations/{org['id']}"), 204)
    assert ok(client.get("/api/organizations")) == []
    assert ok(client.get(f"/api/contacts/{contact['id']}"))["organization_id"] is None


def test_name_is_required(client):
    response = client.post("/api/organizations", json={"name": "  "})
    assert response.status_code == 400
    assert response.json()["detail"] == "Name is required."
