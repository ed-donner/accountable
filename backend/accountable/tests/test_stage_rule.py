"""R31–R34 through PUT /api/deals/{id} (the edit form)."""


def setup(api, status="lead", **deal):
    c = api.contact(status=status)
    return c, api.deal(contact_id=c["id"], **deal)


def test_probability_resets_even_if_set_by_hand(api):
    _, d = setup(api, probability=40)
    assert d["probability"] == 40
    assert api.put_deal(d, stage="proposal")["probability"] == 50


def test_a_moved_entry_on_the_deal_and_its_contact(api, engine):
    c, d = setup(api, stage="proposal")
    api.put_deal(d, stage="negotiation")
    [entry] = api.entries(engine, type="stage_change")
    assert entry["description"] == "Moved from Proposal to Negotiation"
    assert (entry["deal_id"], entry["contact_id"]) == (d["id"], c["id"])
    assert entry["occurred_at"] == "2026-06-15T12:00:00"


def test_a_deal_without_a_contact_gets_the_entry_on_the_deal_only(api, engine):
    d = api.deal()
    api.put_deal(d, stage="qualified")
    [entry] = api.entries(engine, type="stage_change")
    assert entry["contact_id"] is None and entry["deal_id"] == d["id"]


def test_won_or_lost_closes_today(api):
    _, d = setup(api, close_date="2026-09-01")
    assert api.put_deal(d, stage="won")["close_date"] == "2026-06-15"
    _, d2 = setup(api, close_date="2026-09-01")
    assert api.put_deal(d2, stage="lost")["close_date"] == "2026-06-15"


def test_won_promotes_a_lead_with_a_status_entry(api, client, engine):
    c, d = setup(api, status="lead")
    api.put_deal(d, stage="won")
    assert api.ok(client.get(f"/api/contacts/{c['id']}"))["status"] == "customer"
    [entry] = api.entries(engine, type="status_change")
    assert entry["description"] == "Status changed from Lead to Customer"
    assert entry["contact_id"] == c["id"] and entry["deal_id"] is None


def test_a_customer_stays_a_customer_and_gets_no_status_entry(api, engine):
    _, d = setup(api, status="customer")
    api.put_deal(d, stage="won")
    assert api.entries(engine, type="status_change") == []


def test_lost_changes_no_status(api, client, engine):
    c, d = setup(api, status="qualified")
    api.put_deal(d, stage="lost")
    assert api.ok(client.get(f"/api/contacts/{c['id']}"))["status"] == "qualified"
    assert api.entries(engine, type="status_change") == []


def test_status_is_never_lowered_by_a_deal(api, client):
    c, d = setup(api, status="customer", stage="won")
    api.put_deal(d, stage="lost")
    assert api.ok(client.get(f"/api/contacts/{c['id']}"))["status"] == "customer"


def test_stage_and_probability_changed_together_keeps_the_hand_set_value(api):
    _, d = setup(api)
    assert api.put_deal(d, stage="proposal", probability=65)["probability"] == 65


def test_a_probability_change_alone_is_kept_with_no_entry(api, engine):
    _, d = setup(api, stage="proposal")
    assert api.put_deal(d, probability=60)["probability"] == 60
    assert api.entries(engine, type="stage_change") == []
    later = api.put_deal({**d, "probability": 60}, name="Renamed")
    assert later["probability"] == 60


def test_close_date_can_be_edited_after_won(api):
    _, d = setup(api)
    won = api.put_deal(d, stage="won")
    assert api.put_deal(won, close_date="2026-05-31")["close_date"] == "2026-05-31"


def test_won_in_the_form_with_a_hand_set_close_date_keeps_it(api):
    _, d = setup(api, close_date="2026-09-01")
    assert api.put_deal(d, stage="won", close_date="2026-06-10")["close_date"] == "2026-06-10"


def test_the_deal_moves_to_the_top_of_its_new_column(api, client):
    api.deal(stage="proposal", name="Already there")
    _, d = setup(api)
    assert api.put_deal(d, stage="proposal")["position"] == 0
    positions = sorted(x["position"] for x in api.ok(client.get("/api/deals")) if x["stage"] == "proposal")
    assert positions == [0, 1]


def test_changing_contact_and_stage_together_uses_the_new_contact(api, client):
    """Review finding 1: the entry and the promotion go to the contact the deal has after the edit."""
    old = api.contact(name="Old Contact")
    new = api.contact(name="New Contact")
    d = api.deal(stage="negotiation", contact_id=old["id"])
    api.put_deal(d, stage="won", contact_id=new["id"])
    assert client.get(f"/api/contacts/{new['id']}").json()["status"] == "customer"
    assert client.get(f"/api/contacts/{old['id']}").json()["status"] == "lead"
    new_tl = [e["description"] for e in client.get(f"/api/contacts/{new['id']}/timeline").json()]
    assert "Moved from Negotiation to Won" in new_tl
    assert "Status changed from Lead to Customer" in new_tl
    assert client.get(f"/api/contacts/{old['id']}/timeline").json() == []
