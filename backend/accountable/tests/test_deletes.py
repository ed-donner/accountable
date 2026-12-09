"""R40–R43: deletes keep or remove linked records as the intent says, and the impact counts match."""

from sqlalchemy import select

from accountable import db


def no_orphans(engine):
    with engine.connect() as conn:
        org_ids = {r.id for r in conn.execute(select(db.organizations.c.id))}
        contact_ids = {r.id for r in conn.execute(select(db.contacts.c.id))}
        deal_ids = {r.id for r in conn.execute(select(db.deals.c.id))}
        for r in conn.execute(select(db.contacts)):
            assert r.organization_id in org_ids | {None}
        for r in conn.execute(select(db.deals)):
            assert r.organization_id in org_ids | {None}
            assert r.contact_id in contact_ids | {None}
        for r in conn.execute(select(db.activities)):
            assert r.contact_id in contact_ids | {None}
            assert r.deal_id in deal_ids | {None}
            assert r.contact_id or r.deal_id


def test_organization_delete_keeps_its_contacts_and_deals(api, client, engine):
    org = api.org()
    c = api.contact(organization_id=org["id"])
    api.contact(organization_id=org["id"], name="Second")
    d = api.deal(organization_id=org["id"])
    assert api.ok(client.get(f"/api/organizations/{org['id']}/delete-impact")) == {"contacts": 2, "deals": 1}
    client.delete(f"/api/organizations/{org['id']}")
    assert api.ok(client.get(f"/api/contacts/{c['id']}"))["organization_id"] is None
    assert api.ok(client.get(f"/api/deals/{d['id']}"))["organization_id"] is None
    no_orphans(engine)


def test_contact_delete(api, client, engine):
    c = api.contact()
    d = api.deal(contact_id=c["id"])
    only_theirs = api.activity(engine, contact_id=c["id"])
    on_the_deal = api.activity(engine, contact_id=c["id"], deal_id=d["id"])
    impact = api.ok(client.get(f"/api/contacts/{c['id']}/delete-impact"))
    assert impact == {"activities_deleted": 1, "activities_kept": 1, "deals_unlinked": 1}
    client.delete(f"/api/contacts/{c['id']}")
    ids = {a["id"]: a for a in api.entries(engine)}
    assert only_theirs not in ids
    assert ids[on_the_deal]["contact_id"] is None and ids[on_the_deal]["deal_id"] == d["id"]
    assert api.ok(client.get(f"/api/deals/{d['id']}"))["contact_id"] is None
    no_orphans(engine)


def test_deal_delete_removes_all_its_activities(api, client, engine):
    c = api.contact()
    d = api.deal(contact_id=c["id"])
    api.put_deal(d, stage="qualified")  # a stage-change entry
    api.activity(engine, contact_id=c["id"], deal_id=d["id"])
    kept = api.activity(engine, contact_id=c["id"])
    assert api.ok(client.get(f"/api/deals/{d['id']}/delete-impact")) == {"activities": 2}
    client.delete(f"/api/deals/{d['id']}")
    assert [a["id"] for a in api.entries(engine)] == [kept]
    no_orphans(engine)


def test_deal_delete_closes_the_gap_in_its_column(api, client):
    a, b, c = api.deal(name="a"), api.deal(name="b"), api.deal(name="c")  # c at 0, b at 1, a at 2
    client.delete(f"/api/deals/{b['id']}")
    positions = {x["name"]: x["position"] for x in api.ok(client.get("/api/deals"))}
    assert positions == {"c": 0, "a": 1}


def test_a_failed_request_changes_nothing(api, client, engine, monkeypatch):
    """The delete runs in one transaction: if any step fails, nothing is half done."""
    from accountable import rules

    org = api.org()
    api.contact(organization_id=org["id"])

    def boom(*a, **k):
        raise RuntimeError("disk full")

    monkeypatch.setattr(rules, "delete", boom)
    try:
        client.delete(f"/api/organizations/{org['id']}")
    except RuntimeError:
        pass
    assert api.ok(client.get("/api/contacts"))[0]["organization_id"] == org["id"]
