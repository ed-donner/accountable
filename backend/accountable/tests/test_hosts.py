"""Review finding 7: the API answers only requests addressed to this computer (DNS rebinding)."""


def test_local_hosts_are_allowed(client):
    for host in ("127.0.0.1:8000", "localhost:5173", "127.0.0.1"):
        assert client.get("/api/meta", headers={"Host": host}).status_code == 200


def test_other_hosts_are_refused(client):
    assert client.get("/api/meta", headers={"Host": "attacker.example"}).status_code == 400
    assert client.get("/api/deals", headers={"Host": "rebind.attacker.example:8000"}).status_code == 400
