import pytest

JSON = {"content-type": "application/json"}


@pytest.mark.parametrize("host", ["evil.example", "192.168.1.10:8000", "localhost.evil.example"])
def test_unknown_host_is_refused(client, host):
    assert client.get("/api/health", headers={"host": host}).status_code == 400


@pytest.mark.parametrize("host", ["localhost:5173", "127.0.0.1:8000"])
def test_local_host_is_accepted(client, host):
    assert client.get("/api/health", headers={"host": host}).status_code == 200


def test_other_sites_get_no_permission(client):
    headers = {"origin": "https://evil.example", "access-control-request-method": "POST"}
    preflight = client.options("/api/organizations", headers=headers)
    read = client.get("/api/organizations", headers=headers)
    for response in (preflight, read):
        assert not [name for name in response.headers if name.startswith("access-control-")]


@pytest.mark.parametrize("origin", ["https://evil.example", "http://localhost:3000", "null"])
def test_writes_from_other_sites_are_refused(client, insert, origin):
    organization = insert.organization()
    headers = {"origin": origin}
    assert client.post("/api/organizations", json={"name": "X"}, headers=headers).status_code == 403
    assert client.delete(f"/api/organizations/{organization}", headers=headers).status_code == 403
    assert len(client.get("/api/organizations").json()) == 1


def test_writes_from_the_interface_are_accepted(client):
    headers = {"origin": "http://localhost:5173"}
    assert client.post("/api/organizations", json={"name": "X"}, headers=headers).status_code == 201


@pytest.mark.parametrize("content_type", ["text/plain", "application/x-www-form-urlencoded", ""])
def test_writes_must_be_json(client, insert, content_type):
    organization = insert.organization()
    headers = {"content-type": content_type}
    body = '{"name": "X"}'
    assert client.post("/api/organizations", content=body, headers=headers).status_code == 415
    assert client.patch(f"/api/organizations/{organization}", content=body, headers=headers).status_code == 415
    assert [o["name"] for o in client.get("/api/organizations").json()] == ["Novalys"]


def test_status_codes(client):
    created = client.post("/api/organizations", json={"name": "Novalys"})
    assert created.status_code == 201
    url = f"/api/organizations/{created.json()['id']}"
    assert client.patch(url, json={"name": ""}).status_code == 422
    assert client.delete(url).status_code == 204
    for response in (client.get(url), client.patch(url, json={"name": "X"}), client.delete(url)):
        assert response.status_code == 404
        assert response.json() == {"errors": {"request": "Cet enregistrement n'existe pas ou a été supprimé."}}


@pytest.mark.parametrize("record_id", ["abc", "0", "-1", "1.5", "99999999999999999999999"])
def test_impossible_id_is_not_found(client, record_id):
    assert client.get(f"/api/organizations/{record_id}").status_code == 404


@pytest.mark.parametrize("body", ["", "{", "[]", "null", '"x"', '{"name": "\\ud800"}'])
def test_malformed_body_is_refused_without_crashing(client, body):
    response = client.post("/api/organizations", content=body, headers=JSON)
    assert response.status_code == 422
    assert response.json()["errors"]


def test_unknown_address(client):
    response = client.get("/api/nothing")
    assert response.status_code == 404
    assert response.json() == {"errors": {"request": "Cette adresse n'existe pas."}}
