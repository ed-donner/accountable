"""Signed tokens for tests, made with the test signing key."""

import time

import jwt

TEST_KEY = "test-signing-key-with-at-least-32-bytes!"
ADA = {"sub": "ada-id", "email": "ada@example.com", "name": "Ada Tester"}


def make_token(
    sub: str | None = "ada-id",
    email: str = "ada@example.com",
    name: str | None = "Ada Tester",
    key: str = TEST_KEY,
    expires_in: int = 3600,
) -> str:
    """A token like Supabase's: `sub`, `email` and `display_name` in the user metadata."""
    claims = {
        "aud": "authenticated",
        "exp": int(time.time()) + expires_in,
        "email": email,
        "user_metadata": {"display_name": name} if name else {},
    }
    if sub:
        claims["sub"] = sub
    return jwt.encode(claims, key, algorithm="HS256")


def bearer(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}
