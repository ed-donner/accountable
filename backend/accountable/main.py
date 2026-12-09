"""The FastAPI app. On startup a missing database is created and filled with sample data."""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI

from . import config, db
from .routers import activities, contacts, dashboard, deals, meta, organizations


def create_app() -> FastAPI:
    @asynccontextmanager
    async def lifespan(app: FastAPI):
        path = config.db_path()
        is_new = not path.exists()
        engine = db.make_engine(path)
        db.create_tables(engine)
        if is_new:
            from .seed import seed

            with engine.begin() as conn:
                seed(conn)
        app.state.engine = engine
        yield
        engine.dispose()

    app = FastAPI(title="Accountable", lifespan=lifespan)
    for module in (meta, organizations, contacts, deals, activities, dashboard):
        app.include_router(module.router, prefix="/api")
    return app


app = create_app()
