"""Errors the API turns into responses with a message the frontend can show.

Each carries an English message, a `code` and the `values` the message mentions, so the frontend
can write the message in the chosen language.
"""


class AppError(Exception):
    """An error with a code. A class gives a default code; a raise can give a more specific one."""

    code = "error"

    def __init__(self, message: str, code: str | None = None, values: dict | None = None):
        super().__init__(message)
        self.code = code or self.code
        self.values = values or {}


class RuleError(AppError):
    """A request that breaks a rule, answered with 400."""

    code = "rule"


class ConflictError(AppError):
    """A request refused because of linked records, answered with 409."""

    code = "conflict"


class NotFoundError(AppError):
    """A record that doesn't exist, answered with 404."""

    code = "not_found"


class UnauthorizedError(AppError):
    """A request with no valid token, answered with 401."""

    code = "unauthorized"


class UnavailableError(AppError):
    """A service the request depends on can't be reached, answered with 503."""

    code = "unavailable"
