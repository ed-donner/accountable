import pytest
from app import deals as deals_module


@pytest.fixture
def board(client, insert):
    """A, B, C dans Nouvelle et D, E dans Proposition ; les autres colonnes sont vides."""

    class Board:
        ids = {
            **{name: insert.deal(name, position=i) for i, name in enumerate("ABC")},
            **{name: insert.deal(name, "proposal", position=i, probability=45) for i, name in enumerate("DE")},
        }

        def move(self, name, stage, position):
            return client.post(f"/api/deals/{self.ids[name]}/move", json={"stage": stage, "position": position})

        def columns(self):
            """« new: ABC, proposal: DE », en vérifiant que les places vont de 0 à n-1."""
            columns = {}
            for deal in client.get("/api/deals").json():
                column = columns.setdefault(deal["stage"], [])
                assert deal["position"] == len(column)
                column.append(deal["name"])
            return {stage: "".join(names) for stage, names in columns.items()}

        def page(self, name):
            return client.get(f"/api/deals/{self.ids[name]}").json()

    return Board()


@pytest.mark.parametrize(
    ("name", "stage", "position", "expected"),
    [
        ("A", "proposal", 0, {"new": "BC", "proposal": "ADE"}),
        ("A", "proposal", 1, {"new": "BC", "proposal": "DAE"}),
        ("B", "proposal", 2, {"new": "AC", "proposal": "DEB"}),
        ("B", "proposal", 999, {"new": "AC", "proposal": "DEB"}),
        ("C", "qualified", 0, {"new": "AB", "qualified": "C", "proposal": "DE"}),
        ("C", "won", 5, {"new": "AB", "won": "C", "proposal": "DE"}),
        ("A", "new", 2, {"new": "BCA", "proposal": "DE"}),
        ("A", "new", 1, {"new": "BAC", "proposal": "DE"}),
        ("C", "new", 0, {"new": "CAB", "proposal": "DE"}),
        ("B", "new", 1, {"new": "ABC", "proposal": "DE"}),
    ],
)
def test_move(board, name, stage, position, expected):
    response = board.move(name, stage, position)
    assert response.status_code == 200
    assert board.columns() == expected
    assert response.json() == board.page(name)


def test_stage_change_updates_the_deal_and_its_timeline(board):
    moved = board.move("D", "won", 0).json()
    assert (moved["probability"], moved["close_date"]) == (100, "2026-12-23")
    [entry] = moved["activities"]
    assert entry["type"] == "stage_change"
    assert entry["description"] == "Passée de Proposition à Gagnée"
    assert entry["occurred_at"] == "2026-12-23T10:30:00"
    assert entry["deal"] == {"id": board.ids["D"], "name": "D"}


def test_moving_inside_a_column_changes_only_the_place(board):
    before = board.page("D")
    assert board.move("D", "proposal", 1).json() == {**before, "position": 1}


def test_form_and_board_give_the_same_result(client, board):
    by_form = client.patch(f"/api/deals/{board.ids['A']}", json={"stage": "lost"}).json()
    by_board = board.move("B", "lost", 0).json()

    def comparable(page):
        activities = [{**a, "id": 0, "deal": None} for a in page["activities"]]
        return {**page, "id": 0, "name": "", "activities": activities}

    assert comparable(by_form) == comparable(by_board)
    assert board.columns() == {"new": "C", "proposal": "DE", "lost": "BA"}


def test_form_places_the_deal_on_top_only_when_the_stage_changes(client, board):
    client.patch(f"/api/deals/{board.ids['C']}", json={"stage": "proposal"})
    assert board.columns() == {"new": "AB", "proposal": "CDE"}
    client.patch(f"/api/deals/{board.ids['E']}", json={"stage": "proposal", "name": "E"})
    assert board.columns() == {"new": "AB", "proposal": "CDE"}


def test_new_deal_goes_on_top(client, board):
    client.post("/api/deals", json={"name": "N", "stage": "proposal"})
    assert board.columns() == {"new": "ABC", "proposal": "NDE"}


def test_deletion_leaves_no_gap(client, board):
    client.delete(f"/api/deals/{board.ids['B']}")
    assert board.columns() == {"new": "AC", "proposal": "DE"}


@pytest.mark.parametrize("body", [{"stage": "new", "position": -1}, {"stage": "vip", "position": 0}, {"stage": "new"}])
def test_invalid_move(client, board, body):
    assert client.post(f"/api/deals/{board.ids['A']}/move", json=body).status_code == 422


def test_unknown_deal(client):
    assert client.post("/api/deals/99/move", json={"stage": "new", "position": 0}).status_code == 404


def test_nothing_is_saved_if_a_part_fails(client, board, monkeypatch):
    before = board.page("A")

    def fail(*_args):
        raise RuntimeError("panne simulée")

    with monkeypatch.context() as patch:
        patch.setattr(deals_module, "place", fail)  # appelé en dernier, après l'étape et l'historique
        response = board.move("A", "won", 0)
    assert response.status_code == 500
    assert response.json() == {"errors": {"request": "Une erreur est survenue. Rien n'a été enregistré."}}
    assert board.page("A") == before
    assert board.columns() == {"new": "ABC", "proposal": "DE"}
