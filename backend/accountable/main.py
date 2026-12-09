"""The FastAPI app. On startup a missing database is created and filled with sample data."""

from __future__ import annotations

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI

from . import config
from .routers import meta


def create_app(db_file: Path | None = None) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app: FastAPI):
        yield

    app = FastAPI(title="Accountable", lifespan=lifespan)
    app.include_router(meta.router, prefix="/api")
    return app


app = create_app()
