import pytest

from backend.tests.conftest import ok


def search(client, q):
    return ok(client.get("/api/search", params={"q": q}))


def names(group):
    return [r["name"] for r in group]


def test_a_part_of_a_name_finds_each_kind_in_any_case(client, make_org, make_contact, make_deal):
    make_org("Acme")
    make_org("Pacific Freight")
    make_contact("Jack Pacey")
    make_deal("Pacific renewal", organization_id=make_org("Other")["id"])
    found = search(client, "PAC")
    assert names(found["organizations"]) == ["Pacific Freight"]
    assert names(found["contacts"]) == ["Jack Pacey"]
    assert names(found["deals"]) == ["Pacific renewal"]
    assert names(search(client, "ACME")["organizations"]) == ["Acme"]


def test_nothing_but_the_name_matches(client, make_org, make_contact, make_deal):
    org = make_org("Plain", industry="Zebra farming", notes="zebra note", website="zebra.example")
    make_contact("Plain Person", email="zebra@example.com", job_title="Zebra keeper")
    make_deal("Plain deal", organization_id=org["id"])
    assert search(client, "zebra") == {"organizations": [], "contacts": [], "deals": []}


def test_at_most_five_in_each_group_in_name_order(client, make_org):
    for name in ["Org g", "Org b", "Org e", "Org a", "Org f", "Org c", "Org d"]:
        make_org(name)
    assert names(search(client, "org")["organizations"]) == ["Org a", "Org b", "Org c", "Org d", "Org e"]


def test_an_empty_query_returns_nothing(client, make_org):
    make_org("Acme")
    empty = {"organizations": [], "contacts": [], "deals": []}
    assert search(client, "") == empty
    assert search(client, "   ") == empty


@pytest.mark.parametrize("query", ["%", "_", "a%e", "a_me"])
def test_percent_and_underscore_are_plain_characters(client, make_org, query):
    make_org("Acme")
    make_org("100% Pure")
    make_org("snake_case")
    expected = {"%": ["100% Pure"], "_": ["snake_case"], "a%e": [], "a_me": []}[query]
    assert names(search(client, query)["organizations"]) == expected


def test_a_non_ascii_name_matches_in_any_case(client, make_contact):
    make_contact("Émile Zola")
    make_contact("ÉMILIE")
    assert names(search(client, "émile")["contacts"]) == ["Émile Zola"]
    assert names(search(client, "ÉMILE")["contacts"]) == ["Émile Zola"]
    assert names(search(client, "straße")["contacts"]) == []


def test_the_secondary_text_and_stage(client, make_org, make_contact, make_deal):
    org = make_org("Acme", industry="Manufacturing")
    make_contact("Acme Person", organization_id=org["id"])
    make_contact("Acme Loner")
    make_deal("Acme deal", organization_id=org["id"], stage="proposal")
    found = search(client, "acme")
    assert found["organizations"] == [{"id": org["id"], "name": "Acme", "secondary": "Manufacturing"}]
    assert [(c["name"], c["secondary"]) for c in found["contacts"]] == [("Acme Loner", ""), ("Acme Person", "Acme")]
    assert [(d["name"], d["secondary"], d["stage"]) for d in found["deals"]] == [("Acme deal", "Acme", "proposal")]


def test_signed_out_it_answers_401(anonymous_client):
    assert anonymous_client.get("/api/search", params={"q": "a"}).status_code == 401
