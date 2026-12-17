import re
import time

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi.testclient import TestClient

from backend import auth
from backend.main import create_app
from backend.settings import SettingsError
from backend.tests.tokens import TEST_KEY, bearer, make_token


def api_routes(app):
    """Every (method, path) in the app's OpenAPI schema except health, with ids filled in."""
    return [
        (method.upper(), re.sub(r"\{[^}]+\}", "1", path))
        for path, operations in app.openapi()["paths"].items()
        if path != "/api/health"
        for method in operations
    ]


def test_every_route_but_health_needs_a_token(app, anonymous_client):
    routes = api_routes(app)
    assert len(routes) > 20
    for method, path in routes:
        response = anonymous_client.request(method, path, json={})
        assert response.status_code == 401, (method, path, response.text)
    assert anonymous_client.get("/api/health").status_code == 200


@pytest.mark.parametrize(
    "token",
    [
        "not-a-token",
        make_token(key="another-signing-key-with-32-bytes-or-more"),
        make_token(expires_in=-60),
        make_token(sub=None),
    ],
    ids=["malformed", "wrong key", "expired", "no sub"],
)
def test_a_bad_token_is_refused(anonymous_client, token):
    response = anonymous_client.get("/api/organizations", headers=bearer(token))
    assert response.status_code == 401
    assert response.json() == {"detail": "Sign in to continue."}


def test_a_header_that_is_not_a_bearer_token_is_refused(anonymous_client):
    response = anonymous_client.get("/api/organizations", headers={"Authorization": "Basic abc"})
    assert response.status_code == 401


def test_the_user_is_made_from_the_claims_and_the_name_falls_back_to_the_email():
    verify = auth.key_verifier(TEST_KEY)
    named = auth.user_from_claims(verify(make_token(sub="dana-id", email="dana@example.com", name="Dana Lee")))
    assert named == auth.CurrentUser("dana-id", "Dana Lee", "dana@example.com")
    assert auth.user_from_claims(verify(make_token(name=None))).name == "ada@example.com"


class FakeKeys:
    def __init__(self, key):
        self.key = key

    def get_signing_key_from_jwt(self, token):
        return self


def test_supabase_tokens_are_checked_against_the_public_key():
    private = ec.generate_private_key(ec.SECP256R1())
    url = "https://abc.supabase.co"
    claims = {"sub": "x", "aud": "authenticated", "iss": f"{url}/auth/v1", "exp": int(time.time()) + 60}
    verify = auth.supabase_verifier(url, FakeKeys(private.public_key()))
    assert verify(jwt.encode(claims, private, algorithm="ES256"))["sub"] == "x"
    with pytest.raises(jwt.PyJWTError):
        verify(jwt.encode({**claims, "iss": "https://evil.example"}, private, algorithm="ES256"))
    with pytest.raises(jwt.PyJWTError):
        verify(jwt.encode(claims, ec.generate_private_key(ec.SECP256R1()), algorithm="ES256"))


def test_a_token_issued_by_a_clock_slightly_ahead_is_accepted():
    private = ec.generate_private_key(ec.SECP256R1())
    url = "https://abc.supabase.co"
    now = int(time.time())
    claims = {"sub": "x", "aud": "authenticated", "iss": f"{url}/auth/v1", "iat": now + 5, "exp": now + 60}
    verify = auth.supabase_verifier(url, FakeKeys(private.public_key()))
    assert verify(jwt.encode(claims, private, algorithm="ES256"))["sub"] == "x"


class UnreachableKeys:
    def get_signing_key_from_jwt(self, token):
        raise jwt.PyJWKClientConnectionError("timed out")


def test_unreachable_signing_keys_are_not_reported_as_a_bad_token(app, anonymous_client):
    app.state.verifier = auth.supabase_verifier("https://abc.supabase.co", UnreachableKeys())
    response = anonymous_client.get("/api/organizations", headers=bearer(make_token()))
    assert response.status_code == 503
    assert response.json() == {"detail": "Can't check your sign-in just now. Try again."}


def test_make_verifier_uses_the_test_key_when_given():
    verify = auth.make_verifier("https://abc.supabase.co", TEST_KEY)
    assert verify(make_token())["sub"] == "ada-id"
    assert callable(auth.make_verifier("https://abc.supabase.co", None))


def test_create_app_without_an_engine_needs_settings(monkeypatch):
    for name in ("DATABASE_URL", "SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY"):
        monkeypatch.delenv(name, raising=False)
    with pytest.raises(SettingsError), TestClient(create_app()):
        pass
