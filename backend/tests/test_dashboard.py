"""Dashboard figures against hand-built data. Today is Jun 15, 2026, so the window is Jul 2025 to Jun 2026."""

import pytest

from backend.tests.conftest import ok


def deal_body(deal, **changes):
    keys = ("name", "organization_id", "contact_id", "stage", "value", "probability", "close_date")
    return {k: deal[k] for k in keys} | changes


@pytest.fixture
def data(client, make_org, make_deal):
    org = make_org("Acme")["id"]
    make_deal("W1", org, 10000, stage="won", close_date="2026-06-03")
    make_deal("W2", org, 20000, stage="won", close_date="2026-05-10")
    make_deal("W3", org, 5000, stage="won", close_date="2025-07-01")
    make_deal("W4 too old", org, 7000, stage="won", close_date="2025-06-30")
    lost = make_deal("L1", org, 3000)
    for stage in ("qualified", "proposal", "lost"):
        lost = ok(client.post(f"/api/deals/{lost['id']}/move", json={"stage": stage, "position": 0}))
    ok(client.put(f"/api/deals/{lost['id']}", json=deal_body(lost, close_date="2026-05-20")))
    o1 = make_deal("O1", org, 40000, stage="qualified", close_date="2026-06-25")
    make_deal("O2", org, 60000, stage="negotiation", probability=80, close_date="2026-06-13")
    return {"o1": o1}


def dashboard(client):
    return ok(client.get("/api/dashboard"))


def test_summary(client, data):
    s = dashboard(client)["summary"]
    assert (s["revenue_this_month"], s["revenue_last_month"]) == (10000, 20000)
    assert (s["open_value"], s["open_count"]) == (100000, 2)
    assert s["expected_revenue"] == 58000
    assert (s["won_12_months"], s["lost_12_months"], s["win_rate"]) == (3, 1, 0.75)


def test_monthly_series(client, data):
    months = {m["month"]: m for m in dashboard(client)["months"]}
    first, *_, last = months
    assert (first, last, len(months)) == ("2025-07", "2026-06", 12)
    assert months["2025-07"] == {"month": "2025-07", "revenue": 5000, "won": 1, "lost": 0}
    assert months["2026-05"] == {"month": "2026-05", "revenue": 20000, "won": 1, "lost": 1}
    assert months["2026-06"] == {"month": "2026-06", "revenue": 10000, "won": 1, "lost": 0}
    assert months["2025-12"] == {"month": "2025-12", "revenue": 0, "won": 0, "lost": 0}
    assert "2025-06" not in months


def test_funnel_counts_lost_deal_up_to_its_furthest_stage(client, data):
    funnel = {f["stage"]: f["value"] for f in dashboard(client)["funnel"]}
    assert funnel == {"new": 145000, "qualified": 145000, "proposal": 105000, "negotiation": 102000, "won": 42000}


def test_open_stage_totals(client, data):
    stages = {s["stage"]: (s["count"], s["value"], s["expected_revenue"]) for s in dashboard(client)["open_stages"]}
    assert stages == {
        "new": (0, 0, 0),
        "qualified": (1, 40000, 10000),
        "proposal": (0, 0, 0),
        "negotiation": (1, 60000, 48000),
    }


def test_follow_ups(client, make_contact, make_activity):
    contact = make_contact()["id"]
    for name, due, done in [
        ("B", "2026-06-14", False),
        ("A", "2026-06-10", False),
        ("D", "2026-06-22", False),
        ("C", "2026-06-15", False),
        ("Too late", "2026-06-23", False),
        ("Done", "2026-06-12", True),
    ]:
        make_activity(name, contact_id=contact, follow_up_date=due, done=done)
    follow_ups = dashboard(client)["follow_ups"]
    assert [(f["description"], f["days_late"]) for f in follow_ups["overdue"]] == [("A", 5), ("B", 1)]
    assert [f["description"] for f in follow_ups["upcoming"]] == ["C", "D"]
    assert follow_ups["overdue"][0]["contact"]["name"] == "Jane Doe"


def test_recent_activity_mixes_the_ten_newest(client, make_deal, make_activity):
    deal = make_deal()
    for i in range(11):
        make_activity(f"Activity {i}", deal_id=deal["id"])
    ok(client.post(f"/api/deals/{deal['id']}/move", json={"stage": "qualified", "position": 0}))
    recent = dashboard(client)["recent"]
    assert len(recent) == 10
    assert recent[0]["kind"] == "stage_change" and recent[0]["deal"]["name"] == "Acme renewal"
    assert [e["description"] for e in recent[1:]] == [f"Activity {i}" for i in range(10, 1, -1)]


def test_winning_a_deal_changes_the_figures(client, data):
    before = dashboard(client)["summary"]
    ok(client.post(f"/api/deals/{data['o1']['id']}/move", json={"stage": "won", "position": 0}))
    after = dashboard(client)["summary"]
    assert after["revenue_this_month"] == before["revenue_this_month"] + 40000
    assert after["open_value"] == before["open_value"] - 40000
    assert after["won_12_months"] == before["won_12_months"] + 1


def test_empty_database(client):
    d = dashboard(client)
    assert d["summary"]["win_rate"] is None
    assert all(f["value"] == 0 for f in d["funnel"])
    assert d["recent"] == [] and d["follow_ups"] == {"overdue": [], "upcoming": []}
