from io import StringIO

from alembic.migration import MigrationContext
from alembic.operations import Operations
from alembic.script import ScriptDirectory
from sqlalchemy import inspect, select

from backend import db
from backend.migrate import SCRIPTS, migrate


def shape(engine) -> dict:
    """Every table's columns, with type, nullability and foreign keys."""
    inspector = inspect(engine)
    return {
        table: {
            "columns": {c["name"]: (str(c["type"]), c["nullable"]) for c in inspector.get_columns(table)},
            "keys": {(tuple(f["constrained_columns"]), f["referred_table"]) for f in inspector.get_foreign_keys(table)},
            "primary": inspector.get_pk_constraint(table)["constrained_columns"],
        }
        for table in inspector.get_table_names()
        if table != "alembic_version"
    }


def test_migrations_create_the_tables_in_the_definitions_and_run_twice_safely(tmp_path):
    migrated = db.make_engine(tmp_path / "migrated.db")
    migrate(migrated)
    migrate(migrated)

    created = db.make_engine(tmp_path / "created.db")
    db.create_all(created)

    assert shape(migrated) == shape(created)
    assert set(shape(migrated)) == set(db.metadata.tables)
    with migrated.connect() as conn:
        assert conn.execute(select(db.organizations)).fetchall() == []


def test_on_postgres_every_table_has_row_level_security():
    sql = StringIO()
    context = MigrationContext.configure(dialect_name="postgresql", opts={"as_sql": True, "output_buffer": sql})
    scripts = ScriptDirectory(str(SCRIPTS))
    with Operations.context(context):
        for script in reversed(list(scripts.walk_revisions())):
            script.module.upgrade()

    for table in [*db.metadata.tables, "alembic_version"]:
        assert f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY" in sql.getvalue()
