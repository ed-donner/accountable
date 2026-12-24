from datetime import timedelta

from sqlalchemy import select

from .clock import local_now, timestamp
from .db import (
    activities, contacts, deals, initialize_record_ids, initialized, insert_record,
    make_engine, metadata, organizations, write_transaction,
)
from .deal_rules import CLOSED_STAGES, STAGE_DEFAULTS


def sample_data(connection, now):
    today = now.date()
    companies = [
        ("Northstar Supply", "Wholesale", "Regional distributor expanding its Midwest operation."),
        ("Atlas Health", "Healthcare", "Coordinate sales with the procurement team."),
        ("Cedar Works", "Manufacturing", "Annual account review in the spring."),
        ("Studio Finch", "Professional services", "Start with the design operations team."),
        ("Harbor House", "Hospitality", "Planning a second location."),
        ("Juniper Labs", "Technology", "Evaluating workflow tools for its support team."),
    ]
    people = [
        ("Maya Chen", "Customer", "Operations Director"),
        ("Sam Rivera", "Qualified", "Procurement Manager"),
        ("Amira Shah", "Customer", "Plant Manager"),
        ("Noah Brooks", "Lead", "Studio Lead"),
        ("Olivia Reed", "Qualified", "General Manager"),
        ("Theo Park", "Lead", "Support Lead"),
    ]
    organization_ids = []
    contact_ids = []
    for (name, industry, notes), (person, status, title) in zip(companies, people, strict=True):
        domain = name.lower().replace(" ", "") + ".example"
        organization_id = insert_record(connection, organizations, {
            "name": name, "industry": industry, "notes": notes, "website": f"https://{domain}",
        })
        organization_ids.append(organization_id)
        contact_ids.append(insert_record(connection, contacts, {
            "name": person, "status": status, "job_title": title, "organization_id": organization_id,
            "email": f"{person.split()[0].lower()}@{domain}",
        }))

    opportunities = [
        ("Studio operations pilot", 3, "New", 8500, 26),
        ("Support starter package", 5, "New", 4600, 43),
        ("Guest services rollout", 4, "Qualified", 18000, 17),
        ("Renewal and expansion", 0, "Qualified", 32000, 35),
        ("Inventory rollout", 0, "Proposal", 24500, -3),
        ("Clinic intake upgrade", 1, "Proposal", 18000, 9),
        ("Production reporting", 2, "Negotiation", 36500, -1),
        ("Inventory starter", 0, "Won", 12800, -12),
        ("Design systems rollout", 3, "Won", 19500, -48),
        ("Scheduling setup", 1, "Won", 14500, -82),
        ("Warehouse planning", 2, "Won", 27300, -125),
        ("Guest communications", 4, "Won", 31000, -170),
        ("Support analytics", 5, "Lost", 13500, -39),
        ("Northstar reporting", 0, "Lost", 8600, -100),
    ]
    deal_ids = []
    positions = {}
    for name, company, stage, dollars, day in opportunities:
        date = today + timedelta(days=day)
        closed = stage in CLOSED_STAGES
        position = positions.get(stage, 0)
        positions[stage] = position + 1
        deal_ids.append(insert_record(connection, deals, {
            "name": name, "organization_id": organization_ids[company], "main_contact_id": contact_ids[company],
            "stage": stage, "value_cents": dollars * 100, "probability_bps": STAGE_DEFAULTS[stage], "position": position,
            "expected_close_date": None if closed else date, "actual_close_date": date if closed else None,
        }))

    for index, (kind, message, due, owner) in enumerate([
        ("Email", "Send revised rollout dates", -2, {"deal_id": deal_ids[4]}),
        ("Call", "Confirm procurement requirements", -1, {"contact_id": contact_ids[1]}),
        ("Note", "Share reporting estimate", 0, {"deal_id": deal_ids[6]}),
        ("Call", "Check in on the renewal timeline", 3, {"contact_id": contact_ids[0]}),
        ("Email", "Confirm pilot team and scope", 6, {"contact_id": contact_ids[3]}),
        ("Note", "Reviewed warehouse requirements", None, {"deal_id": deal_ids[4]}),
    ]):
        insert_record(connection, activities, {
            **owner, "type": kind, "description": message, "occurred_at": timestamp(now - timedelta(hours=index * 7)),
            "follow_up_date": today + timedelta(days=due) if due is not None else None,
        })


def initialize(engine, *, reset=False, clock=local_now):
    with write_transaction(engine) as connection:
        metadata.create_all(connection)
        initialize_record_ids(connection)
        first_launch = connection.scalar(select(initialized.c.id)) is None
        if reset:
            for table in (activities, deals, contacts, organizations):
                connection.execute(table.delete())
        if first_launch or reset:
            sample_data(connection, clock())
        if first_launch:
            connection.execute(initialized.insert().values(id=1))


if __name__ == "__main__":
    engine = make_engine()
    initialize(engine, reset=True)
    print(f"Sample data restored in {engine.url.database}")
