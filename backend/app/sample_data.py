"""Données d'exemple (spec 2.8). Les entreprises et les personnes sont fictives.

Les dates sont calculées à partir du jour de création, pour que les écrans soient toujours d'actualité.
"""

from datetime import date, datetime, time, timedelta

from .deal_rules import stage_change_text
from .stages import Stage

ORGANIZATIONS = [
    # nom, site, secteur, notes
    (
        "Maison Solène",
        "https://www.maison-solene.example",
        "Commerce de détail",
        "Quatre boutiques de décoration. Les décisions passent par Solène Aubry.",
    ),
    (
        "Atelier Morvan",
        "https://www.atelier-morvan.example",
        "Bâtiment",
        "Menuiserie sur mesure, douze salariés. Préfère les échanges par téléphone.",
    ),
    (
        "Novalys Logistique",
        "https://www.novalys.example",
        "Transport et logistique",
        "Trois entrepôts en Île-de-France et un à Lyon.",
    ),
    ("Cabinet Ferrand", "https://www.cabinet-ferrand.example", "Services juridiques", ""),
    (
        "Brasserie du Vieux Port",
        "https://www.vieux-port.example",
        "Restauration",
        "Forte activité de mai à septembre : éviter les rendez-vous en été.",
    ),
    (
        "Clinique des Tilleuls",
        "https://www.clinique-tilleuls.example",
        "Santé",
        "Les devis au-dessus de 20 000 € passent en comité de direction.",
    ),
]

CONTACTS = [
    # nom, e-mail, téléphone, poste, organisation, statut
    ("Solène Aubry", "solene.aubry@maison-solene.example", "01 99 00 12 40", "Gérante", 1, "customer"),
    ("Hugo Lemaire", "hugo.lemaire@maison-solene.example", "06 39 98 14 02", "Responsable des ventes", 1, "customer"),
    ("Inès Carlier", "ines.carlier@maison-solene.example", "06 39 98 14 27", "Chargée de communication", 1, "lead"),
    ("Yann Morvan", "yann@atelier-morvan.example", "03 53 01 22 10", "Dirigeant", 2, "customer"),
    (
        "Claire Besson",
        "claire.besson@atelier-morvan.example",
        "03 53 01 22 14",
        "Assistante de direction",
        2,
        "qualified",
    ),
    ("Karim Benali", "k.benali@novalys.example", "01 99 00 31 05", "Directeur des opérations", 3, "qualified"),
    ("Élodie Marchand", "e.marchand@novalys.example", "06 39 98 31 18", "Responsable d'entrepôt", 3, "qualified"),
    ("Thomas Girard", "t.girard@novalys.example", "", "Acheteur", 3, "lead"),
    ("Hélène Ferrand", "h.ferrand@cabinet-ferrand.example", "01 99 00 47 00", "Avocate associée", 4, "customer"),
    ("Lucas Petit", "l.petit@cabinet-ferrand.example", "01 99 00 47 03", "Responsable administratif", 4, "lead"),
    ("Marius Fabre", "marius@vieux-port.example", "04 65 71 08 12", "Propriétaire", 5, "customer"),
    ("Nadia Chevalier", "nadia@vieux-port.example", "06 39 98 52 60", "Cheffe de salle", 5, "lead"),
    ("Paul Renaud", "p.renaud@clinique-tilleuls.example", "02 61 91 20 01", "Directeur médical", 6, "customer"),
    (
        "Sophie Delmas",
        "s.delmas@clinique-tilleuls.example",
        "02 61 91 20 07",
        "Responsable informatique",
        6,
        "qualified",
    ),
    ("Antoine Roussel", "antoine.roussel@courrier.example", "06 39 98 77 31", "Consultant indépendant", None, "lead"),
]

# Activités sans date de relance, avec une relance à faire, puis avec une relance faite.
# Les dates sont en jours par rapport à aujourd'hui.
DEAL_ACTIVITIES = [
    # affaire, type, jours, heure, texte, relance, faite
    (7, "call", 0, time(9, 40), "Contrat relu, signature en bonne voie", None, False),
    (6, "email", -1, time(11, 5), "Devis envoyé, retour attendu le mois prochain", None, False),
    (3, "note", -2, time(14, 30), "Budget à confirmer avec la direction", None, False),
    (5, "email", -8, time(11, 30), "Devis renvoyé avec les options", None, False),
    (1, "note", -9, time(16, 0), "Souhaite un site plus simple à tenir à jour", None, False),
    (5, "call", -19, time(10, 15), "Demander une réponse sur le devis", -5, False),
    (4, "email", -18, time(9, 20), "Envoyer le programme détaillé", -2, False),
    (7, "call", -17, time(15, 0), "Fixer la date de signature", 0, False),
    (6, "note", -21, time(17, 10), "Préparer la démonstration", 5, False),
    (3, "email", -20, time(8, 50), "Demander le nombre d'entrepôts", 15, False),
    (2, "email", -24, time(14, 0), "Envoyer les conditions du contrat", 20, False),
    (4, "call", -33, time(11, 0), "Huit personnes à former, sur deux jours", None, False),
    (7, "note", -40, time(16, 45), "Prévoir un site pilote avant les autres", -30, True),
    (6, "call", -45, time(10, 30), "Présentation du besoin avec Sophie Delmas", -35, True),
]
CONTACT_ACTIVITIES = [
    # contact, type, jours, heure, texte, relance, faite
    (1, "call", -16, time(14, 20), "Faire le point après l'installation", 13, False),
    (10, "email", -28, time(9, 15), "Brochure envoyée à sa demande", None, False),
    (15, "note", -36, time(18, 0), "Rencontré au salon des entrepreneurs", None, False),
    (12, "call", -50, time(15, 30), "Intéressée par la gestion des réservations", -42, True),
    (8, "email", -58, time(10, 0), "Demande de tarifs pour plusieurs sites", None, False),
    (13, "note", -75, time(12, 10), "Préfère être appelé en fin de journée", None, False),
]


def _months_ago(today: date, months: int, day: int) -> date:
    index = today.year * 12 + today.month - 1 - months
    return date(index // 12, index % 12 + 1, day)


def build(now: datetime) -> dict[str, list[dict]]:
    """Les lignes de chaque table, pour une base créée à l'instant `now`."""
    today = now.date()

    def in_days(days: int) -> date:
        return today + timedelta(days=days)

    def this_month(days_ago: int) -> date:
        """Une date récente qui reste dans le mois en cours, même un 1er du mois."""
        return max(in_days(-days_ago), today.replace(day=1))

    deals = [
        # nom, organisation, contact, étape, valeur en euros, probabilité, date de conclusion, étape précédente
        ("Refonte du site de vente", 1, 1, Stage.NEW, 14_500, 10, in_days(65), None),
        ("Contrat de maintenance annuel", 2, 5, Stage.NEW, 8_400, 10, in_days(79), None),
        ("Suivi des livraisons", 3, 6, Stage.QUALIFIED, 32_000, 20, in_days(44), Stage.NEW),
        ("Formation des équipes", 4, 10, Stage.QUALIFIED, 6_800, 25, in_days(-5), None),
        ("Gestion des stocks", 5, 11, Stage.PROPOSAL, 18_900, 40, in_days(-8), None),
        ("Gestion des rendez-vous", 6, 14, Stage.PROPOSAL, 27_500, 40, in_days(37), None),
        ("Déploiement multi-sites", 3, 6, Stage.NEGOTIATION, 46_000, 60, in_days(23), Stage.PROPOSAL),
        ("Caisse et fidélité", 1, 1, Stage.WON, 12_600, 100, this_month(6), Stage.NEGOTIATION),
        ("Dossiers patients", 6, 13, Stage.WON, 34_000, 100, this_month(15), Stage.NEGOTIATION),
        ("Planning des chantiers", 2, 4, Stage.WON, 16_800, 100, _months_ago(today, 2, 14), Stage.NEGOTIATION),
        ("Commandes en ligne", 5, 11, Stage.WON, 21_500, 100, _months_ago(today, 3, 22), Stage.NEGOTIATION),
        ("Audit informatique", 4, 9, Stage.WON, 9_200, 100, _months_ago(today, 5, 16), Stage.NEGOTIATION),
        ("Entrepôt connecté", 3, 7, Stage.LOST, 24_000, 0, _months_ago(today, 1, 5), Stage.PROPOSAL),
        ("Affichage en boutique", 1, 2, Stage.LOST, 5_400, 0, _months_ago(today, 2, 2), Stage.QUALIFIED),
    ]
    # Les affaires encore ouvertes ont changé d'étape récemment.
    stage_change_days = {3: (in_days(-5), time(10, 0)), 7: (in_days(-1), time(16, 20))}

    deal_rows, history = [], []
    for deal_id, (name, org, contact, stage, euros, probability, close_date, previous) in enumerate(deals, 1):
        deal_rows.append(
            {
                "id": deal_id,
                "name": name,
                "organization_id": org,
                "contact_id": contact,
                "stage": stage,
                "value_cents": euros * 100,
                "probability": probability,
                "close_date": close_date,
                "position": sum(row["stage"] == stage for row in deal_rows),
                "lost_from_stage": previous if stage == Stage.LOST else None,
            }
        )
        if previous:
            day, hour = stage_change_days.get(deal_id, (close_date, time(15, 45)))
            history.append(
                _activity(
                    "stage_change",
                    datetime.combine(day, hour),
                    stage_change_text(previous, stage),
                    deal_id=deal_id,
                )
            )
        if name == "Caisse et fidélité":
            history.append(
                _activity(
                    "call",
                    datetime.combine(close_date, time(9, 10)),
                    "Accord oral de Solène Aubry",
                    deal_id=deal_id,
                )
            )

    for parent, rows in (("deal_id", DEAL_ACTIVITIES), ("contact_id", CONTACT_ACTIVITIES)):
        for record_id, type_, days, hour, text, follow_up, done in rows:
            history.append(
                _activity(
                    type_,
                    datetime.combine(in_days(days), hour),
                    text,
                    **{parent: record_id},
                    follow_up_date=None if follow_up is None else in_days(follow_up),
                    done=done,
                )
            )

    # Rien ne se passe dans le futur, même si la base est créée tôt le matin. Le tri d'abord :
    # les numéros gardent l'ordre des activités ramenées à la même heure.
    history.sort(key=lambda activity: activity["occurred_at"])
    for activity_id, activity in enumerate(history, 1):
        activity["id"] = activity_id
        activity["occurred_at"] = min(activity["occurred_at"], now)

    return {
        "organizations": [
            dict(zip(("id", "name", "website", "industry", "notes"), (i, *row), strict=True))
            for i, row in enumerate(ORGANIZATIONS, 1)
        ],
        "contacts": [
            dict(
                zip(("id", "name", "email", "phone", "job_title", "organization_id", "status"), (i, *row), strict=True)
            )
            for i, row in enumerate(CONTACTS, 1)
        ],
        "deals": deal_rows,
        "activities": history,
    }


def _activity(type_: str, occurred_at: datetime, description: str, **fields) -> dict:
    return {
        "type": type_,
        "occurred_at": occurred_at,
        "description": description,
        "contact_id": None,
        "deal_id": None,
        "follow_up_date": None,
        "done": False,
        **fields,
    }
