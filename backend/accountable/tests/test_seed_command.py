"""R4: `npm run seed` puts back exactly the sample data, whatever was changed in between."""

from sqlalchemy import select

from accountable import db, seed
from accountable.db import activities, contacts, deals, organizations


def dump(path) -> dict:
    engine = db.make_engine(path)
    with engine.connect() as conn:
        out = {
            t.name: [tuple(r) for r in conn.execute(select(t).order_by(t.c.id))]
            for t in (organizations, contacts, deals, activities)
        }
    engine.dispose()
    return out


def test_seed_command_restores_the_sample_data(db_file, capsys):
    seed.main()
    first = dump(db_file)
    assert "Loaded 50 organizations, 150 contacts, 100 deals, 400 activities" in capsys.readouterr().out

    engine = db.make_engine(db_file)
    with engine.begin() as conn:
        conn.execute(organizations.update().values(name="Changed"))
        conn.execute(deals.delete().where(deals.c.stage == "won"))
        conn.execute(activities.delete())
        conn.execute(
            contacts.insert().values(
                name="Extra person", status="lead", created_at="2026-06-15T12:00:00", updated_at="2026-06-15T12:00:00"
            )
        )
    engine.dispose()
    assert dump(db_file) != first

    seed.main()
    assert dump(db_file) == first
