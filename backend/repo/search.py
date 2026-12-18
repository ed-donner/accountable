"""Search by name across organizations, contacts and deals."""

from sqlalchemy import Connection, select

from backend import db

LIMIT = 5

o, c, d = db.organizations, db.contacts, db.deals


def _matches(conn: Connection, query, q: str) -> list[dict]:
    """The first few rows whose name contains `q`, by name. Matches in Python so SQLite and Postgres agree.

    This reads every name, which suits a team's CRM and not millions of rows.
    """
    rows = [dict(r) for r in conn.execute(query).mappings()]
    hits = [r for r in rows if q in r["name"].casefold()]
    return sorted(hits, key=lambda r: (r["name"].casefold(), r["id"]))[:LIMIT]


def search(conn: Connection, text: str) -> dict[str, list[dict]]:
    """Up to five organizations, contacts and deals whose name contains `text`, ignoring case."""
    q = text.strip().casefold()
    if not q:
        return {"organizations": [], "contacts": [], "deals": []}
    orgs = select(o.c.id, o.c.name, o.c.industry.label("secondary"))
    people = select(c.c.id, c.c.name, o.c.name.label("organization_name")).outerjoin(o, c.c.organization_id == o.c.id)
    deals = select(d.c.id, d.c.name, d.c.stage, o.c.name.label("secondary")).join(o, d.c.organization_id == o.c.id)
    contacts = [
        {"id": r["id"], "name": r["name"], "secondary": r["organization_name"] or ""} for r in _matches(conn, people, q)
    ]
    return {"organizations": _matches(conn, orgs, q), "contacts": contacts, "deals": _matches(conn, deals, q)}
