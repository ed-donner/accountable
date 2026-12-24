"""Règles de saisie (spec 1.1) et leurs messages. Seule source de ces règles dans l'application."""

import re
from datetime import date, datetime
from typing import Annotated, Literal
from urllib.parse import urlsplit

from fastapi import Path
from pydantic import AfterValidator, BaseModel, BeforeValidator, ConfigDict, Field, NaiveDatetime
from pydantic_core import PydanticCustomError

from .schema import MAX_NAME_LENGTH, MAX_VALUE_CENTS
from .stages import Stage

CUSTOM_ERROR = "accountable"
MAX_ID = 2**63 - 1

NAME_REQUIRED = "Saisissez un nom."
NAME_TOO_LONG = f"Le nom ne peut pas dépasser {MAX_NAME_LENGTH} caractères."
EMAIL_INVALID = "Saisissez un e-mail valide, par exemple nom@entreprise.fr."
WEBSITE_INVALID = "Saisissez une adresse web valide."
VALUE_INVALID = "La valeur doit être positive ou nulle."
VALUE_TOO_LARGE = "La valeur ne peut pas dépasser 999 999 999,99 €."
PROBABILITY_INVALID = "La probabilité doit être comprise entre 0 et 100."
DESCRIPTION_REQUIRED = "Saisissez une description."
OCCURRED_AT_REQUIRED = "Indiquez la date et l'heure."
DATE_INVALID = "Indiquez une date valide."

# Message affiché quand un champ manque ou n'a pas la bonne forme.
FIELD_MESSAGES = {
    "name": NAME_REQUIRED,
    "email": EMAIL_INVALID,
    "website": WEBSITE_INVALID,
    "value": VALUE_INVALID,
    "probability": PROBABILITY_INVALID,
    "close_date": DATE_INVALID,
    "follow_up_date": DATE_INVALID,
    "description": DESCRIPTION_REQUIRED,
    "occurred_at": OCCURRED_AT_REQUIRED,
    "stage": "Choisissez une étape.",
    "status": "Choisissez un statut.",
    "type": "Choisissez un type.",
    "organization_id": "Choisissez une organisation de la liste.",
    "contact_id": "Choisissez un contact de la liste.",
}


def _error(message: str) -> PydanticCustomError:
    return PydanticCustomError(CUSTOM_ERROR, "{message}", {"message": message})


def _check_name(value: str) -> str:
    if not value:
        raise _error(NAME_REQUIRED)
    if len(value) > MAX_NAME_LENGTH:
        raise _error(NAME_TOO_LONG)
    return value


def _check_email(value: str) -> str:
    if value and not re.fullmatch(r"[^\s@]+@[^\s@.]+(\.[^\s@.]+)+", value):
        raise _error(EMAIL_INVALID)
    return value


def _check_website(value: str) -> str:
    if not value:
        return value
    url = value if "://" in value else f"https://{value}"
    try:
        parts = urlsplit(url)
        _ = parts.port  # lève une erreur si le port n'est pas un nombre
        host = parts.hostname or ""
    except ValueError:
        raise _error(WEBSITE_INVALID) from None
    valid = (
        parts.scheme in ("http", "https")
        and "@" not in parts.netloc
        and not re.search(r"\s", url)
        and re.fullmatch(r"[\w-]+(\.[\w-]+)+", host)
    )
    if not valid:
        raise _error(WEBSITE_INVALID)
    return url


def _parse_value(value: object) -> int:
    """Convertit « 1 234,56 » en centimes."""
    if not isinstance(value, str):
        raise _error(VALUE_INVALID)
    text = re.sub(r"\s", "", value).removesuffix("€").replace(",", ".")
    if not text:
        return 0
    match = re.fullmatch(r"([0-9]+)(?:\.([0-9]{0,2}))?", text)
    if not match:
        raise _error(VALUE_INVALID)
    euros, cents = match[1].lstrip("0") or "0", (match[2] or "").ljust(2, "0")
    # La longueur est vérifiée avant la conversion, que Python refuse au-delà de 4 300 chiffres.
    if len(euros) > 9:
        raise _error(VALUE_TOO_LARGE)
    return min(int(euros) * 100 + int(cents), MAX_VALUE_CENTS)


def _parse_probability(value: object) -> int:
    """Accepte un nombre entier, ou le texte tapé dans le formulaire."""
    if isinstance(value, str) and re.fullmatch(r"[0-9]{1,3}", value.strip()):
        value = int(value)
    if not isinstance(value, int) or isinstance(value, bool) or not 0 <= value <= 100:
        raise _error(PROBABILITY_INVALID)
    return value


def _check_description(value: str) -> str:
    if not value:
        raise _error(DESCRIPTION_REQUIRED)
    return value


Name = Annotated[str, AfterValidator(_check_name)]
Email = Annotated[str, AfterValidator(_check_email)]
Website = Annotated[str, AfterValidator(_check_website)]
Value = Annotated[int, BeforeValidator(_parse_value, json_schema_input_type=str)]
Probability = Annotated[int, BeforeValidator(_parse_probability, json_schema_input_type=int | str)]
Description = Annotated[str, AfterValidator(_check_description)]
RecordId = Annotated[int, Path(ge=1, le=MAX_ID)]
LinkId = Annotated[int, Field(ge=1, le=MAX_ID)]
ContactStatus = Literal["lead", "qualified", "customer"]
ManualActivityType = Literal["note", "call", "email"]


class _Input(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    def sent(self) -> dict:
        """Les seuls champs envoyés : PATCH laisse les autres tels quels."""
        return self.model_dump(exclude_unset=True)


# Dans les modèles de modification, une valeur par défaut n'est jamais utilisée :
# elle rend seulement le champ facultatif, sans accepter `null`.


class OrganizationCreate(_Input):
    name: Name
    website: Website = ""
    industry: str = ""
    notes: str = ""


class OrganizationUpdate(OrganizationCreate):
    name: Name = ""


class ContactCreate(_Input):
    name: Name
    email: Email = ""
    phone: str = ""
    job_title: str = ""
    organization_id: LinkId | None = None
    status: ContactStatus = "lead"


class ContactUpdate(ContactCreate):
    name: Name = ""


class DealCreate(_Input):
    name: Name
    organization_id: LinkId | None = None
    contact_id: LinkId | None = None
    stage: Stage = Stage.NEW
    value: Value = 0
    probability: Probability = 0
    close_date: date | None = None


class DealUpdate(DealCreate):
    name: Name = ""


class DealMove(_Input):
    stage: Stage
    position: Annotated[int, Field(ge=0)]


class ActivityUpdate(_Input):
    type: ManualActivityType = "note"
    description: Description = ""
    occurred_at: NaiveDatetime = Field(default_factory=datetime.now)
    follow_up_date: date | None = None
    done: bool = False


class ActivityCreate(_Input):
    type: ManualActivityType
    description: Description
    occurred_at: NaiveDatetime
    contact_id: LinkId | None = None
    deal_id: LinkId | None = None
    follow_up_date: date | None = None
    done: bool = False
