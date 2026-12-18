"""Close the tables to Supabase's Data API.

With row-level security on and no policies, the publishable key can read and write nothing.
The backend connects as the tables' owner, which row-level security doesn't apply to.
"""

from alembic import op

revision = "0002"
down_revision = "0001"

TABLES = ["organizations", "contacts", "deals", "activities", "stage_changes", "alembic_version"]


def upgrade() -> None:
    if op.get_context().dialect.name == "postgresql":
        for table in TABLES:
            op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")
