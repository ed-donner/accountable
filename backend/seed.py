"""Sample data, laid out relative to today. Run `uv run python -m backend.seed` to reset."""

import calendar
import random
import sys
from collections.abc import Callable
from datetime import date, datetime, time, timedelta
from itertools import pairwise

from sqlalchemy import Engine, delete, func, insert, select

from backend import db
from backend.migrate import migrate
from backend.rules import DEFAULT_PROBABILITY, STAGES
from backend.settings import load_settings

ORGS = [
    ("Granite Works", "Manufacturing", "granite-works.example", "Family-owned fabricator, three plants."),
    ("Atlas Manufacturing", "Manufacturing", "atlas-mfg.example", "Rolling out MES across sites next year."),
    ("Pinecrest Clinics", "Healthcare", "pinecrest-clinics.example", "Twelve outpatient clinics in the region."),
    ("Kestrel Pharma", "Healthcare", "kestrel-pharma.example", "Strict compliance review on every purchase."),
    ("Harbor Logistics", "Logistics", "harbor-logistics.example", "Runs a fleet of 400 trucks."),
    ("Tidewater Freight", "Logistics", "tidewater-freight.example", ""),
    ("Lumen Retail", "Retail", "lumen-retail.example", "Fast-growing online and in-store chain."),
    ("Maple & Finch", "Retail", "maple-finch.example", "Boutique home goods, eight stores."),
    ("Cobalt Bank", "Finance", "cobalt-bank.example", "Procurement needs three quotes for anything over $50,000."),
    ("Summit Credit Union", "Finance", "summit-cu.example", ""),
    ("Orbit Software", "Software", "orbit-software.example", "Long-standing customer, renews every autumn."),
    ("Verdant Foods", "Food and beverage", "verdant-foods.example", "Cold chain is their main concern."),
]

# (name, org index or None, job title, status)
CONTACTS = [
    ("Hannah Brooks", 0, "Operations director", "customer"),
    ("Felix Moreau", 0, "IT manager", "qualified"),
    ("Ruth Calloway", 0, "Purchasing lead", "lead"),
    ("Dana Whitfield", 1, "VP operations", "customer"),
    ("Marco Bellini", 1, "Plant manager", "qualified"),
    ("Ines Garcia", 1, "Process engineer", "lead"),
    ("Priya Raman", 2, "Practice manager", "customer"),
    ("Owen Hartley", 2, "IT lead", "lead"),
    ("Lena Fischer", 2, "Chief financial officer", "qualified"),
    ("Samuel Achebe", 3, "Head of compliance", "customer"),
    ("Grace Lin", 3, "QA manager", "qualified"),
    ("Victor Nash", 3, "Procurement manager", "lead"),
    ("Tom Okafor", 4, "Chief operating officer", "customer"),
    ("Nadia Petrova", 4, "Fleet manager", "qualified"),
    ("Leo Grant", 4, "Operations analyst", "lead"),
    ("Carla Mendes", 5, "Logistics director", "customer"),
    ("Jonah Fields", 5, "Dispatch lead", "lead"),
    ("Amara Diallo", 5, "Finance manager", "lead"),
    ("Sofia Rossi", 6, "Head of ecommerce", "customer"),
    ("Ben Carter", 6, "Store operations manager", "qualified"),
    ("Maya Patel", 6, "Marketing lead", "lead"),
    ("Elliot Shaw", 7, "Owner", "customer"),
    ("Hana Sato", 7, "Store manager", "lead"),
    ("Rachel Kim", 8, "Digital banking lead", "customer"),
    ("David Mensah", 8, "Chief information officer", "qualified"),
    ("Chloe Durand", 8, "Product owner", "lead"),
    ("Arjun Mehta", 8, "Risk manager", "customer"),
    ("Laura Bennett", 9, "Data director", "customer"),
    ("Peter Novak", 9, "IT manager", "qualified"),
    ("Zoe Clarke", 9, "Member services lead", "lead"),
    ("Isaac Turner", 10, "Chief technology officer", "customer"),
    ("Mia Johansson", 10, "Support lead", "customer"),
    ("Ryan Doyle", 10, "Engineering manager", "qualified"),
    ("Olivia Hayes", 11, "Supply chain director", "customer"),
    ("Noah Weber", 11, "Demand planner", "qualified"),
    ("Ella Moore", 11, "Buyer", "lead"),
    ("Sam Lee", None, "Independent consultant", "lead"),
    ("Kai Anderson", None, "Freelance designer", "lead"),
    ("Julia Costa", None, "Founder", "lead"),
    ("Marcus Reid", None, "Advisor", "customer"),
]

# Closed deals: (name, org, contact, value, final stage, furthest stage before closing, months back, day)
CLOSED_DEALS = [
    ("Store analytics", 6, 18, 84000, "won", "negotiation", 0, 3),
    ("Platform license", 10, 30, 76000, "won", "negotiation", 1, 14),
    ("Kiosk refresh", 6, 20, 38000, "lost", "proposal", 1, 3),
    ("Line sensors", 1, 3, 68000, "won", "proposal", 2, 22),
    ("Patient intake", 2, 6, 42000, "won", "negotiation", 3, 9),
    ("Telehealth add-on", 2, 7, 12000, "lost", "qualified", 4, 18),
    ("Audit trail module", 3, 9, 92000, "won", "negotiation", 5, 12),
    ("Fleet telematics", 4, 12, 54000, "won", "proposal", 6, 25),
    ("Warehouse robotics", 5, 16, 145000, "lost", "negotiation", 6, 8),
    ("Mobile banking refresh", 8, 23, 118000, "won", "negotiation", 7, 16),
    ("Fraud scoring", 8, 25, 60000, "lost", "proposal", 8, 20),
    ("Reporting suite", 9, 27, 38000, "won", "proposal", 9, 6),
    ("Cold chain tracking", 11, 33, 65000, "won", "negotiation", 10, 27),
    ("Pricing engine", 7, 22, 22000, "lost", "new", 10, 11),
    ("Shop floor tablets", 0, 0, 27000, "won", "qualified", 11, 19),
]

# Open deals: (name, org, contact, value, stage, close date in days from today)
OPEN_DEALS = [
    ("ERP pilot", 0, 1, 62000, "new", 87),
    ("Patient portal", 2, 8, 38000, "new", 66),
    ("Fleet tracking rollout", 4, 14, 24000, "new", 52),
    ("Loyalty app", 6, None, 15500, "new", 38),
    ("Customer onboarding", 8, 24, 120000, "qualified", 45),
    ("Route planning", 5, 17, 48000, "qualified", -11),
    ("Clinic scheduling", 2, 6, 32000, "qualified", 10),
    ("POS upgrade", 7, 21, 18500, "qualified", 31),
    ("MES integration", 1, 4, 145000, "proposal", 21),
    ("Data platform", 9, 28, 88000, "proposal", 42),
    ("Supply analytics", 11, 34, 56000, "proposal", -8),
    ("Support renewal", 10, 31, 22000, "proposal", 7),
    ("Compliance suite", 3, 10, 210000, "negotiation", -4),
    ("Warehouse sensors", 4, 13, 74000, "negotiation", 13),
    ("Analytics add-on", 8, 23, 36000, "negotiation", 9),
]

DESCRIPTIONS = {
    "call": [
        "Intro call",
        "Walked through the security questions",
        "Check in after the demo",
        "Discussed renewal terms",
        "Talked through rollout timing",
        "Answered questions on integrations",
        "Call about the budget for next year",
        "Agreed the pilot scope",
    ],
    "email": [
        "Sent revised pricing",
        "Sent the contract redlines",
        "Share the logistics case study",
        "Emailed the proposal",
        "Sent meeting notes and next steps",
        "Shared two customer references",
        "Sent the onboarding plan",
    ],
    "note": [
        "Budget approved for Q1",
        "Prepare for the budget review",
        "Book the kick-off workshop",
        "Chase the signed MSA",
        "Decision expected after the board meeting",
        "A competitor is also pitching",
        "Our champion is moving teams",
        "Asked for a second demo for the finance team",
    ],
}

# Follow-up dates in days from today: overdue, next 7 days, later, and already done.
OVERDUE = [-1, -2, -3, -5, -7, -9, -12, -15]
UPCOMING = [0, 1, 2, 3, 4, 5, 6, 7]
LATER = [10, 14, 18, 25]
DONE = [-2, -4, -6, -10, -14, -20, -25, -30, -40, -50]
ACTIVITY_COUNT = 80

SAMPLE_WHO = {
    "created_by_id": None,
    "created_by_name": "Sample data",
    "updated_by_id": None,
    "updated_by_name": "Sample data",
}


def month_date(today: date, months_back: int, day: int) -> date:
    """A day in the month `months_back` before today's, never after today."""
    year, month = divmod(today.year * 12 + today.month - 1 - months_back, 12)
    last = calendar.monthrange(year, month + 1)[1]
    result = date(year, month + 1, min(day, last))
    return min(result, today)


def at(day: date, hour: int, minute: int = 0) -> datetime:
    return datetime.combine(day, time(hour, minute))


def stage_path(final: str, furthest: str) -> list[str]:
    """Stages a deal passed through from New: up to `furthest`, then `final` if closed."""
    path = list(STAGES[: STAGES.index(furthest) + 1])
    return path + [final] if final in ("won", "lost") else path


def _deal_row(deal_id, name, org, contact, value, stage, close, created, position):
    return {
        "id": deal_id,
        "name": name,
        "organization_id": org + 1,
        "contact_id": None if contact is None else contact + 1,
        "stage": stage,
        "value": value,
        "probability": DEFAULT_PROBABILITY[stage],
        "close_date": close,
        "position": position,
        "created_at": created,
    }


def _history(deal_id: int, path: list[str], start: datetime, end: datetime) -> list[dict]:
    """Stage changes along `path`, spread evenly from `start` to `end`."""
    steps = len(path) - 1
    gap = (end - start) / max(steps, 1)
    return [
        {"deal_id": deal_id, "from_stage": a, "to_stage": b, "changed_at": start + gap * (i + 1)}
        for i, (a, b) in enumerate(pairwise(path))
    ]


def _build_deals(today: date) -> tuple[list[dict], list[dict]]:
    deals, changes, positions = [], [], {s: 0 for s in STAGES}
    for name, org, contact, value, final, furthest, months_back, day in CLOSED_DEALS:
        deal_id = len(deals) + 1
        close = month_date(today, months_back, day)
        path = stage_path(final, furthest)
        created = at(close - timedelta(days=12 * len(path)), 9, 30)
        deals.append(_deal_row(deal_id, name, org, contact, value, final, close, created, positions[final]))
        positions[final] += 1
        changes += _history(deal_id, path, created, at(close, 9, 0))
    for i, (name, org, contact, value, stage, close_in) in enumerate(OPEN_DEALS):
        deal_id = len(deals) + 1
        path = stage_path(stage, stage)
        created = at(today - timedelta(days=10 * len(path) + 5 + i), 10, 15)
        deals.append(
            _deal_row(
                deal_id, name, org, contact, value, stage, today + timedelta(days=close_in), created, positions[stage]
            )
        )
        positions[stage] += 1
        changes += _history(deal_id, path, created, at(today - timedelta(days=1 + i % 5), 11, 0))
    return deals, changes


def _build_activities(today: date, deals: list[dict], rng: random.Random) -> list[dict]:
    open_deals = [d for d in deals if d["stage"] not in ("won", "lost")]
    contact_ids = list(range(1, len(CONTACTS) + 1))
    follow_ups = [(d, False) for d in OVERDUE + UPCOMING + LATER] + [(d, True) for d in DONE]
    rows = []
    for i in range(ACTIVITY_COUNT):
        kind = ("call", "email", "note")[i % 3]
        on_deal = i % 2 == 0
        if i < len(follow_ups):
            offset, done = follow_ups[i]
            due = today + timedelta(days=offset)
            happened = min(due, today) - timedelta(days=rng.randint(2, 10))
            deal = rng.choice(open_deals)
        else:
            due, done = None, False
            deal = rng.choice(deals)
            latest = min(deal["close_date"], today - timedelta(days=1))
            happened = latest - timedelta(days=rng.randint(0, 100))
        rows.append(
            {
                "type": kind,
                "contact_id": None if on_deal else rng.choice(contact_ids),
                "deal_id": deal["id"] if on_deal else None,
                "description": rng.choice(DESCRIPTIONS[kind]),
                "happened_at": at(happened, rng.randint(8, 17), rng.choice([0, 15, 30, 45])),
                "follow_up_date": due,
                "done": done,
            }
        )
    return rows


def build_sample_data(today: date) -> dict[str, list[dict]]:
    """Every sample record, keyed by table name, with dates relative to `today`."""
    rng = random.Random(7)
    joined = lambda: at(today - timedelta(days=rng.randint(120, 600)), 9)
    orgs = [
        {"id": i + 1, "name": n, "industry": ind, "website": web, "notes": notes, "created_at": joined()}
        for i, (n, ind, web, notes) in enumerate(ORGS)
    ]
    contacts = [
        {
            "id": i + 1,
            "name": name,
            "email": name.lower().replace(" ", ".") + "@" + (ORGS[org][2] if org is not None else "mail.example"),
            "phone": f"+1 555 {rng.randint(100, 999)} {rng.randint(1000, 9999)}",
            "job_title": title,
            "organization_id": None if org is None else org + 1,
            "status": status,
            "created_at": joined(),
        }
        for i, (name, org, title, status) in enumerate(CONTACTS)
    ]
    deals, changes = _build_deals(today)
    data: dict[str, list[dict]] = {
        "organizations": orgs,
        "contacts": contacts,
        "deals": deals,
        "stage_changes": changes,
        "activities": _build_activities(today, deals, rng),
    }
    for table in ("organizations", "contacts", "deals", "activities"):
        for row in data[table]:
            row.update(SAMPLE_WHO)
    return data


TABLES = [db.organizations, db.contacts, db.deals, db.stage_changes, db.activities]


def sequence_resets() -> list:
    """Statements that move each table's id counter past its highest id (Postgres only).

    The sample rows are inserted with explicit ids, which doesn't advance Postgres's counter,
    so the next new record would reuse id 1, 2, 3 and collide.
    """
    return [
        select(func.setval(func.pg_get_serial_sequence(t.name, "id"), select(func.max(t.c.id)).scalar_subquery()))
        for t in TABLES
    ]


def reset(engine: Engine, today: date) -> None:
    """Delete every record and insert the sample data, in one transaction."""
    data = build_sample_data(today)
    with engine.begin() as conn:
        for table in reversed(TABLES):
            conn.execute(delete(table))
        for table in TABLES:
            conn.execute(insert(table), data[table.name])
        if conn.dialect.name == "postgresql":
            for statement in sequence_resets():
                conn.execute(statement)


def is_empty(engine: Engine) -> bool:
    with engine.connect() as conn:
        return conn.scalar(select(func.count()).select_from(db.organizations)) == 0


def run(engine: Engine, today: date, yes: bool, ask: Callable[[str], str] = input) -> bool:
    """Migrate, then reset to the sample data. On Postgres, asks first unless `yes`. True if it ran."""
    if engine.dialect.name == "postgresql" and not yes:
        question = f"This deletes every record in the database at {engine.url.host}. Type 'yes' to go on: "
        if ask(question).strip().lower() != "yes":
            return False
    migrate(engine)
    reset(engine, today)
    return True


if __name__ == "__main__":
    engine = db.make_engine(load_settings().database_url)
    if run(engine, date.today(), yes="--yes" in sys.argv):
        print(f"Sample data loaded into {engine.url.render_as_string(hide_password=True)}")
    else:
        print("Nothing changed.")
