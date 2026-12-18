"""FastAPI app for Accountable."""

from contextlib import asynccontextmanager
from datetime import date
from pathlib import Path

from fastapi import Depends, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, JSONResponse
from sqlalchemy import Engine

from backend import auth, db, seed
from backend.errors import AppError, ConflictError, NotFoundError, RuleError, UnauthorizedError, UnavailableError
from backend.migrate import migrate
from backend.routes import activities, contacts, dashboard, deals, organizations, search
from backend.settings import load_settings

DIST = Path(__file__).parent.parent / "frontend" / "dist"

ERROR_STATUS = {RuleError: 400, ConflictError: 409, NotFoundError: 404, UnauthorizedError: 401, UnavailableError: 503}


def startup(engine: Engine, today: date) -> None:
    """Bring the tables up to date, and load the sample data if a SQLite database is new."""
    migrate(engine)
    if engine.dialect.name == "sqlite" and seed.is_empty(engine):
        seed.reset(engine, today)


def create_app(
    engine: Engine | None = None,
    load_sample_data: bool = True,
    test_key: str | None = None,
    static_dir: Path | None = None,
) -> FastAPI:
    """The app, on `engine` (with tokens signed by `test_key`), or on the databases the settings name.

    With `static_dir`, it also serves the built frontend from there.
    """

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        if engine:
            app.state.engine, app.state.verifier = engine, auth.make_verifier("", test_key)
        else:
            settings = load_settings()
            app.state.engine = db.make_engine(settings.database_url)
            app.state.verifier = auth.make_verifier(settings.supabase_url, settings.test_key)
        if load_sample_data:
            startup(app.state.engine, date.today())
        yield

    handlers = {error: _handler(status) for error, status in ERROR_STATUS.items()}
    app = FastAPI(
        title="Accountable",
        lifespan=lifespan,
        docs_url=None,
        redoc_url=None,
        openapi_url=None,
        exception_handlers={**handlers, RequestValidationError: _validation_handler},
    )

    for module in (organizations, contacts, deals, activities, dashboard, search):
        app.include_router(module.router, dependencies=[Depends(auth.current_user)])

    @app.get("/api/health")
    def health() -> dict:
        """Report that the API is up."""
        return {"status": "ok"}

    if static_dir:
        _serve_frontend(app, static_dir.resolve())
    return app


def _serve_frontend(app: FastAPI, root: Path) -> None:
    """Serve built files, and the app's index page for any other address outside /api."""

    @app.get("/{path:path}", include_in_schema=False)
    def frontend(path: str) -> FileResponse:
        if path == "api" or path.startswith("api/"):
            raise NotFoundError("Not found.", code="no_such_path")
        file = (root / path).resolve()
        return FileResponse(file if file.is_file() and file.is_relative_to(root) else root / "index.html")


def _handler(status: int):
    async def handle(_request: Request, exc: AppError) -> JSONResponse:
        return JSONResponse({"detail": str(exc), "code": exc.code, "values": exc.values}, status_code=status)

    return handle


def _is_required(error: dict) -> bool:
    return error["type"] in ("missing", "string_too_short")


def _field_message(error: dict) -> str:
    field = str(error["loc"][-1]).replace("_", " ").capitalize()
    if _is_required(error):
        return f"{field} is required."
    return f"{field}: {error['msg']}."


async def _validation_handler(_request: Request, exc: RequestValidationError) -> JSONResponse:
    """Validation errors as one readable message, with 400. The code and values describe the first problem."""
    errors = exc.errors()
    values = {"field": str(errors[0]["loc"][-1]), "kind": "required" if _is_required(errors[0]) else "other"}
    detail = " ".join(_field_message(e) for e in errors)
    return JSONResponse({"detail": detail, "code": "invalid", "values": values}, status_code=400)


app = create_app(static_dir=DIST if DIST.is_dir() else None)
