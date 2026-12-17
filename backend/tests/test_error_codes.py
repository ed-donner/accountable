import ast
from pathlib import Path

import jwt

from backend import auth, errors
from backend.tests.tokens import bearer, make_token

BACKEND = Path(errors.__file__).parent
ERROR_CLASSES = {"RuleError", "ConflictError", "NotFoundError", "UnauthorizedError", "UnavailableError"}
CODE_FROM_CLASS = {"UnauthorizedError", "UnavailableError"}


def error_of(response, status):
    assert response.status_code == status, response.text
    return response.json()


def test_a_missing_record_is_not_found_with_its_kind(client):
    body = error_of(client.get("/api/deals/999"), 404)
    assert body == {"detail": "That deal doesn't exist.", "code": "not_found", "values": {"record": "deal"}}


def test_a_link_to_a_missing_record_names_it(client):
    body = error_of(client.post("/api/deals", json={"name": "A", "organization_id": 999, "value": 1}), 400)
    assert (body["code"], body["values"]) == ("link_missing", {"record": "organization"})
    assert body["detail"] == "That organization doesn't exist."
    body = error_of(client.post("/api/activities", json={"type": "note", "description": "x", "contact_id": 999}), 400)
    assert (body["code"], body["values"]) == ("link_missing", {"record": "contact"})


def test_deleting_an_organization_with_deals_gives_its_name_and_count(client, make_org, make_deal):
    org = make_org("Acme")
    make_deal("A", organization_id=org["id"])
    make_deal("B", organization_id=org["id"])
    body = error_of(client.delete(f"/api/organizations/{org['id']}"), 409)
    assert body["code"] == "organization_has_deals"
    assert body["values"] == {"name": "Acme", "count": 2}
    assert body["detail"] == "Acme has 2 deals. Move or delete them before deleting Acme."


def test_an_activity_with_two_parents_is_refused(client, make_contact, make_deal):
    both = {"type": "note", "description": "x", "contact_id": make_contact()["id"], "deal_id": make_deal()["id"]}
    body = error_of(client.post("/api/activities", json=both), 400)
    assert (body["code"], body["values"]) == ("activity_one_parent", {})
    assert body["detail"] == "An activity belongs to one contact or one deal."


def test_a_missing_field_is_invalid_and_required(client):
    body = error_of(client.post("/api/organizations", json={}), 400)
    assert (body["code"], body["values"]) == ("invalid", {"field": "name", "kind": "required"})
    assert body["detail"] == "Name is required."


def test_any_other_validation_problem_is_invalid_other(client):
    body = error_of(client.post("/api/deals", json={"name": "A", "organization_id": 1, "value": "lots"}), 400)
    assert body["code"] == "invalid"
    assert body["values"] == {"field": "value", "kind": "other"}


def test_no_token_is_unauthorized(anonymous_client):
    body = error_of(anonymous_client.get("/api/organizations"), 401)
    assert (body["code"], body["values"]) == ("unauthorized", {})


def test_unreachable_signing_keys_are_unavailable(app, anonymous_client):
    class Unreachable:
        def get_signing_key_from_jwt(self, token):
            raise jwt.PyJWKClientConnectionError("timed out")

    app.state.verifier = auth.supabase_verifier("https://abc.supabase.co", Unreachable())
    body = error_of(anonymous_client.get("/api/organizations", headers=bearer(make_token())), 503)
    assert body["code"] == "unavailable"


def raise_sites():
    """Every `raise SomeError(...)` of an app error in backend/, with whether it names its code."""
    for path in BACKEND.rglob("*.py"):
        if "tests" in path.parts:
            continue
        for node in ast.walk(ast.parse(path.read_text())):
            if isinstance(node, ast.Raise) and isinstance(node.exc, ast.Call):
                name = getattr(node.exc.func, "id", None)
                if name in ERROR_CLASSES:
                    yield f"{path.name}:{node.lineno} {name}", any(k.arg == "code" for k in node.exc.keywords), name


def test_every_error_raised_in_the_app_has_a_code():
    sites = list(raise_sites())
    assert sites
    missing = [where for where, has_code, name in sites if not has_code and name not in CODE_FROM_CLASS]
    assert missing == []
