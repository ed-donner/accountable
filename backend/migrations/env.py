"""Alembic environment: runs on the connection that `migrate` passes in."""

from alembic import context

from backend.db import metadata

connection = context.config.attributes["connection"]
context.configure(connection=connection, target_metadata=metadata)
with context.begin_transaction():
    context.run_migrations()
