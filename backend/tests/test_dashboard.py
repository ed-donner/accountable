"""Des données choisies pour que chaque résultat se calcule à la main."""

from datetime import datetime

import pytest


@pytest.fixture
def dashboard(client):
    def read():
        response = client.get("/api/dashboard")
        assert response.status_code == 200, response.text
        return response.json()

    return read


def funnel(data):
    return {step["stage"]: step["value_cents"] for step in data["funnel"]}


def test_content(dashboard):
    data = dashboard()
    assert set(data) == {"key_figures", "months", "funnel", "follow_ups", "recent_activities"}
    assert data["key_figures"] == {
        "won_value_cents": 0,
        "won_count": 0,
        "open_value_cents": 0,
        "expected_value_cents": 0,
    }
    assert data["months"] == [
        {"month": f"2026-{month:02}", "won_value_cents": 0, "won_count": 0} for month in range(7, 13)
    ]
    assert data["funnel"] == [
        {"stage": stage, "value_cents": 0} for stage in ("new", "qualified", "proposal", "negotiation", "won")
    ]
    assert data["follow_ups"] == data["recent_activities"] == []


def test_won_by_month(dashboard, insert, d):
    for value, day in [
        (100, d(1)),
        (20, d(23)),  # décembre, premier et dernier jour possibles
        (3000, d(31, 10)),  # dernier jour d'octobre
        (40000, d(1, 7)),  # premier jour de la période
        (500000, d(30, 6)),  # la veille : hors période
        (6000000, d(15, 12, 2025)),  # même mois, un an avant
    ]:
        insert.deal(stage="won", value_cents=value, close_date=day)
    insert.deal(stage="lost", value_cents=7, close_date=d(10))
    insert.deal(value_cents=8, close_date=d(10))

    data = dashboard()
    assert [(m["month"], m["won_value_cents"], m["won_count"]) for m in data["months"]] == [
        ("2026-07", 40000, 1),
        ("2026-08", 0, 0),
        ("2026-09", 0, 0),
        ("2026-10", 3000, 1),
        ("2026-11", 0, 0),
        ("2026-12", 120, 2),
    ]
    assert (data["key_figures"]["won_value_cents"], data["key_figures"]["won_count"]) == (120, 2)


@pytest.mark.parametrize(
    ("now", "months"),
    [
        (datetime(2027, 1, 1, 8), ["2026-08", "2026-09", "2026-10", "2026-11", "2026-12", "2027-01"]),
        (datetime(2028, 2, 29, 8), ["2027-09", "2027-10", "2027-11", "2027-12", "2028-01", "2028-02"]),
        (datetime(2027, 5, 31, 8), ["2026-12", "2027-01", "2027-02", "2027-03", "2027-04", "2027-05"]),
    ],
)
def test_period_crosses_the_year(dashboard, set_now, now, months):
    set_now(now)
    assert [month["month"] for month in dashboard()["months"]] == months


def test_open_pipeline_and_expected_revenue(dashboard, insert):
    insert.deal(value_cents=100_000, probability=10)
    insert.deal(stage="qualified", value_cents=50_000, probability=25)
    insert.deal(stage="proposal", value_cents=20_000, probability=40)
    insert.deal(stage="negotiation", value_cents=1_000, probability=60)
    insert.deal(stage="won", value_cents=9_999_999)
    insert.deal(stage="lost", value_cents=9_999_999)
    figures = dashboard()["key_figures"]
    assert figures["open_value_cents"] == 171_000
    assert figures["expected_value_cents"] == 10_000 + 12_500 + 8_000 + 600


@pytest.mark.parametrize(
    ("values", "expected"),
    [([(5, 10)], 1), ([(4, 10)], 0), ([(4, 10), (4, 10)], 1), ([(99_999_999_999, 100)], 99_999_999_999)],
)
def test_expected_revenue_is_rounded_once_and_half_up(dashboard, insert, values, expected):
    for value, probability in values:
        insert.deal(value_cents=value, probability=probability)
    assert dashboard()["key_figures"]["expected_value_cents"] == expected


def test_funnel(dashboard, insert, d):
    insert.deal(stage="new", value_cents=1)
    insert.deal(stage="proposal", value_cents=10, close_date=d(1, 1, 2020))  # ouverte : compte toujours
    insert.deal(stage="won", value_cents=100, close_date=d(1, 7))
    insert.deal(stage="lost", value_cents=1_000, lost_from_stage="qualified", close_date=d(1, 9))
    insert.deal(stage="lost", value_cents=10_000, lost_from_stage="negotiation", close_date=d(23))
    insert.deal(stage="won", value_cents=100_000, close_date=d(30, 6))  # hors période
    insert.deal(stage="lost", value_cents=1_000_000, lost_from_stage="new", close_date=d(30, 6))  # hors période
    assert funnel(dashboard()) == {
        "new": 11_111,
        "qualified": 11_110,
        "proposal": 10_110,
        "negotiation": 10_100,
        "won": 100,
    }


def test_follow_ups(dashboard, insert, d):
    camille, deal = insert.contact(), insert.deal()
    insert.activity("À venir", contact_id=camille, follow_up_date=d(2, 1, 2027))
    insert.activity("Aujourd'hui", deal_id=deal, follow_up_date=d(23))
    insert.activity("En retard", contact_id=camille, follow_up_date=d(22))
    insert.activity("Très en retard", contact_id=camille, follow_up_date=d(1, 5))
    insert.activity("Faite", contact_id=camille, follow_up_date=d(20), done=True)
    insert.activity("Sans relance", contact_id=camille)
    follow_ups = dashboard()["follow_ups"]
    assert [(f["description"], f["is_overdue"]) for f in follow_ups] == [
        ("Très en retard", True),
        ("En retard", True),
        ("Aujourd'hui", False),
        ("À venir", False),
    ]
    assert follow_ups[2]["deal"] == {"id": deal, "name": "Entrepôt"}
    assert follow_ups[0]["contact"] == {"id": camille, "name": "Camille Roy"}


def test_every_follow_up_is_returned(dashboard, insert, d):
    camille = insert.contact()
    for _ in range(30):
        insert.activity(contact_id=camille, follow_up_date=d(30))
    assert len(dashboard()["follow_ups"]) == 30


def test_recent_activities(dashboard, client, insert):
    camille = insert.contact()
    for day in range(1, 13):
        insert.activity(f"{day}", contact_id=camille, occurred_at=datetime(2026, 12, day, 9))
    insert.activity("Prévue demain", contact_id=camille, occurred_at=datetime(2026, 12, 24, 9))
    client.patch(f"/api/deals/{insert.deal()}", json={"stage": "qualified"})
    assert [a["description"] for a in dashboard()["recent_activities"]] == [
        "Passée de Nouvelle à Qualifiée",
        *(str(day) for day in range(12, 3, -1)),
    ]


def test_figures_follow_a_sale(client, dashboard, insert):
    deal = insert.deal(value_cents=5_000, probability=10)
    client.post(f"/api/deals/{deal}/move", json={"stage": "won", "position": 0})
    data = dashboard()
    assert data["key_figures"] == {
        "won_value_cents": 5_000,
        "won_count": 1,
        "open_value_cents": 0,
        "expected_value_cents": 0,
    }
    assert funnel(data)["won"] == 5_000


def test_sample_data_matches_the_mockup(dashboard, db):
    from app import sample_data
    from app.schema import metadata

    with db.write() as conn:
        rows = sample_data.build(datetime(2026, 12, 23, 10, 30))
        for table in metadata.sorted_tables:
            conn.execute(table.insert(), rows[table.name])
    data = dashboard()
    assert data["key_figures"] == {
        "won_value_cents": 4_660_000,
        "won_count": 2,
        "open_value_cents": 15_410_000,
        "expected_value_cents": 5_655_000,
    }
    assert list(funnel(data).values()) == [27_760_000, 25_470_000, 21_050_000, 14_010_000, 9_410_000]
    assert len(data["follow_ups"]) == 7
