from contextlib import asynccontextmanager

from fastapi import FastAPI

from .clock import local_now
from . import activities, contacts, dashboard, deals, organizations
from .db import make_engine
from .seed import initialize


def create_app(db_path=None, clock=local_now):
    @asynccontextmanager
    async def lifespan(app):
        engine = make_engine(db_path)
        try:
            initialize(engine, clock=clock)
            app.state.engine = engine
            app.state.clock = clock
            yield
        finally:
            engine.dispose()

    app = FastAPI(title="Accountable", lifespan=lifespan)
    for feature in (organizations, contacts, deals, activities, dashboard):
        app.include_router(feature.router)
    app.include_router(deals.pipeline)

    @app.get("/api/health")
    def health():
        return {"status": "ok"}

    return app


app = create_app()
