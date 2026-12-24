"""Chaque règle du tableau 1.1 de la spécification, avec son message exact."""

import pytest
from app.validation import ContactCreate, DealCreate, OrganizationCreate

NAME = "Saisissez un nom."
EMAIL = "Saisissez un e-mail valide, par exemple nom@entreprise.fr."
WEBSITE = "Saisissez une adresse web valide."
VALUE = "La valeur doit être positive ou nulle."
VALUE_MAX = "La valeur ne peut pas dépasser 999 999 999,99 €."
PROBABILITY = "La probabilité doit être comprise entre 0 et 100."
CLOSE_DATE = "Indiquez une date de conclusion, au plus tard aujourd'hui."


def errors(client, path, body):
    response = client.post(f"/api/{path}", json=body)
    assert response.status_code == 422, response.text
    return response.json()["errors"]


@pytest.mark.parametrize("path", ["organizations", "contacts"])
@pytest.mark.parametrize("body", [{}, {"name": ""}, {"name": "   "}, {"name": None}, {"name": 12}])
def test_name_is_required(client, path, body):
    assert errors(client, path, body) == {"name": NAME}


def test_name_is_trimmed_and_limited_to_200_characters(client):
    created = client.post("/api/organizations", json={"name": f"  {'é' * 200}  "})
    assert created.status_code == 201
    assert created.json()["name"] == "é" * 200
    assert errors(client, "organizations", {"name": "é" * 201}) == {
        "name": "Le nom ne peut pas dépasser 200 caractères."
    }


@pytest.mark.parametrize("email", ["", "nom@entreprise.fr", "a.b+c@sous.domaine.example", " nom@entreprise.fr "])
def test_valid_email(email):
    assert ContactCreate(name="X", email=email).email == email.strip()


@pytest.mark.parametrize(
    "email", ["nom", "nom@", "@entreprise.fr", "nom@entreprise", "a b@c.fr", "a@b@c.fr", "a@b..fr"]
)
def test_invalid_email(client, email):
    assert errors(client, "contacts", {"name": "X", "email": email}) == {"email": EMAIL}


@pytest.mark.parametrize(
    ("typed", "saved"),
    [
        ("", ""),
        ("novalys.example", "https://novalys.example"),
        ("www.novalys.example/contact?a=1", "https://www.novalys.example/contact?a=1"),
        ("http://novalys.example", "http://novalys.example"),
        ("https://novalys.example:8080", "https://novalys.example:8080"),
        ("société.example", "https://société.example"),
    ],
)
def test_valid_website(typed, saved):
    assert OrganizationCreate(name="X", website=typed).website == saved


@pytest.mark.parametrize(
    "website",
    [
        "novalys",
        "ftp://novalys.example",
        "javascript:alert(1)",
        "javascript://a.example/%0aalert(1)",
        "mailto:nom@novalys.example",
        "https://",
        "deux mots.example",
        "https://a.example:port",
        "https://[a.example",
    ],
)
def test_invalid_website(client, website):
    assert errors(client, "organizations", {"name": "X", "website": website}) == {"website": WEBSITE}


@pytest.mark.parametrize(
    ("typed", "cents"),
    [
        ("", 0),
        ("0", 0),
        ("1234", 123400),
        ("1 234,56", 123456),
        ("1234.56", 123456),
        ("1\u202f234,5\u00a0€", 123450),
        ("12,", 1200),
        ("000012", 1200),
        ("999 999 999,99", 99_999_999_999),
    ],
)
def test_valid_value(typed, cents):
    assert DealCreate(name="X", value=typed).value == cents


@pytest.mark.parametrize("value", ["-1", "-0,01", "1,234", "abc", "1.234,56", "1e5", "NaN", "٣", None, 12])
def test_invalid_value(client, value):
    assert errors(client, "deals", {"name": "X", "value": value}) == {"value": VALUE}


@pytest.mark.parametrize("value", ["1 000 000 000", "1000000000,00", "9" * 5000])
def test_value_above_maximum(client, value):
    assert errors(client, "deals", {"name": "X", "value": value}) == {"value": VALUE_MAX}


@pytest.mark.parametrize("probability", [0, 100, "0", " 45 "])
def test_valid_probability(probability):
    assert DealCreate(name="X", probability=probability).probability == int(probability)


@pytest.mark.parametrize("probability", [-1, 101, 12.5, "-1", "101", "12,5", "12.5", "", "abc", None, True])
def test_invalid_probability(client, probability):
    assert errors(client, "deals", {"name": "X", "probability": probability}) == {"probability": PROBABILITY}


@pytest.mark.parametrize("stage", ["won", "lost"])
@pytest.mark.parametrize("close_date", ["2026-12-24", None])
def test_closed_deal_needs_a_past_close_date(client, stage, close_date):
    body = {"name": "X", "stage": stage, "close_date": close_date}
    assert errors(client, "deals", body) == {"close_date": CLOSE_DATE}


@pytest.mark.parametrize("description", ["", "   ", None])
def test_activity_description_is_required(client, insert, description):
    body = {
        "type": "note",
        "contact_id": insert.contact(),
        "occurred_at": "2026-12-23T10:00",
        "description": description,
    }
    assert errors(client, "activities", body) == {"description": "Saisissez une description."}


@pytest.mark.parametrize("occurred_at", ["", None, "hier", "2026-12-23T10:00Z"])
def test_activity_date_is_required(client, insert, occurred_at):
    body = {"type": "note", "contact_id": insert.contact(), "description": "X", "occurred_at": occurred_at}
    assert errors(client, "activities", body) == {"occurred_at": "Indiquez la date et l'heure."}


def test_all_errors_come_together(client):
    body = {"name": " ", "email": "x", "status": "vip", "organization_id": 99.5, "extra": 1}
    assert set(errors(client, "contacts", body)) == {"name", "email", "status", "organization_id", "extra"}


def test_a_refused_change_saves_nothing(client, insert):
    contact = insert.contact()
    response = client.patch(f"/api/contacts/{contact}", json={"name": "Nouveau", "email": "x"})
    assert response.json()["errors"] == {"email": EMAIL}
    assert client.get(f"/api/contacts/{contact}").json()["name"] == "Camille Roy"
