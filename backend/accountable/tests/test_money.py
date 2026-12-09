from accountable.money import to_cents, to_dollars


def test_round_trip():
    assert to_cents(19.99) == 1999
    assert to_dollars(1999) == 19.99
    assert to_cents(0.1 + 0.2) == 30
    assert to_dollars(None) == 0


def test_api_round_trip(api):
    deal = api.deal(value="19.99")
    assert deal["value"] == 19.99
