from .conftest import log


def descriptions(entries):
    return [e["description"] for e in entries]


def test_contact_timeline(api, client):
    c = api.contact(status="lead")
    d = api.deal(contact_id=c["id"], stage="negotiation")
    log(api, contact_id=c["id"], description="Own note", occurred_at="2026-06-01T09:00:00")
    log(api, deal_id=d["id"], description="On the deal", occurred_at="2026-06-02T09:00:00")
    other = api.contact(name="Someone else")
    log(api, contact_id=other["id"], description="Not theirs")
    api.put_deal(d, stage="won")  # stage change + status change, both at 12:00 on the 15th
    t = api.ok(client.get(f"/api/contacts/{c['id']}/timeline"))
    assert descriptions(t) == ["Status changed from Lead to Customer", "Moved from Negotiation to Won", "On the deal", "Own note"]
    assert t[0]["system"] and t[1]["system"]


def test_deal_timeline(api, client):
    c = api.contact()
    d = api.deal(contact_id=c["id"])
    log(api, contact_id=c["id"], description="Contact only", occurred_at="2026-06-01T09:00:00")
    log(api, deal_id=d["id"], description="On the deal", occurred_at="2026-06-02T09:00:00")
    api.put_deal(d, stage="qualified")
    assert descriptions(api.ok(client.get(f"/api/deals/{d['id']}/timeline"))) == ["Moved from New to Qualified", "On the deal"]


def test_organization_timeline_merges_without_duplicates(api, client):
    org = api.org()
    c = api.contact(organization_id=org["id"])
    d = api.deal(organization_id=org["id"], contact_id=c["id"])
    elsewhere = api.deal(name="Elsewhere")
    log(api, contact_id=c["id"], description="Contact note", occurred_at="2026-06-01T09:00:00")
    log(api, deal_id=d["id"], description="Deal and contact", occurred_at="2026-06-02T09:00:00")  # linked to both
    log(api, deal_id=elsewhere["id"], description="Not theirs")
    t = api.ok(client.get(f"/api/organizations/{org['id']}/timeline"))
    assert descriptions(t) == ["Deal and contact", "Contact note"]


def test_newest_first_with_ties_broken_by_id(api, client):
    c = api.contact()
    for text in ("first", "second", "third"):
        log(api, contact_id=c["id"], description=text, occurred_at="2026-06-01T09:00:00")
    log(api, contact_id=c["id"], description="earlier", occurred_at="2026-05-01T09:00:00")
    assert descriptions(api.ok(client.get(f"/api/contacts/{c['id']}/timeline"))) == ["third", "second", "first", "earlier"]


def test_missing_record_timelines_are_404(client):
    for kind in ("contacts", "deals", "organizations"):
        assert client.get(f"/api/{kind}/999/timeline").status_code == 404
