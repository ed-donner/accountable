"""Sign-in: check the bearer token's signature and expiry, and take the user from it."""

from collections.abc import Callable
from dataclasses import dataclass
from typing import Any, Protocol

import jwt
from fastapi import Request

from backend.errors import UnauthorizedError, UnavailableError

Verifier = Callable[[str], dict]

CLOCK_SKEW_SECONDS = 30


class SigningKeys(Protocol):
    def get_signing_key_from_jwt(self, token: str) -> Any: ...


@dataclass(frozen=True)
class CurrentUser:
    id: str
    name: str
    email: str


def key_verifier(key: str) -> Verifier:
    """Checks tokens signed with the tests' own key. Refused outside SQLite by `settings`."""
    return lambda token: jwt.decode(
        token, key, algorithms=["HS256"], audience="authenticated", options={"require": ["exp", "sub"]}
    )


def supabase_verifier(supabase_url: str, keys: SigningKeys | None = None) -> Verifier:
    """Checks tokens against the public keys that Supabase publishes."""
    issuer = f"{supabase_url.rstrip('/')}/auth/v1"
    keys = keys or jwt.PyJWKClient(f"{issuer}/.well-known/jwks.json")

    def verify(token: str) -> dict:
        key = keys.get_signing_key_from_jwt(token).key
        return jwt.decode(
            token,
            key,
            algorithms=["ES256", "RS256"],
            audience="authenticated",
            issuer=issuer,
            leeway=CLOCK_SKEW_SECONDS,
            options={"require": ["exp", "sub"]},
        )

    return verify


def make_verifier(supabase_url: str, test_key: str | None) -> Verifier:
    return key_verifier(test_key) if test_key else supabase_verifier(supabase_url)


def user_from_claims(claims: dict) -> CurrentUser:
    """The name is `display_name` from the token's metadata, else the email."""
    email = claims.get("email", "")
    name = claims.get("user_metadata", {}).get("display_name") or email
    return CurrentUser(claims["sub"], name, email)


def current_user(request: Request) -> CurrentUser:
    """The signed-in user, or a 401. A 503 if the signing keys can't be fetched."""
    scheme, _, token = request.headers.get("Authorization", "").partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise UnauthorizedError("Sign in to continue.")
    try:
        return user_from_claims(request.app.state.verifier(token))
    except jwt.PyJWKClientConnectionError as error:
        raise UnavailableError("Can't check your sign-in just now. Try again.") from error
    except jwt.PyJWTError as error:
        raise UnauthorizedError("Sign in to continue.") from error
