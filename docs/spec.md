# Spécification : le MVP d'Accountable

Ce document décrit ce que fait le MVP (partie 1) et comment il est conçu (partie 2). Il s'appuie sur `docs/intent.md`, `docs/TECH_STACK.md` et la charte graphique (compétence `brand`, dans `.claude/skills/brand/SKILL.md`).

## Préoccupations

Aucune préoccupation ne reste à trancher. Les décisions 1 à 8 ont été validées le 22/12/2026, les décisions 9 à 11 le 23/12/2026.

### Décisions

1. **Charte.** La compétence `brand` du dépôt est la charte définitive. (2.1)
2. **Démarrage.** Node.js et uv sont des prérequis documentés. `npm run dev` installe le reste au premier lancement, seul moment où internet est nécessaire. (2.7)
3. **Graphiques et données d'exemple.** Les graphiques couvrent six mois et il y a 14 affaires d'exemple, dont 5 gagnées. Avec 12 affaires sur douze mois, les courbes seraient presque vides. (1.2, 2.8)
4. **Entonnoir.** L'application mémorise l'étape d'où une affaire a été perdue. L'entonnoir compte les affaires ouvertes et celles conclues pendant les six mois affichés. (1.2, 2.4)
5. **Chronologie d'un contact.** Une activité est rattachée à un contact ou à une affaire, jamais aux deux. La page d'un contact montre ses activités et celles des affaires dont il est le contact principal, avec le nom de l'affaire. (1.4)
6. **Affaire rouverte.** Elle garde la date à laquelle elle avait été conclue, et un message propose « Modifier la date ». L'ancienne date prévue n'est pas mémorisée. Si la date gardée est passée, l'affaire s'affiche aussitôt « En retard ». (1.5)
7. **Réinitialisation.** `npm run seed` demande de taper « oui » avant d'effacer les données. L'option `--yes` évite la question pour les scripts. (2.7)
8. **Adaptations de la charte.** (2.1)
   - *Contraste :* des nuances plus foncées servent aux petits textes et aux boutons, car le blanc sur Cerulean (3,96:1) et sur Raspberry (3,62:1) n'atteint pas 4,5:1.
   - *Couleurs des étapes :* elles suivent l'ordre de la charte, donc le vert désigne Nouvelle. Le nom de l'étape est toujours affiché, et Raspberry est réservé aux alertes.
   - *Polices :* elles sont livrées avec l'application, pour fonctionner sans internet.
9. **Erreurs de console.** Chrome signale lui-même dans la console chaque réponse 422 ou 404. Ces messages sont admis quand une saisie est refusée ou qu'un enregistrement n'existe pas. Toute autre erreur est un défaut. (1.8, 2.9)
10. **Valeur d'une affaire.** Le formulaire envoie le texte tapé. Le backend le vérifie et le convertit en centimes. (2.5)
11. **Valeur maximale.** La valeur d'une affaire ne peut pas dépasser 999 999 999,99 €. (1.1)

### Règles précisées

L'intention ne tranche pas ces points. Voici les règles retenues.

- Seul le nom est obligatoire. La valeur d'une affaire est de 0 € par défaut. Une affaire ouverte sans date n'est jamais en retard.
- Une affaire Gagnée ou Perdue garde une probabilité de 100 % ou 0 %, non modifiable. Sa date de conclusion est obligatoire et ne peut pas être dans le futur, sinon elle manquerait dans les graphiques.
- Les changements d'étape automatiques ne peuvent être ni modifiés ni supprimés, sauf avec leur affaire.
- Une relance prévue aujourd'hui est à venir. Elle est en retard à partir du lendemain. La même règle vaut pour la date de conclusion d'une affaire.
- Le contact principal d'une affaire peut appartenir à une autre organisation que celle de l'affaire.

### Risques connus

- **Pas de sauvegarde.** Les données tiennent dans un seul fichier sur un seul ordinateur. L'emplacement du fichier sera documenté.
- **Pas de migration de la base.** Le MVP crée ses tables, mais ne sait pas les faire évoluer. Il faudra un outil comme Alembic avant la première version qui change le schéma.
- **Pas de connexion.** Toute personne ayant accès à la session de l'ordinateur voit les données. L'application n'écoute que sur cet ordinateur.

---

## 1. Exigences

### 1.1 Règles communes

**Navigation.** Cinq sections : Tableau de bord, Organisations, Contacts, Affaires, Pipeline. La section active est visible. Chaque page a sa propre adresse, et le bouton Retour du navigateur fonctionne.

**Tableaux** (Organisations, Contacts, Affaires).

- Un champ de recherche filtre pendant la frappe, sans tenir compte des majuscules ni des accents.
- Un clic sur un en-tête trie par ordre croissant, puis décroissant. Une flèche indique le tri. Les valeurs vides sont toujours en dernier. Les étapes et les statuts suivent leur ordre métier, pas l'ordre alphabétique.
- Un bouton ajoute un enregistrement. Chaque ligne propose Modifier et Supprimer. Un clic sur le nom ouvre la page de l'enregistrement.
- Le nombre de résultats est affiché. Tous les enregistrements sont sur une seule page, sans pagination.

**Formulaires.** L'ajout et la modification s'ouvrent dans une fenêtre. En cas d'erreur, la fenêtre reste ouverte, la saisie est conservée et chaque message apparaît à côté de son champ.

| Saisie | Règle | Message |
|---|---|---|
| Nom | Obligatoire, 200 caractères au plus, espaces de début et de fin retirés | « Saisissez un nom. » |
| E-mail | Vide ou au bon format | « Saisissez un e-mail valide, par exemple nom@entreprise.fr. » |
| Site web | Vide ou adresse `http` ou `https` ; `https://` est ajouté s'il manque | « Saisissez une adresse web valide. » |
| Valeur | Positive ou nulle, deux décimales au plus, virgule ou point acceptés | « La valeur doit être positive ou nulle. » |
| Valeur trop grande | 999 999 999,99 € au plus | « La valeur ne peut pas dépasser 999 999 999,99 €. » |
| Probabilité | Nombre entier de 0 à 100 | « La probabilité doit être comprise entre 0 et 100. » |
| Date de conclusion | Obligatoire et pas dans le futur pour une affaire Gagnée ou Perdue | « Indiquez une date de conclusion, au plus tard aujourd'hui. » |
| Description d'activité | Obligatoire | « Saisissez une description. » |
| Date d'une activité | Obligatoire, maintenant par défaut | « Indiquez la date et l'heure. » |

**Suppression.** Une fenêtre nomme l'enregistrement et annonce les conséquences, avec les nombres réels :

| Suppression | Conséquence annoncée et appliquée |
|---|---|
| Organisation | « Ses 3 contacts et 2 affaires seront conservés, sans organisation. » |
| Contact | « Ses 2 affaires seront conservées, sans contact principal. Ses 4 activités seront supprimées. » |
| Affaire | « Ses 5 activités seront supprimées. » Le nombre comprend les changements d'étape. |
| Activité | « Cette activité sera supprimée. » |

**Formats.** Montants : 1 234,56 €. Dates : 22/12/2026. Heures : 14:30. Les graphiques et les totaux peuvent omettre les centimes.

**États.** Chaque écran prévoit le chargement, l'absence de données (avec un bouton d'ajout si utile), une recherche sans résultat, un enregistrement introuvable et un serveur injoignable. Une modification qui échoue est signalée et n'est jamais affichée comme enregistrée.

### 1.2 Tableau de bord

C'est la page d'accueil. La période des graphiques couvre le mois en cours et les cinq précédents.

| Élément | Contenu |
|---|---|
| Quatre chiffres clés | Chiffre d'affaires gagné ce mois-ci ; affaires gagnées ce mois-ci ; valeur du pipeline ouvert ; chiffre d'affaires attendu |
| Graphique en courbes | Chiffre d'affaires gagné par mois |
| Graphique en barres | Nombre d'affaires gagnées par mois |
| Entonnoir | Valeur ayant atteint chaque étape, de Nouvelle à Gagnée |
| Relances | Toutes les relances non faites, en retard d'abord, puis par date. Une case les marque comme faites. Au-delà de huit, un bouton « Tout afficher » |
| Activité récente | Les dix dernières activités passées, changements d'étape compris, avec un lien vers le contact ou l'affaire |

**Calculs**

- *Gagné par mois :* affaires à l'étape Gagnée, classées selon le mois de leur date de conclusion. Un mois sans vente affiche 0.
- *Pipeline ouvert :* somme des valeurs des affaires Nouvelle, Qualifiée, Proposition et Négociation.
- *Chiffre d'affaires attendu :* somme de valeur × probabilité pour ces mêmes affaires.
- *Entonnoir :* une affaire compte pour son étape et toutes les précédentes. Une affaire Gagnée compte partout. Une affaire Perdue compte jusqu'à l'étape d'où elle a été perdue. Sont prises en compte les affaires ouvertes et celles conclues pendant la période.

### 1.3 Organisations

- **Champs :** nom, site web, secteur d'activité, notes.
- **Tableau :** nom, secteur, site web, nombre de contacts, valeur des affaires ouvertes. Recherche sur le nom, le secteur et le site web. Tri initial par nom.
- **Page :** les champs, la liste des contacts et la liste des affaires, avec des liens.

### 1.4 Contacts

- **Champs :** nom, e-mail, téléphone, intitulé de poste, organisation, statut (Prospect par défaut, Qualifié ou Client).
- **Tableau :** nom, organisation, poste, e-mail, téléphone, statut. Recherche sur le nom, l'organisation, le poste, l'e-mail et le téléphone. Tri initial par nom.
- **Filtre :** Tous, Prospects, Qualifiés, Clients. Il se combine avec la recherche.
- **Page :** les champs, l'organisation, les affaires dont il est le contact principal, et la chronologie. Celle-ci réunit ses activités et celles de ces affaires.

### 1.5 Affaires

- **Champs :** nom, organisation, contact principal, étape, valeur, probabilité, date de conclusion. La date s'appelle « Conclusion prévue » pour une affaire ouverte et « Conclue le » pour une affaire conclue.
- **Tableau :** nom, organisation, étape, valeur, probabilité, date de conclusion. Recherche sur le nom, l'organisation, le contact et l'étape. Tri initial par date de conclusion.
- **Page :** les champs, des liens vers l'organisation et le contact, et la chronologie.
- **Choix du contact :** les contacts de l'organisation choisie sont proposés en premier. Si l'organisation est vide, choisir un contact remplit la sienne.

**Étapes**

| Étape | Probabilité habituelle | État |
|---|---|---|
| Nouvelle | 10 % | Ouverte |
| Qualifiée | 20 % | Ouverte |
| Proposition | 40 % | Ouverte |
| Négociation | 60 % | Ouverte |
| Gagnée | 100 % | Conclue |
| Perdue | 0 % | Conclue |

**Changement d'étape**, depuis le formulaire ou le pipeline :

1. La probabilité devient celle de la nouvelle étape. Dans le formulaire, elle peut ensuite être corrigée avant d'enregistrer, sauf pour une affaire conclue.
2. Un passage à Gagnée ou Perdue fixe la date de conclusion à aujourd'hui. Elle reste modifiable.
3. Une entrée « Passée de Proposition à Négociation » s'ajoute à la chronologie.
4. Depuis le formulaire, l'affaire se place en haut de sa nouvelle colonne.
5. Une affaire rouverte garde sa date de conclusion, et un message propose de la modifier. Si cette date est passée, l'affaire est en retard.

Une affaire créée directement à une étape prend la probabilité de cette étape et, si elle est conclue, la date du jour. Sa création n'ajoute aucune entrée à la chronologie.

**Retard.** Une affaire ouverte dont la date prévue est passée porte l'indication « En retard », avec une icône, dans le tableau, sur sa page et sur sa carte.

### 1.6 Pipeline

- Six colonnes, dans l'ordre des étapes, chacune avec son nom, son nombre d'affaires, sa valeur totale et son chiffre d'affaires attendu.
- En haut, la valeur totale et le chiffre d'affaires attendu des affaires ouvertes seulement.
- Une carte montre le nom, l'organisation, la valeur, la probabilité, la date et, le cas échéant, le retard. Un clic ouvre l'affaire.
- Une carte se dépose n'importe où dans une colonne, même vide, et y reste après un rafraîchissement. La déplacer dans sa propre colonne ne change que sa place.
- Les totaux changent dès le dépôt. Si l'enregistrement échoue, la carte et les totaux reviennent à leur état précédent, avec un message.
- Un bouton dans chaque colonne ouvre le formulaire avec l'étape déjà choisie. La nouvelle affaire se place en haut de la colonne.
- Le déplacement est aussi possible au clavier.

### 1.7 Activités et relances

- **Champs :** type (Note, Appel ou E-mail), description, date et heure, date de relance facultative, faite ou non.
- Elles s'ajoutent depuis la page d'un contact ou d'une affaire, et se modifient ou se suppriment dans la chronologie.
- La chronologie va de la plus récente à la plus ancienne.
- « Faite » n'existe que s'il y a une date de relance. Retirer la date retire aussi cette indication.
- Marquer une relance comme faite la retire du tableau de bord. Elle reste dans la chronologie, où l'on peut annuler ce choix.

### 1.8 Exigences générales

- Chaque écran s'affiche en moins d'une seconde avec les données d'exemple, du clic au contenu visible.
- Les données survivent au rafraîchissement et au redémarrage.
- Après l'installation, tout fonctionne sans internet, polices et icônes comprises.
- L'interface est conçue pour une largeur de 1280 px et plus, et reste utilisable à 1024 px. Le pipeline peut défiler horizontalement.
- Tout est utilisable au clavier, avec un focus visible. Une information n'est jamais donnée par la couleur seule. Le texte courant a un contraste d'au moins 4,5:1.
- Aucune erreur n'apparaît dans la console du navigateur, sauf les messages de Chrome pour une saisie refusée (422) ou un enregistrement introuvable (404).

**Hors du MVP :** la liste de `docs/intent.md` s'applique telle quelle.

---

## 2. Conception

### 2.1 Application de la charte

La charte prime sur toute autre recommandation de design. Les couleurs, polices et arrondis sont définis une seule fois, sous forme de variables CSS.

**Polices**, livrées avec l'application par les paquets Fontsource :

| Usage | Police |
|---|---|
| Titres et texte | Instrument Sans |
| Accent, comme le sous-titre du tableau de bord | Instrument Serif |
| Montants, pourcentages, dates et autres nombres | JetBrains Mono |

**Couleurs**

| Rôle | Couleur | Variante foncée pour le texte et les boutons |
|---|---|---|
| Action principale | Sea Green `#06D6A0`, texte Midnight | `#04785A` |
| Secondaire | Marigold `#FFC145`, texte Midnight | `#8A5A00` |
| Tertiaire | Coral `#F78C6B`, texte Midnight | `#B0452A` |
| Information | Cerulean `#118AB2` | `#0E7490`, texte blanc |
| Alerte, retard, suppression | Raspberry `#EF476F` | `#C9264F`, texte blanc |
| Texte | Midnight `#073B4C` | |
| Fond de page | `#F0F4F5` | |
| Panneaux et cartes | Blanc | |

Ces variantes foncées dépassent 4,5:1 sur blanc et sur le fond de page.

**Étapes :** Nouvelle en Sea Green, Qualifiée en Marigold, Proposition en Coral, Négociation en Cerulean, Gagnée en Midnight avec une coche, Perdue en gris neutre. Le nom de l'étape est toujours écrit.

**Graphiques.** Les valeurs sont écrites sur les graphiques ou à côté, car plusieurs couleurs de la charte sont pâles sur blanc. La courbe utilise le Sea Green foncé.

**Surfaces.** Panneaux arrondis, sans contour. Pas de bordure sur un seul côté, pas de ligne en haut de page, pas de dégradé décoratif. Les lignes des tableaux se distinguent par l'espacement et le survol.

**Ton.** Français professionnel et simple, libellés courts, vouvoiement, sans jargon ni point d'exclamation. Les montants portent toujours le symbole €.

**Disposition.** La maquette 1, « Repères » (`docs/mockups/maquette-1-reperes.html`), a été choisie le 23/12/2026 parmi trois. Elle sert de référence pour la mise en page :

- *Navigation :* barre latérale à gauche avec les cinq sections, la section active en Sea Green.
- *Tableau de bord :* les quatre chiffres clés en haut, puis la courbe et les barres, puis l'entonnoir en barres horizontales, les relances et l'activité récente côte à côte.
- *Pipeline :* six colonnes neutres de même largeur, avec une pastille de couleur par étape, les totaux en tête de colonne et le bouton « Ajouter » en bas.

Ses atouts : une disposition familière, les chiffres visibles dès l'arrivée, et des colonnes neutres qui font ressortir les affaires en retard. Les maquettes 2, « Journée », et 3, « Flux », ne sont pas retenues. En cas d'écart entre la maquette et cette spécification, la spécification l'emporte.

### 2.2 Architecture

```
Navigateur  →  Vite, port 5173 (React)  →  /api  →  FastAPI, port 8000  →  SQLite
```

- Vite transmet les appels `/api` au backend : le navigateur ne connaît qu'une adresse.
- Le backend détient les règles métier : probabilités, dates de conclusion, historique, retards et calculs du tableau de bord.
- Le frontend affiche, trie et cherche. Il calcule aussi les totaux du pipeline, pour qu'ils changent dès le dépôt d'une carte.
- Le code est en anglais (`deals`, `stage`). Les textes visibles sont en français.

**Bibliothèques**

| Besoin | Choix |
|---|---|
| Pages et adresses | React Router |
| Données du serveur | TanStack Query |
| Tableaux | TanStack Table |
| Formulaires | React Hook Form |
| Glisser-déposer | dnd-kit |
| Graphiques | Recharts |
| Fenêtres, menus, listes | Radix UI |
| Messages temporaires | Sonner |
| Icônes | Lucide |
| Backend | FastAPI, Pydantic, SQLAlchemy Core |
| Lancement des deux serveurs | concurrently |
| Types de l'API | openapi-typescript |
| Contrôle des contrastes et de l'accessibilité | axe, dans Playwright |

La recherche et le tri se font dans le navigateur : les volumes sont faibles, et les accents y sont mieux gérés que dans SQLite.

### 2.3 Organisation du code

```
package.json            commandes npm
pyproject.toml, uv.lock
scripts/                installation au premier lancement
backend/                API, règles métier, base, données d'exemple, tests
frontend/               application React, tests
e2e/                    tests Playwright
data/accountable.db     données de l'utilisateur, hors de git
```

### 2.4 Données

Tous les champs texte facultatifs sont vides par défaut.

**organizations** : `id`, `name`, `website`, `industry`, `notes`

**contacts** : `id`, `name`, `email`, `phone`, `job_title`, `organization_id` (facultatif), `status` (`lead`, `qualified`, `customer`)

**deals**

| Colonne | Détail |
|---|---|
| `id`, `name` | |
| `organization_id`, `contact_id` | Facultatifs |
| `stage` | `new`, `qualified`, `proposal`, `negotiation`, `won`, `lost` |
| `value_cents` | Entier de 0 à 99 999 999 999, en centimes, pour éviter les erreurs d'arrondi |
| `probability` | Entier de 0 à 100 |
| `close_date` | Facultative tant que l'affaire est ouverte |
| `position` | Place dans la colonne, à partir de 0 |
| `lost_from_stage` | Dernière étape ouverte avant la perte, sinon vide |

**activities**

| Colonne | Détail |
|---|---|
| `id` | |
| `type` | `note`, `call`, `email` ou `stage_change` |
| `contact_id`, `deal_id` | Un seul des deux est rempli |
| `description` | Texte saisi, ou « Passée de … à … » |
| `occurred_at` | Date et heure locales |
| `follow_up_date` | Facultative |
| `done` | Vrai ou faux |

**Règles**

- La base vérifie les liens, les valeurs permises et les bornes, en plus de l'API.
- Supprimer une organisation ou un contact vide les liens correspondants. Supprimer un contact ou une affaire supprime ses activités.
- Une opération qui touche plusieurs lignes est enregistrée entièrement ou pas du tout. C'est le cas d'un déplacement, avec sa probabilité, sa date, son historique et les places des cartes.
- `lost_from_stage` vaut Nouvelle pour une affaire créée directement à Perdue, et Négociation pour une affaire passée de Gagnée à Perdue. Il est vidé si l'affaire quitte Perdue.
- « Aujourd'hui » est la date de l'ordinateur, fournie par une seule fonction du backend que les tests peuvent remplacer.
- Seule exception à la règle « pas de SQL brut » : le réglage SQLite `PRAGMA foreign_keys=ON`, nécessaire pour que les liens soient vérifiés.

### 2.5 API

Toutes les adresses commencent par `/api`.

| Méthode et adresse | Rôle |
|---|---|
| `GET`, `POST` `/organizations`, `/contacts`, `/deals` | Lister, créer |
| `GET`, `PATCH`, `DELETE` `/organizations/{id}`, `/contacts/{id}`, `/deals/{id}` | Lire avec les enregistrements liés, modifier, supprimer |
| `POST` `/deals/{id}/move` | Déplacer une carte : `{ "stage": "won", "position": 0 }` |
| `POST` `/activities` | Consigner une activité |
| `PATCH`, `DELETE` `/activities/{id}` | Modifier, marquer comme faite, supprimer |
| `GET` `/dashboard` | Tous les chiffres et listes du tableau de bord |

- `PATCH` ne modifie que les champs envoyés. Si l'étape change sans probabilité envoyée, la probabilité habituelle s'applique ; de même pour la date du jour lors d'une conclusion.
- `position` est la place finale de la carte, une fois celle-ci retirée de son ancienne place. Une valeur trop grande la met en dernier.
- Les listes et les pages fournissent les nombres nécessaires aux messages de suppression.
- La valeur d'une affaire est envoyée dans `value`, sous forme de texte tel que saisi (« 1 234,56 »). Les réponses contiennent `value_cents`, un entier en centimes.
- Codes : 201 à la création, 204 à la suppression, 404 si l'enregistrement n'existe pas, 422 si la saisie est invalide.

**Contenu des réponses**

| Réponse | Contenu, en plus des champs de l'enregistrement (2.4) |
|---|---|
| Organisation, dans la liste | `contact_count`, `deal_count`, `open_value_cents` |
| Organisation, page | Le contenu de la liste, plus `contacts` et `deals` |
| Contact, dans la liste | `organization`, `deal_count`, `activity_count` (ses propres activités, celles que sa suppression efface) |
| Contact, page | Le contenu de la liste, plus `deals` et `activities` (les siennes et celles de ces affaires) |
| Affaire, dans la liste | `organization`, `contact`, `activity_count`, `is_overdue` |
| Affaire, page | Le contenu de la liste, plus `activities` |
| Activité | `contact`, `deal`, `is_overdue` |
| Tableau de bord | `key_figures` : `won_value_cents`, `won_count`, `open_value_cents`, `expected_value_cents` |
| | `months` : six éléments, du plus ancien au plus récent, avec `month` (« 2026-12 »), `won_value_cents`, `won_count` |
| | `funnel` : cinq éléments, de Nouvelle à Gagnée, avec `stage` et `value_cents` |
| | `follow_ups` : toutes les relances non faites, déjà triées ; `recent_activities` : dix activités au plus |

- Une liste est un tableau JSON simple. `organization`, `contact` et `deal` contiennent `id` et `name`, ou valent `null`.
- Les chronologies sont déjà triées, de la plus récente à la plus ancienne. Les affaires sont triées par étape, puis par `position`.
- Une création, une modification ou un déplacement renvoie l'enregistrement à jour, avec le contenu de sa page. Pour une activité, c'est l'activité elle-même.
- Le chiffre d'affaires attendu est arrondi au centime une seule fois, sur le total, la moitié vers le haut. Le backend et le frontend appliquent la même règle.
- Les types du frontend sont générés à partir du schéma OpenAPI du backend.

Le backend est la seule source des règles de validation. Ses erreurs sont en français et le formulaire les place près des champs :

```json
{ "errors": { "email": "Saisissez un e-mail valide, par exemple nom@entreprise.fr." } }
```

**Sécurité locale.** Les deux serveurs n'écoutent que sur `127.0.0.1`. L'API refuse les noms d'hôte inconnus, n'autorise aucun autre site et n'accepte que du JSON en écriture. Un site web ouvert dans le même navigateur ne peut donc pas modifier les données.

### 2.6 Écrans

| Adresse | Écran |
|---|---|
| `/` | Tableau de bord |
| `/organisations`, `/organisations/:id` | Tableau, page |
| `/contacts`, `/contacts/:id` | Tableau, page |
| `/affaires`, `/affaires/:id` | Tableau, page |
| `/pipeline` | Pipeline |

Après chaque modification, les données concernées sont rechargées, tableau de bord compris. Elles le sont aussi quand la fenêtre redevient active, pour que les retards soient justes le lendemain.

### 2.7 Commandes

| Commande | Effet |
|---|---|
| `npm run dev` | Installe ce qui manque, compile l'interface, démarre l'application et affiche l'adresse à ouvrir |
| `npm run dev:live` | Pour développer : la page suit chaque changement du code |
| `npm test` | Lance tous les tests |
| `npm run seed` | Demande de taper « oui », puis remet les données d'exemple. `--yes` évite la question |

- **Prérequis :** Node.js 24 ou plus, et uv, qui installe Python 3.12. S'il manque uv ou si un port est occupé, un message en français dit quoi faire.
- Les données d'exemple ne sont ajoutées qu'à la création de la base. Une base que l'utilisateur a vidée reste vide.
- La réinitialisation fonctionne même si l'application tourne. Il suffit alors de rafraîchir la page.

### 2.8 Données d'exemple

- 6 organisations de secteurs différents, 15 contacts répartis entre les trois statuts, 14 affaires et 30 activités.
- Affaires : 2 Nouvelle, 2 Qualifiée, 2 Proposition, 1 Négociation, 5 Gagnée, 2 Perdue. Les ventes gagnées sont réparties sur la période de six mois. Deux affaires ouvertes sont en retard.
- Activités : les trois types et des changements d'étape cohérents avec les affaires, avec des relances faites, à venir et en retard.
- Les dates sont calculées à partir du jour de création, pour que les écrans soient toujours d'actualité.
- Les entreprises et les personnes sont fictives, avec des e-mails et des sites en `.example`.

### 2.9 Vérification

Les tests utilisent leurs propres ports et leur propre base. Ils ne touchent jamais à `data/accountable.db`.

| Critère de l'intention | Preuve |
|---|---|
| 1. Démarrage | Essai depuis une copie neuve du dépôt ; test de l'arrivée sur le tableau de bord |
| 2. Tableaux, saisie, suppression, persistance | pytest pour les règles ; Playwright pour les parcours, avec rafraîchissement et redémarrage du backend |
| 3. Filtre et liens | Vitest et Playwright |
| 4. Pipeline | pytest pour l'étape, la date et la place ; Playwright pour le glisser-déposer et les totaux |
| 5. Chronologie et relances | pytest et Playwright |
| 6. Chiffres du tableau de bord | pytest avec des données dont les résultats sont connus ; Playwright après une vente et une relance |
| 7. Apparence et rapidité | Captures comparées à la maquette et à la charte ; temps d'affichage mesuré sur chaque écran |
| 8. Parcours complet | Essai manuel dans un vrai navigateur ; les tests Playwright échouent aussi sur toute erreur de console, sauf les 422 et 404 qu'ils provoquent exprès |

Le fonctionnement hors ligne est vérifié en coupant internet après l'installation. Les commandes sont à essayer sous Mac, Linux et Windows ; tout système non essayé sera signalé dans `docs/STATUS.md`.
