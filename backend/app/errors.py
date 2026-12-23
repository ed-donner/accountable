"""Format des erreurs (spec 2.5) : { "errors": { champ: message } }, en français."""

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

from .deal_rules import DealRuleError
from .validation import CUSTOM_ERROR, FIELD_MESSAGES


class FieldError(Exception):
    """Une règle métier refusée, à afficher près du champ concerné."""

    def __init__(self, field: str, message: str):
        super().__init__(message)
        self.field = field
        self.message = message


class NotFound(Exception):
    def __init__(self, message: str = "Cet enregistrement n'existe pas ou a été supprimé."):
        super().__init__(message)


def _response(status: int, errors: dict[str, str]) -> JSONResponse:
    return JSONResponse({"errors": errors}, status_code=status)


def install_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(FieldError)
    @app.exception_handler(DealRuleError)
    def field_error(_request: Request, error: FieldError | DealRuleError):
        return _response(422, {error.field: error.message})

    @app.exception_handler(NotFound)
    def not_found(_request: Request, error: NotFound):
        return _response(404, {"request": str(error)})

    @app.exception_handler(RequestValidationError)
    def invalid_request(_request: Request, error: RequestValidationError):
        details = error.errors()
        if any(detail["loc"][0] == "path" for detail in details):
            return not_found(_request, NotFound())
        errors: dict[str, str] = {}
        for detail in details:
            field = str(detail["loc"][1]) if len(detail["loc"]) > 1 else "request"
            if detail["type"] == CUSTOM_ERROR:
                message = detail["msg"]
            elif detail["type"] == "extra_forbidden":
                message = "Ce champ ne peut pas être modifié."
            else:
                message = FIELD_MESSAGES.get(field, "La saisie n'est pas valide.")
            errors.setdefault(field, message)
        return _response(422, errors)

    @app.exception_handler(HTTPException)
    def http_error(_request: Request, error: HTTPException):
        message = "Cette adresse n'existe pas." if error.status_code == 404 else "La demande a été refusée."
        return _response(error.status_code, {"request": message})

    @app.exception_handler(Exception)
    def unexpected(_request: Request, _error: Exception):
        return _response(500, {"request": "Une erreur est survenue. Rien n'a été enregistré."})
