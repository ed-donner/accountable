"""Application FastAPI."""

from contextlib import asynccontextmanager

import uvicorn
from fastapi import FastAPI

from . import activities, contacts, dashboard, deals, organizations
from .config import Settings, load_settings
from .db import Database
from .errors import install_error_handlers
from .security import secure
from .seed import create_database


def create_app(settings: Settings) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app: FastAPI):
        create_database(settings.database)
        app.state.database = Database(settings.database)
        yield
        app.state.database.close()

    # Les pages de documentation de FastAPI chargent des fichiers depuis internet : désactivées.
    app = FastAPI(title="Accountable", docs_url=None, redoc_url=None, lifespan=lifespan)
    secure(app, settings.allowed_origins)
    install_error_handlers(app)

    @app.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    for module in (organizations, contacts, deals, activities, dashboard):
        app.include_router(module.router)
    return app


def main() -> None:
    settings = load_settings()
    uvicorn.run(create_app(settings), host="127.0.0.1", port=settings.api_port, log_level="warning")


if __name__ == "__main__":
    main()
