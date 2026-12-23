"""Sécurité locale (spec 2.5) : un autre site ouvert dans le navigateur ne peut rien modifier."""

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from starlette.middleware.trustedhost import TrustedHostMiddleware

READ_METHODS = {"GET", "HEAD", "OPTIONS"}
METHODS_WITH_BODY = {"POST", "PUT", "PATCH"}


def _refuse(status: int, message: str) -> JSONResponse:
    return JSONResponse({"errors": {"request": message}}, status_code=status)


def secure(app: FastAPI, allowed_origins: frozenset[str]) -> None:
    @app.middleware("http")
    async def protect_writes(request: Request, call_next):
        if request.method not in READ_METHODS:
            origin = request.headers.get("origin")
            if origin is not None and origin not in allowed_origins:
                return _refuse(403, "Ce site n'est pas autorisé à modifier vos données.")
        if request.method in METHODS_WITH_BODY:
            content_type = request.headers.get("content-type", "").split(";")[0].strip().lower()
            if content_type != "application/json":
                return _refuse(415, "Les données doivent être envoyées en JSON.")
        return await call_next(request)

    # Ajouté en dernier, donc appliqué en premier.
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost"])
