FIELDS = {"name": "Novalys", "website": "https://novalys.example", "industry": "Transport", "notes": "Deux\nlignes"}


def test_create_and_read(client):
    created = client.post("/api/organizations", json=FIELDS).json()
    expected = {
        **FIELDS,
        "id": created["id"],
        "contact_count": 0,
        "deal_count": 0,
        "open_value_cents": 0,
        "contacts": [],
        "deals": [],
    }
    assert created == expected
    assert client.get(f"/api/organizations/{created['id']}").json() == expected
    [listed] = client.get("/api/organizations").json()
    assert listed == {key: value for key, value in expected.items() if key not in ("contacts", "deals")}


def test_only_the_name_is_required(client):
    created = client.post("/api/organizations", json={"name": "Novalys"}).json()
    assert (created["website"], created["industry"], created["notes"]) == ("", "", "")


def test_update_changes_only_what_is_sent(client):
    created = client.post("/api/organizations", json=FIELDS).json()
    url = f"/api/organizations/{created['id']}"
    updated = client.patch(url, json={"industry": "Logistique", "notes": ""})
    assert updated.status_code == 200
    assert updated.json() == {**created, "industry": "Logistique", "notes": ""}
    assert client.patch(url, json={}).json() == updated.json()


def test_counts_and_links(client, insert):
    novalys, other = insert.organization(), insert.organization("Autre")
    camille = insert.contact(organization_id=novalys)
    insert.contact("Ailleurs", organization_id=other)
    insert.contact("Sans organisation")
    insert.deal("Nouvelle", value_cents=100, organization_id=novalys, contact_id=camille)
    insert.deal("Négociation", "negotiation", value_cents=20, organization_id=novalys)
    insert.deal("Gagnée", "won", value_cents=5000, organization_id=novalys)
    insert.deal("Perdue", "lost", value_cents=7000, organization_id=novalys)
    insert.deal("Ailleurs", position=1, value_cents=9, organization_id=other)

    page = client.get(f"/api/organizations/{novalys}").json()
    assert (page["contact_count"], page["deal_count"], page["open_value_cents"]) == (1, 4, 120)
    assert [contact["name"] for contact in page["contacts"]] == ["Camille Roy"]
    assert page["contacts"][0]["organization"] == {"id": novalys, "name": "Novalys"}
    assert [deal["name"] for deal in page["deals"]] == ["Nouvelle", "Négociation", "Gagnée", "Perdue"]
    assert page["deals"][0]["contact"] == {"id": camille, "name": "Camille Roy"}


def test_delete_keeps_contacts_and_deals(client, insert, db):
    novalys = insert.organization()
    camille = insert.contact(organization_id=novalys)
    insert.deal(organization_id=novalys, contact_id=camille)
    insert.activity(contact_id=camille)

    assert client.delete(f"/api/organizations/{novalys}").status_code == 204
    assert client.get("/api/organizations").json() == []
    contact = client.get(f"/api/contacts/{camille}").json()
    assert contact["organization"] is None
    assert contact["activity_count"] == 1
    assert contact["deals"][0]["organization"] is None
