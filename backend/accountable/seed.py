"""Sample data (spec §6). `npm run seed` drops the tables, recreates them and loads this.

Everything comes from a fixed random seed, so names and amounts are the same every run;
dates are relative to today so the dashboard always looks current.
"""

from __future__ import annotations

import datetime as dt
import random
import re
from collections import defaultdict

from faker import Faker
from sqlalchemy import Connection, insert

from . import config, db
from .constants import STAGE_IDS, STAGE_LABEL, STAGE_PROBABILITY, STATUS_LABEL

SEED = 20261209

INDUSTRIES = {
    "Software": ["Labs", "Systems", "Cloud", "Software", "Digital"],
    "Manufacturing": ["Works", "Industries", "Fabrication", "Manufacturing", "Engineering"],
    "Retail": ["Stores", "Retail", "Market", "Outfitters", "Goods"],
    "Healthcare": ["Health", "Clinics", "Medical", "Care", "Diagnostics"],
    "Logistics": ["Logistics", "Freight", "Shipping", "Transport", "Distribution"],
    "Finance": ["Capital", "Partners", "Financial", "Advisors", "Bank"],
    "Construction": ["Builders", "Construction", "Contracting", "Developments", "Homes"],
    "Hospitality": ["Hotels", "Hospitality", "Resorts", "Restaurants", "Catering"],
    "Education": ["Academy", "Learning", "College", "Schools", "Training"],
}

PRODUCTS = {
    "Software": ["Analytics licences – {n} seats", "CRM rollout – {n} users", "Cloud migration", "Support contract – {y} years", "Data platform pilot"],
    "Manufacturing": ["CNC tooling – {n} units", "Line sensors – {n} units", "Maintenance contract", "Safety equipment refresh", "Conveyor upgrade"],
    "Retail": ["Point-of-sale terminals – {n} units", "Store fit-out", "Loyalty programme", "Shelf labels – {n} stores", "Seasonal display stands"],
    "Healthcare": ["Patient monitors – {n} units", "Clinic scheduling system", "Lab equipment service", "Staff training programme", "Sterilisation units – {n} units"],
    "Logistics": ["Warehouse scanners – {n} units", "Fleet tracking – {n} vehicles", "Forklift lease", "Route planning software", "Pallet racking"],
    "Finance": ["Compliance audit", "Advisory retainer", "Reporting dashboards", "Security review", "Trading desk hardware"],
    "Construction": ["Site cabins – {n} units", "Scaffolding hire", "Project software – {n} seats", "Power tools – {n} kits", "Safety training"],
    "Hospitality": ["Booking system", "Kitchen equipment", "Linen service – {y} years", "Guest Wi-Fi upgrade", "Staff uniforms – {n} sets"],
    "Education": ["Laptops – {n} units", "Learning platform – {n} seats", "Classroom displays – {n} units", "Teacher training", "Campus Wi-Fi"],
}

TITLES = ["CEO", "Operations Director", "Head of Procurement", "Finance Director", "IT Manager", "Purchasing Manager",
          "Office Manager", "Sales Director", "Head of Facilities", "COO", "Project Manager", "Buyer"]

NOTES = [
    "Long-standing account; prefers quarterly reviews.",
    "Introduced through a trade show contact.",
    "Budget cycle starts in January.",
    "Expanding to a second site next year.",
    "Price-sensitive; values fast delivery.",
    "Decisions go through a buying committee.",
    "Interested in a multi-year agreement.",
    "",
]

ACTIVITY_TEXT = {
    "call": ["Discovery call about current setup", "Called to agree next steps", "Pricing call with the buyer",
             "Check-in call; no blockers", "Call to walk through the proposal", "Left a voicemail, will try again"],
    "email": ["Sent the proposal and price sheet", "Emailed case studies", "Sent a follow-up after the demo",
              "Shared the contract draft", "Replied to questions on delivery times", "Sent meeting notes"],
    "note": ["Budget confirmed for this quarter", "Competitor is also bidding", "Needs sign-off from finance",
             "Asked for references", "Happy with the trial so far", "Decision expected after their board meeting"],
}
FOLLOW_UP_TEXT = ["Send revised quote", "Book a demo with the team", "Chase signed contract", "Call to confirm budget",
                  "Share onboarding plan", "Check delivery date", "Follow up on the proposal", "Arrange site visit"]


def _iso(d: dt.date | dt.datetime) -> str:
    return d.isoformat()


def _slug(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "", name.lower())


def seed(conn: Connection, today: dt.date | None = None) -> dict[str, int]:
    """Fill empty tables with the sample data. Returns the counts loaded."""
    today = today or config.today()
    rng = random.Random(SEED)
    fake = Faker("en_US")
    fake.seed_instance(SEED)

    def at(day: dt.date, hour_from: int = 8, hour_to: int = 18) -> dt.datetime:
        return dt.datetime.combine(day, dt.time(rng.randint(hour_from, hour_to - 1), rng.choice([0, 10, 15, 20, 30, 40, 45, 50])))

    def days_ago(n: int) -> dt.date:
        return today - dt.timedelta(days=n)

    stamp = _iso(dt.datetime.combine(days_ago(400), dt.time(9, 0)))

    # Organizations: about 50 across nine industries.
    orgs = []
    used = set()
    industry_names = list(INDUSTRIES)
    for i in range(50):
        industry = industry_names[i % len(industry_names)]
        while True:
            name = f"{fake.last_name()} {rng.choice(INDUSTRIES[industry])}"
            if name not in used:
                used.add(name)
                break
        orgs.append({"id": i + 1, "name": name, "website": f"https://www.{_slug(name)}.com", "industry": industry,
                     "notes": rng.choice(NOTES), "created_at": stamp, "updated_at": stamp})
    conn.execute(insert(db.organizations), orgs)

    # Contacts: 150, a few with no organization; status is assigned below.
    contacts = []
    for i in range(150):
        org = orgs[i % 50] if i < 142 else None
        first, last = fake.first_name(), fake.last_name()
        domain = org["website"].removeprefix("https://www.") if org else "example.com"
        contacts.append({"id": i + 1, "name": f"{first} {last}", "email": f"{first.lower()}.{last.lower()}@{domain}",
                         "phone": fake.numerify("+1 (###) ###-####"), "job_title": rng.choice(TITLES),
                         "organization_id": org["id"] if org else None, "status": "lead",
                         "created_at": stamp, "updated_at": stamp})
    by_org = defaultdict(list)
    for c in contacts:
        if c["organization_id"]:
            by_org[c["organization_id"]].append(c)

    # Statuses: roughly 50% lead, 25% qualified, 25% customer. Customers are the
    # main contacts of won deals, so they are chosen first, one per organization.
    order = list(range(150))
    rng.shuffle(order)
    for idx in order[:38]:
        contacts[idx]["status"] = "customer"
    for idx in order[38:75]:
        contacts[idx]["status"] = "qualified"
    customers_by_org = defaultdict(list)
    for c in contacts:
        if c["status"] == "customer" and c["organization_id"]:
            customers_by_org[c["organization_id"]].append(c)

    # Deals: 35 open, 40 won, 25 lost.
    plan: list[tuple[str, dt.date]] = []
    open_stages = ["new"] * 10 + ["qualified"] * 9 + ["proposal"] * 9 + ["negotiation"] * 7
    late = set(rng.sample(range(35), 6))
    for i, stage in enumerate(open_stages):
        close = days_ago(rng.randint(2, 30)) if i in late else today + dt.timedelta(days=rng.randint(3, 95))
        plan.append((stage, close))
    # Won: an upward trend, every one of the last 12 months has at least one win.
    weights = [12 - m for m in range(12)]  # m months ago; recent months weigh more
    won_months = list(range(12)) + rng.choices(range(12), weights=weights, k=28)
    for m in won_months:
        plan.append(("won", _day_in_month_ago(today, m, rng)))
    for _ in range(25):
        plan.append(("lost", _day_in_month_ago(today, rng.randrange(12), rng)))

    deals, stage_history = [], []
    hand_set = set(rng.sample(range(35), 4))
    for i, (stage, close) in enumerate(plan):
        if stage == "won":
            org_id = rng.choice([o for o in customers_by_org]) if customers_by_org else rng.randint(1, 50)
            contact = rng.choice(customers_by_org[org_id])
        else:
            org_id = rng.randint(1, 50)
            contact = rng.choice(by_org[org_id]) if by_org[org_id] else None
        industry = orgs[org_id - 1]["industry"]
        name = rng.choice(PRODUCTS[industry]).format(n=rng.choice([10, 20, 25, 40, 50, 100]), y=rng.choice([2, 3]))
        value = _value(rng, stage, close, today)
        probability = STAGE_PROBABILITY[stage]
        if i in hand_set:
            probability = max(5, min(95, probability + rng.choice([-10, -5, 5, 10, 15])))
        deals.append({"id": i + 1, "name": name, "organization_id": org_id, "contact_id": contact["id"] if contact else None,
                      "stage": stage, "value_cents": value * 100, "probability": probability, "close_date": _iso(close),
                      "position": 0, "created_at": stamp, "updated_at": stamp})
        stage_history.append(_history(rng, stage, close, today))

    # Dense positions within each stage: open stages by close date, closed by most recent first.
    by_stage = defaultdict(list)
    for d in deals:
        by_stage[d["stage"]].append(d)
    for stage, items in by_stage.items():
        items.sort(key=lambda d: d["close_date"], reverse=stage in ("won", "lost"))
        for pos, d in enumerate(items):
            d["position"] = pos
    for d, hist in zip(deals, stage_history):
        first = hist[0][1] if hist else dt.datetime.combine(_parse(d["close_date"]) - dt.timedelta(days=30), dt.time(9))
        d["created_at"] = d["updated_at"] = _iso(first)
    conn.execute(insert(db.contacts), contacts)
    conn.execute(insert(db.deals), deals)

    activities: list[dict] = []

    deal_start = {d["id"]: d["created_at"] for d in deals}

    def add(type_: str, text: str, when: dt.datetime, contact_id=None, deal_id=None, follow_up=None, done=False):
        if deal_id and type_ in ("note", "call", "email") and when.isoformat() < deal_start[deal_id]:
            # Nothing is logged on a deal before it existed: move it to just after the deal began.
            shift = dt.datetime.fromisoformat(deal_start[deal_id]) + dt.timedelta(hours=2) - when
            when += shift
            follow_up = follow_up + shift if follow_up and follow_up < when.date() else follow_up
            if when.date() >= today:
                return
        activities.append({"type": type_, "description": text, "occurred_at": _iso(when), "contact_id": contact_id,
                           "deal_id": deal_id, "follow_up_date": _iso(follow_up) if follow_up else None, "done": done,
                           "created_at": _iso(when), "updated_at": _iso(when)})

    # Stage-change entries that match each deal's history, and the promotion of won deals' contacts.
    promoted: dict[int, dt.datetime] = {}
    for d, hist in zip(deals, stage_history):
        prev = "new"
        for stage, when in hist[1:]:
            add("stage_change", f"Moved from {STAGE_LABEL[prev]} to {STAGE_LABEL[stage]}", when, d["contact_id"], d["id"])
            prev = stage
        if d["stage"] == "won" and d["contact_id"]:
            when = hist[-1][1]
            if d["contact_id"] not in promoted or when < promoted[d["contact_id"]]:
                promoted[d["contact_id"]] = when
    for contact_id, when in promoted.items():
        add("status_change", f"Status changed from {STATUS_LABEL['qualified']} to {STATUS_LABEL['customer']}",
            when + dt.timedelta(seconds=1), contact_id, None)

    # About 400 notes, calls and emails over the past year.
    open_deals = [d for d in deals if d["stage"] in ("new", "qualified", "proposal", "negotiation")]

    def link(prefer_open: bool = False) -> tuple[int | None, int | None]:
        if rng.random() < 0.6:
            d = rng.choice(open_deals if prefer_open else deals)
            return d["contact_id"], d["id"]
        return rng.choice(contacts)["id"], None

    # Follow-ups first: 10 overdue, 10 due within 7 days, 8 further out, 60 done.
    for i in range(10):
        due = days_ago(rng.randint(1, 20))
        c, d = link(True)
        add(rng.choice(["call", "email", "note"]), FOLLOW_UP_TEXT[i % 8], at(due - dt.timedelta(days=rng.randint(3, 14))), c, d, due)
    for i in range(10):
        due = today + dt.timedelta(days=i % 8)
        c, d = link(True)
        add(rng.choice(["call", "email", "note"]), FOLLOW_UP_TEXT[(i + 3) % 8], at(days_ago(rng.randint(1, 10))), c, d, due)
    for i in range(8):
        due = today + dt.timedelta(days=rng.randint(9, 40))
        c, d = link(True)
        add(rng.choice(["call", "email", "note"]), FOLLOW_UP_TEXT[(i + 5) % 8], at(days_ago(rng.randint(1, 10))), c, d, due)
    for i in range(60):
        when = days_ago(rng.randint(5, 360))
        c, d = link()
        add(rng.choice(["call", "email", "note"]), FOLLOW_UP_TEXT[i % 8], at(when), c, d,
            when + dt.timedelta(days=rng.randint(1, 4)), done=True)
    for _ in range(312):
        type_ = rng.choice(["call", "call", "email", "email", "note"])
        c, d = link()
        add(type_, rng.choice(ACTIVITY_TEXT[type_]), at(days_ago(int(rng.triangular(1, 365, 20)))), c, d)
    activities.sort(key=lambda a: a["occurred_at"])
    conn.execute(insert(db.activities), activities)

    user = sum(1 for a in activities if a["type"] in ("note", "call", "email"))
    return {"organizations": len(orgs), "contacts": len(contacts), "deals": len(deals), "activities": user,
            "system_entries": len(activities) - user}


def _parse(s: str) -> dt.date:
    return dt.date.fromisoformat(s)


def _day_in_month_ago(today: dt.date, months: int, rng: random.Random) -> dt.date:
    """A day in the calendar month `months` before today's, never today or later."""
    y, m = today.year, today.month - months
    while m <= 0:
        m += 12
        y -= 1
    first = dt.date(y, m, 1)
    nxt = dt.date(y + (m == 12), m % 12 + 1, 1)
    last = min(nxt - dt.timedelta(days=1), today - dt.timedelta(days=1))
    if last < first:  # today is the 1st: nothing earlier this month, so use yesterday
        return today - dt.timedelta(days=1)
    return first + dt.timedelta(days=rng.randint(0, (last - first).days))


def _value(rng: random.Random, stage: str, close: dt.date, today: dt.date) -> int:
    """Dollars from $2,000 to $250,000, skewed low; won deals grow over the year."""
    base = int(2000 * (125 ** rng.random() ** 1.6))
    if stage == "won":
        months_ago = max(0, (today.year - close.year) * 12 + today.month - close.month)
        base = int(base * (1.6 - months_ago * 0.06))
    return max(2000, min(250_000, round(base / 500) * 500))


def _history(rng: random.Random, stage: str, close: dt.date, today: dt.date) -> list[tuple[str, dt.datetime]]:
    """The path a deal took to its stage, with a time for each step, oldest first. Starts at New."""
    if stage in ("won", "lost"):
        reached = rng.choice(["qualified", "proposal", "negotiation"]) if stage == "lost" else "negotiation"
        if stage == "won" and rng.random() < 0.25:
            reached = "proposal"
        path = STAGE_IDS[: STAGE_IDS.index(reached) + 1] + [stage]
        end = close
    else:
        path = STAGE_IDS[: STAGE_IDS.index(stage) + 1]
        end = today - dt.timedelta(days=1)
    span = 20 + 12 * len(path)
    start = end - dt.timedelta(days=span)
    steps = sorted(rng.sample(range(1, span), len(path) - 1)) if len(path) > 1 else []
    times = [start] + [start + dt.timedelta(days=s) for s in steps]
    if stage in ("won", "lost"):
        times[-1] = close
    return [(s, dt.datetime.combine(t, dt.time(9 + i % 8, 30))) for i, (s, t) in enumerate(zip(path, times))]


def main() -> None:
    path = config.db_path()
    engine = db.make_engine(path)
    db.reset_tables(engine)
    with engine.begin() as conn:
        counts = seed(conn)
    engine.dispose()
    print(
        f"Loaded {counts['organizations']} organizations, {counts['contacts']} contacts, "
        f"{counts['deals']} deals, {counts['activities']} activities "
        f"(plus {counts['system_entries']} stage and status entries) into {path}."
    )


if __name__ == "__main__":
    main()
