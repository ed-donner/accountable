"""FastAPI app for Accountable."""

from contextlib import asynccontextmanager
from datetime import date

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy import Engine

from backend import db, seed
from backend.errors import ConflictError, NotFoundError, RuleError
from backend.routes import activities, contacts, dashboard, deals, organizations

ERROR_STATUS = {RuleError: 400, ConflictError: 409, NotFoundError: 404}


def startup(engine: Engine, today: date) -> None:
    """Create the tables, and load the sample data if the database is new."""
    db.create_all(engine)
    if seed.is_empty(engine):
        seed.reset(engine, today)


def create_app(engine: Engine | None = None, load_sample_data: bool = True) -> FastAPI:
    """The app, on `engine` or the default database."""

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        app.state.engine = engine or db.make_engine()
        if load_sample_data:
            startup(app.state.engine, date.today())
        else:
            db.create_all(app.state.engine)
        yield

    handlers = {error: _handler(status) for error, status in ERROR_STATUS.items()}
    app = FastAPI(
        title="Accountable",
        lifespan=lifespan,
        exception_handlers={**handlers, RequestValidationError: _validation_handler},
    )

    for module in (organizations, contacts, deals, activities, dashboard):
        app.include_router(module.router)

    @app.get("/api/health")
    def health() -> dict:
        """Report that the API is up."""
        return {"status": "ok"}

    return app


def _handler(status: int):
    async def handle(_request: Request, exc: Exception) -> JSONResponse:
        return JSONResponse({"detail": str(exc)}, status_code=status)

    return handle


def _field_message(error: dict) -> str:
    field = str(error["loc"][-1]).replace("_", " ").capitalize()
    if error["type"] in ("missing", "string_too_short"):
        return f"{field} is required."
    return f"{field}: {error['msg']}."


async def _validation_handler(_request: Request, exc: RequestValidationError) -> JSONResponse:
    """Validation errors as one readable message, with 400."""
    return JSONResponse({"detail": " ".join(_field_message(e) for e in exc.errors())}, status_code=400)


app = create_app()
