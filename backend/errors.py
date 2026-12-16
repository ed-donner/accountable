"""Errors the API turns into responses with a message the frontend can show."""


class RuleError(Exception):
    """A request that breaks a rule, answered with 400."""


class ConflictError(Exception):
    """A request refused because of linked records, answered with 409."""


class NotFoundError(Exception):
    """A record that doesn't exist, answered with 404."""


class UnauthorizedError(Exception):
    """A request with no valid token, answered with 401."""


class UnavailableError(Exception):
    """A service the request depends on can't be reached, answered with 503."""
