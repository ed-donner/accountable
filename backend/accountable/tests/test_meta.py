def test_stages_in_order_with_usual_probabilities(client):
    data = client.get("/api/meta").json()
    assert [s["id"] for s in data["stages"]] == ["new", "qualified", "proposal", "negotiation", "won", "lost"]
    assert [s["probability"] for s in data["stages"]] == [10, 25, 50, 75, 100, 0]
    assert [s["open"] for s in data["stages"]] == [True] * 4 + [False] * 2
    assert [s["order"] for s in data["stages"]] == list(range(6))


def test_statuses_and_activity_types(client):
    data = client.get("/api/meta").json()
    assert [s["id"] for s in data["statuses"]] == ["lead", "qualified", "customer"]
    assert [t["id"] for t in data["activity_types"]] == ["note", "call", "email"]
