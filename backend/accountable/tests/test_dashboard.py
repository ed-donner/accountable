"""R60–R66 against a small hand-made dataset with known answers, on fixed days."""

import datetime as dt

import pytest

from accountable import config

from .conftest import log


def dash(client):
    r = client.get("/api/dashboard")
    assert r.status_code == 200
    return r.json()


@pytest.fixture
def data(api):
    """Today is 15 Jun 2026."""
    c = api.contact()
    api.deal(name="n", stage="new", value=1000, close_date="2026-07-01")  # expected 100
    api.deal(name="p", stage="proposal", value=2000, close_date="2026-06-01")  # late, expected 1000
    api.deal(name="g", stage="negotiation", value=4000, probability=60, contact_id=c["id"])  # expected 2400
    api.deal(name="w1", stage="won", value=500, close_date="2026-06-02")
    api.deal(name="w2", stage="won", value=700, close_date="2026-05-31")
    api.deal(name="w3", stage="won", value=900, close_date="2025-07-01")  # first day of the 12-month window
    api.deal(name="w-old", stage="won", value=9999, close_date="2025-06-30")  # 13 months ago: outside
    api.deal(name="l1", stage="lost", value=300, close_date="2026-06-10")
    api.deal(name="l-old", stage="lost", value=300, close_date="2025-05-01")
    return c


def test_kpis(client, data):
    k = dash(client)["kpis"]
    assert (k["open_value"], k["open_count"], k["expected_revenue"]) == (7000, 3, 3500)
    assert (k["won_this_month"], k["won_last_month"], k["won_this_month_count"]) == (500, 700, 1)
    assert (k["won_12m_count"], k["lost_12m_count"]) == (3, 1)
    assert k["win_rate"] == 75.0
    assert k["late_count"] == 1


def test_win_rate_with_nothing_closed(client):
    assert dash(client)["kpis"]["win_rate"] is None


def test_monthly_is_12_months_ending_now_with_zeros(client, data):
    m = dash(client)["monthly"]
    assert [x["month"] for x in m] == [
        "2025-07",
        "2025-08",
        "2025-09",
        "2025-10",
        "2025-11",
        "2025-12",
        "2026-01",
        "2026-02",
        "2026-03",
        "2026-04",
        "2026-05",
        "2026-06",
    ]
    by = {x["month"]: x for x in m}
    assert by["2025-07"]["revenue_won"] == 900
    assert by["2026-05"]["revenue_won"] == 700
    assert (by["2026-06"]["revenue_won"], by["2026-06"]["won_count"], by["2026-06"]["lost_count"]) == (500, 1, 1)
    assert by["2025-08"] == {"month": "2025-08", "revenue_won": 0, "won_count": 0, "lost_count": 0}
    assert sum(x["revenue_won"] for x in m) == 2100  # the 13-month-old win is left out


@pytest.mark.parametrize(
    "today, last, first",
    [
        (dt.date(2026, 6, 1), "2026-06", "2025-07"),
        (dt.date(2026, 6, 30), "2026-06", "2025-07"),
        (dt.date(2026, 1, 1), "2026-01", "2025-02"),
    ],
)
def test_month_boundaries(client, today, last, first):
    config.freeze(today)
    m = dash(client)["monthly"]
    assert (m[0]["month"], m[-1]["month"], len(m)) == (first, last, 12)


@pytest.mark.parametrize(
    "today, this_month, last_month",
    [
        (dt.date(2026, 7, 1), "2026-07-01", "2026-06-30"),
        (dt.date(2026, 7, 31), "2026-07-31", "2026-06-01"),
    ],
)
def test_won_this_month_on_the_first_and_last_day(api, client, today, this_month, last_month):
    config.freeze(today)
    api.deal(stage="won", value=100, close_date=this_month)
    api.deal(stage="won", value=200, close_date=last_month)
    k = dash(client)["kpis"]
    assert (k["won_this_month"], k["won_last_month"]) == (100, 200)


def test_funnel_counts_value_reaching_each_stage(client, data):
    f = {x["stage"]: x for x in dash(client)["funnel"]}
    won = 500 + 700 + 900
    assert list(f) == ["new", "qualified", "proposal", "negotiation", "won"]
    assert (f["new"]["value"], f["new"]["count"]) == (7000 + won, 6)
    assert (f["qualified"]["value"], f["qualified"]["count"]) == (6000 + won, 5)
    assert (f["proposal"]["value"], f["proposal"]["count"]) == (6000 + won, 5)
    assert (f["negotiation"]["value"], f["negotiation"]["count"]) == (4000 + won, 4)
    assert (f["won"]["value"], f["won"]["count"]) == (won, 3)


def test_stage_breakdown(client, data):
    s = {x["stage"]: x for x in dash(client)["stages"]}
    assert (s["proposal"]["count"], s["proposal"]["value"], s["proposal"]["expected"], s["proposal"]["late"]) == (
        1,
        2000,
        1000,
        1,
    )
    assert s["negotiation"]["expected"] == 2400
    assert s["qualified"] == {"stage": "qualified", "count": 0, "value": 0, "expected": 0, "late": 0, "top": []}
    assert (s["won"]["count"], s["won"]["value"], s["won"]["expected"]) == (3, 2100, None)
    assert s["proposal"]["top"][0]["name"] == "p" and s["proposal"]["top"][0]["is_late"] is True


def test_follow_ups(api, client):
    c = api.contact()
    for due, text in [
        ("2026-06-14", "yesterday"),
        ("2026-06-01", "two weeks ago"),
        ("2026-06-15", "today"),
        ("2026-06-22", "in a week"),
        ("2026-06-23", "in eight days"),
        ("2026-06-16", "tomorrow"),
    ]:
        log(api, contact_id=c["id"], description=text, follow_up_date=due)
    done = log(api, contact_id=c["id"], description="done one", follow_up_date="2026-06-14")
    client.patch(f"/api/activities/{done['id']}/done", json={"done": True})
    log(api, contact_id=c["id"], description="no follow-up")
    d = dash(client)
    assert [a["description"] for a in d["overdue"]] == ["two weeks ago", "yesterday"]
    assert [a["description"] for a in d["upcoming"]] == ["today", "tomorrow", "in a week"]
    assert d["overdue"][0]["contact_name"] == "Priya Shah"


def test_recent_activity_is_the_10_latest_of_any_kind(api, client):
    c = api.contact()
    d = api.deal(contact_id=c["id"])
    for i in range(12):
        log(api, contact_id=c["id"], description=f"note {i}", occurred_at=f"2026-06-{i + 1:02d}T09:00:00")
    api.put_deal(d, stage="qualified")  # now: 15 Jun 12:00
    recent = dash(client)["recent"]
    assert len(recent) == 10
    assert recent[0]["description"] == "Moved from New to Qualified"
    assert [r["description"] for r in recent[1:3]] == ["note 11", "note 10"]


def test_reflects_a_deal_marked_won(api, client, data):
    before = dash(client)["kpis"]
    g = next(x for x in client.get("/api/deals").json() if x["name"] == "g")
    client.post(f"/api/deals/{g['id']}/move", json={"stage": "won", "index": 0})
    after = dash(client)["kpis"]
    assert after["won_this_month"] == before["won_this_month"] + 4000
    assert after["open_count"] == before["open_count"] - 1


def test_a_win_dated_later_this_month_counts_everywhere(api, client):
    """Review finding 2 and R33: a won deal counts in the month of its close date, even if that
    is later this month, in the KPI, the chart, the win rate, the funnel and the strip alike."""
    api.deal(stage="won", value=1000, close_date="2026-06-25")
    api.deal(stage="won", value=5000, close_date="2026-07-01")  # next month: not yet
    d = dash(client)
    assert d["kpis"]["won_this_month"] == 1000
    assert d["monthly"][-1]["revenue_won"] == 1000
    assert (d["kpis"]["win_rate"], d["kpis"]["won_12m_count"]) == (100.0, 1)
    assert next(f for f in d["funnel"] if f["stage"] == "won")["value"] == 1000
    assert next(s for s in d["stages"] if s["stage"] == "won")["value"] == 1000


@pytest.mark.parametrize("today", [dt.date(2026, 12, 15), dt.date(2026, 2, 10)])
def test_window_end_at_year_end_and_in_february(api, client, today):
    config.freeze(today)
    last = {12: "2026-12-31", 2: "2026-02-28"}[today.month]
    api.deal(stage="won", value=10, close_date=last)
    assert dash(client)["monthly"][-1]["revenue_won"] == 10
