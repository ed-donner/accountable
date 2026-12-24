# Spécification d'Accountable

Ce document décrit Accountable tel qu'il existe aujourd'hui : le problème auquel il répond, ce qu'il fait (partie 1) et comment il est conçu (partie 2). C'est la référence du produit. Tout changement du produit le met à jour, et le code ne fait rien qui n'y soit décrit.

La pile technique est détaillée dans `docs/TECH_STACK.md`, et la charte graphique dans la compétence `brand` (`.claude/skills/brand/SKILL.md`). Des commentaires du code renvoient aux numéros de section de ce document : ne les changez pas.

## Problème

Une petite entreprise suit ses clients et ses ventes dans des tableurs, des boîtes mail et la tête des gens. Personne ne peut voir d'un coup d'œil avec quelles entreprises nous travaillons, qui sont nos contacts, ce qu'il y a dans le pipeline commercial, ce qui s'est passé en dernier avec un client ou ce qu'il faut faire ensuite.

## Produit

Accountable est un CRM commercial complet pour une seule personne, un commercial qui l'utilise tous les jours sur son propre ordinateur. Il doit paraître soigné, moderne et professionnel, et être un plaisir à utiliser. Il est appelé à devenir un système de gestion d'entreprise complet, ERP compris, et à accueillir le reste de l'équipe commerciale.

Il gère quatre types d'enregistrement :

- **Organisation :** une entreprise avec laquelle nous travaillons. Elle a plusieurs contacts et plusieurs affaires.
- **Contact :** une personne avec qui nous traitons. Un prospect est un contact ayant le statut Prospect ; il n'y a pas de liste de prospects séparée.
- **Affaire :** une vente potentielle, avec son étape, sa valeur et sa probabilité de conclusion.
- **Activité :** une note, un appel ou un e-mail lié à un contact ou à une affaire, avec une relance facultative.

### Hors du produit

- Connexion, comptes utilisateurs, partage des données entre plusieurs personnes, historique de qui a fait quoi.
- Accès depuis un autre ordinateur que celui où il tourne.
- Mode sombre, mise en page pour téléphones.
- Fonctionnalités d'IA.
- Intégrations e-mail, agenda ou téléphone.
- Devises autres que l'euro, interface dans une autre langue que le français.
- Rapports au-delà du tableau de bord.
- Étiquettes, champs personnalisés, modification des étapes du pipeline.
- Import ou export de données.

### Limites connues

- **Pas de sauvegarde.** Les données tiennent dans un seul fichier, `data/accountable.db`, sur un seul ordinateur.
- **Pas de migration de la base.** L'application crée ses tables, mais ne sait pas les faire évoluer. Il faudra un outil comme Alembic avant la première version qui change le schéma.
- **Pas de connexion.** Toute personne ayant accès à la session de l'ordinateur voit les données. L'application n'écoute que sur cet ordinateur.

---

## 1. Exigences

### 1.1 Règles communes

**Navigation.** Cinq sections : Tableau de bord, Organisations, Contacts, Affaires, Pipeline. La section active est visible. Chaque page a sa propre adresse, et le bouton Retour du navigateur fonctionne. Le titre de l'onglet nomme la page. Une adresse inconnue affiche « Cette page n'existe pas. » avec un lien vers le tableau de bord.

**Tableaux** (Organisations, Contacts, Affaires).

- Un champ de recherche filtre pendant la frappe, sans tenir compte des majuscules ni des accents. Chaque mot tapé doit se trouver dans l'un des champs cherchés.
- Un clic sur un en-tête trie par ordre croissant, puis décroissant. Une flèche indique le tri. Les valeurs vides sont toujours en dernier. Les étapes et les statuts suivent leur ordre métier, pas l'ordre alphabétique.
- Un bouton ajoute un enregistrement. Chaque ligne propose Modifier et Supprimer. Un clic sur le nom ouvre la page de l'enregistrement.
- Le nombre de résultats est affiché. Tous les enregistrements sont sur une seule page, sans pagination.

**Formulaires.** L'ajout et la modification s'ouvrent dans une fenêtre. En cas d'erreur, la fenêtre reste ouverte, la saisie est conservée et chaque message apparaît à côté de son champ.

- Un clic à côté de la fenêtre ne la ferme pas. Elle ne se ferme pas non plus pendant un enregistrement ou une suppression, pour qu'un échec y soit toujours signalé.
- Une modification n'envoie que les champs changés depuis l'ouverture du formulaire, pour ne pas écraser les autres.
- Un message temporaire confirme chaque ajout, modification ou suppression.
- Seuls sont obligatoires le nom d'un enregistrement, la description et la date d'une activité, et la date de conclusion d'une affaire conclue.

| Saisie | Règle | Message |
|---|---|---|
| Nom | Obligatoire, espaces de début et de fin retirés | « Saisissez un nom. » |
| Nom trop long | 200 caractères au plus | « Le nom ne peut pas dépasser 200 caractères. » |
| E-mail | Vide ou au bon format | « Saisissez un e-mail valide, par exemple nom@entreprise.fr. » |
| Site web | Vide ou adresse `http` ou `https` ; `https://` est ajouté s'il manque | « Saisissez une adresse web valide. » |
| Valeur | Positive ou nulle, 0 € si le champ est vide, deux décimales au plus, virgule ou point acceptés | « La valeur doit être positive ou nulle. » |
| Valeur trop grande | 999 999 999,99 € au plus | « La valeur ne peut pas dépasser 999 999 999,99 €. » |
| Probabilité | Nombre entier de 0 à 100 | « La probabilité doit être comprise entre 0 et 100. » |
| Date de conclusion | Obligatoire et pas dans le futur pour une affaire Gagnée ou Perdue | « Indiquez une date de conclusion, au plus tard aujourd'hui. » |
| Description d'activité | Obligatoire | « Saisissez une description. » |
| Date d'une activité | Obligatoire, maintenant par défaut | « Indiquez la date et l'heure. » |
| Autre date | Vide ou complète | « Indiquez une date valide. » |

**Suppression.** Une fenêtre nomme l'enregistrement et annonce les conséquences, avec les nombres réels :

| Suppression | Conséquence annoncée et appliquée |
|---|---|
| Organisation | « Ses 3 contacts et 2 affaires seront conservés, sans organisation. » |
| Contact | « Ses 2 affaires seront conservées, sans contact principal. Ses 4 activités seront supprimées. » |
| Affaire | « Ses 5 activités seront supprimées. » Le nombre comprend les changements d'étape. |
| Activité | « Cette activité sera supprimée. » |

Sans enregistrement lié, la fenêtre indique « Aucun autre enregistrement n'est concerné. »

**Formats.** Montants : 1 234,56 €. Dates : 22/12/2026. Heures : 14:30. Les graphiques et les totaux sont arrondis à l'euro. Les champs de date sont ceux du navigateur et suivent sa langue.

**États.** Chaque écran prévoit le chargement, l'absence de données (avec un bouton d'ajout si utile), une recherche sans résultat, un enregistrement introuvable et un serveur injoignable. Une modification qui échoue est signalée et n'est jamais affichée comme enregistrée.

### 1.2 Tableau de bord

C'est la page d'accueil. Un bouton « Nouvelle affaire » ouvre le formulaire. La période des graphiques couvre le mois en cours et les cinq précédents.

| Élément | Contenu |
|---|---|
| Quatre chiffres clés | Chiffre d'affaires gagné ce mois-ci ; affaires gagnées ce mois-ci ; valeur du pipeline ouvert ; chiffre d'affaires attendu |
| Graphique en courbes | Chiffre d'affaires gagné par mois |
| Graphique en barres | Nombre d'affaires gagnées par mois |
| Entonnoir | Valeur ayant atteint chaque étape, de Nouvelle à Gagnée, et sa part de la première |
| Relances | Toutes les relances non faites, par date, donc en retard d'abord, avec le nombre en retard. Une case les marque comme faites. Au-delà de huit, un bouton « Tout afficher » |
| Activité récente | Les dix dernières activités passées, changements d'étape compris, avec un lien vers le contact ou l'affaire |

**Calculs**

- *Gagné par mois :* affaires à l'étape Gagnée, classées selon le mois de leur date de conclusion. Un mois sans vente affiche 0.
- *Pipeline ouvert :* somme des valeurs des affaires Nouvelle, Qualifiée, Proposition et Négociation.
- *Chiffre d'affaires attendu :* somme de valeur × probabilité pour ces mêmes affaires.
- *Entonnoir :* une affaire compte pour son étape et toutes les précédentes. Une affaire Gagnée compte partout. Une affaire Perdue compte jusqu'à l'étape d'où elle a été perdue. Sont prises en compte les affaires ouvertes et celles conclues pendant la période.

### 1.3 Organisations

- **Champs :** nom, site web, secteur d'activité, notes.
- **Tableau :** nom, secteur, site web, nombre de contacts, valeur des affaires ouvertes. Recherche sur le nom, le secteur et le site web. Tri initial par nom.
- **Page :** les champs, la liste des contacts et la liste des affaires, avec des liens. Un bouton ajoute un contact ou une affaire, l'organisation déjà choisie.

### 1.4 Contacts

- **Champs :** nom, e-mail, téléphone, intitulé de poste, organisation, statut (Prospect par défaut, Qualifié ou Client).
- **Tableau :** nom, organisation, poste, e-mail, téléphone, statut. Recherche sur le nom, l'organisation, le poste, l'e-mail et le téléphone. Tri initial par nom.
- **Filtre :** Tous, Prospects, Qualifiés, Clients. Il se combine avec la recherche.
- **Page :** les champs, l'organisation, les affaires dont il est le contact principal, et la chronologie. Celle-ci réunit ses activités et celles de ces affaires, avec le nom de l'affaire. Un bouton ajoute une affaire, le contact et son organisation déjà choisis.

### 1.5 Affaires

- **Champs :** nom, organisation, contact principal, étape, valeur, probabilité, date de conclusion. La date s'appelle « Conclusion prévue » pour une affaire ouverte et « Conclue le » pour une affaire conclue.
- **Tableau :** nom, organisation, étape, valeur, probabilité, date de conclusion. Recherche sur le nom, l'organisation, le contact et l'étape. Tri initial par date de conclusion.
- **Page :** les champs, des liens vers l'organisation et le contact, et la chronologie.
- **Choix du contact :** les contacts de l'organisation choisie sont proposés en premier. Si l'organisation est vide, choisir un contact remplit la sienne. Le contact principal peut toutefois appartenir à une autre organisation que celle de l'affaire.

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

1. La probabilité devient celle de la nouvelle étape. Dans le formulaire, elle peut ensuite être corrigée avant d'enregistrer, sauf pour une affaire conclue. Une probabilité saisie à la main est conservée jusqu'au prochain changement d'étape.
2. Un passage à Gagnée ou Perdue fixe la date de conclusion à aujourd'hui. Elle reste modifiable, mais elle est obligatoire et ne peut pas être dans le futur, sinon l'affaire manquerait dans les graphiques.
3. Une entrée « Passée de Proposition à Négociation » s'ajoute à la chronologie.
4. Depuis le formulaire, l'affaire se place en haut de sa nouvelle colonne.
5. Une affaire rouverte garde sa date de conclusion, et un message propose « Modifier la date ». L'ancienne date prévue n'est pas mémorisée. Si la date gardée est passée, l'affaire s'affiche aussitôt « En retard ».

Une affaire créée directement à une étape prend la probabilité de cette étape et, si elle est conclue, la date du jour. Sa création n'ajoute aucune entrée à la chronologie.

**Retard.** Une affaire est en retard à partir du lendemain de sa date prévue. Une affaire ouverte sans date n'est jamais en retard. Une affaire en retard porte l'indication « En retard », avec une icône, dans le tableau, sur sa page et sur sa carte.

### 1.6 Pipeline

- Six colonnes, dans l'ordre des étapes, chacune avec son nom, son nombre d'affaires, sa valeur totale et son chiffre d'affaires attendu.
- En haut, la valeur totale et le chiffre d'affaires attendu des affaires ouvertes seulement.
- Une carte montre le nom, l'organisation, la valeur, la probabilité, la date et, le cas échéant, le retard. Un clic ouvre l'affaire.
- Une carte se dépose n'importe où dans une colonne, même vide, et y reste après un rafraîchissement. La déplacer dans sa propre colonne ne change que sa place.
- Les totaux changent dès le dépôt. Si l'enregistrement échoue, la carte et les totaux reviennent à leur état précédent, avec un message.
- Un bouton dans chaque colonne ouvre le formulaire avec l'étape déjà choisie. La nouvelle affaire se place en haut de la colonne.
- Le déplacement est aussi possible au clavier, par la poignée de la carte : Espace pour la prendre et la déposer, les flèches pour la déplacer, Échap pour annuler. Les lecteurs d'écran l'annoncent.

### 1.7 Activités et relances

- **Champs :** type (Note, Appel ou E-mail), description, date et heure, date de relance facultative, faite ou non.
- Elles s'ajoutent depuis la page d'un contact ou d'une affaire, et se modifient ou se suppriment dans la chronologie.
- Une activité est rattachée à un contact ou à une affaire, jamais aux deux.
- Chaque changement d'étape d'une affaire crée une entrée automatique. Elle ne peut être ni modifiée ni supprimée, sauf avec son affaire.
- Une relance prévue aujourd'hui est à venir. Elle est en retard à partir du lendemain.
- La chronologie va de la plus récente à la plus ancienne.
- « Faite » n'existe que s'il y a une date de relance. Retirer la date retire aussi cette indication.
- Marquer une relance comme faite la retire du tableau de bord. Elle reste dans la chronologie, où l'on peut annuler ce choix.

### 1.8 Exigences générales

- L'interface est entièrement en français, en mode clair.
- Chaque écran s'affiche en moins d'une seconde avec les données d'exemple, du clic au contenu visible.
- Les données survivent au rafraîchissement et au redémarrage.
- Après l'installation, tout fonctionne sans internet, polices et icônes comprises.
- L'interface est conçue pour une largeur de 1280 px et plus, et reste utilisable à 1024 px. Le pipeline peut défiler horizontalement.
- Tout est utilisable au clavier, avec un focus visible. Une information n'est jamais donnée par la couleur seule. Le texte courant a un contraste d'au moins 4,5:1.
- Aucune erreur n'apparaît dans la console du navigateur, sauf les messages de Chrome pour une saisie refusée (422) ou un enregistrement introuvable (404).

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

Les variantes foncées servent aux petits textes et aux boutons, car le blanc sur Cerulean (3,96:1) et sur Raspberry (3,62:1) n'atteint pas 4,5:1. Ces variantes foncées dépassent 4,5:1 sur blanc et sur le fond de page.

**Étapes :** Nouvelle en Sea Green, Qualifiée en Marigold, Proposition en Coral, Négociation en Cerulean, Gagnée en Midnight avec une coche, Perdue en gris neutre. Le nom de l'étape est toujours écrit, et Raspberry est réservé aux alertes.

**Graphiques.** Les valeurs sont écrites sur les graphiques ou à côté, car plusieurs couleurs de la charte sont pâles sur blanc. La courbe utilise le Sea Green foncé.

**Surfaces.** Panneaux arrondis, sans contour. Pas de bordure sur un seul côté, pas de ligne en haut de page, pas de dégradé décoratif. Les lignes des tableaux se distinguent par l'espacement et le survol.

**Ton.** Français professionnel et simple, libellés courts, vouvoiement, sans jargon ni point d'exclamation. Les montants portent toujours le symbole €.

**Disposition.** Elle suit la maquette 1, « Repères » (`docs/mockups/maquette-1-reperes.html`). En cas d'écart, cette spécification l'emporte.

- *Navigation :* barre latérale à gauche avec les cinq sections, la section active en Sea Green.
- *Tableau de bord :* les quatre chiffres clés en haut, puis la courbe et les barres, puis l'entonnoir en barres horizontales, les relances et l'activité récente côte à côte.
- *Pipeline :* six colonnes neutres de même largeur, avec une pastille de couleur par étape, les totaux en tête de colonne et le bouton « Ajouter » en bas. Les colonnes neutres font ressortir les affaires en retard.

### 2.2 Architecture

```
Navigateur  →  Vite, port 5173 (React)  →  /api  →  FastAPI, port 8000  →  SQLite
```

- Vite sert l'interface compilée, ou le code en cours avec `npm run dev:live`.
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
scripts/                installation, lancement, tests, données d'exemple, types de l'API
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

- Le numéro d'un enregistrement supprimé n'est jamais réattribué : une ancienne adresse ne montre pas un autre enregistrement.
- La base vérifie les liens, les valeurs permises et les bornes, en plus de l'API.
- Supprimer une organisation ou un contact vide les liens correspondants. Supprimer un contact ou une affaire supprime ses activités.
- Une opération qui touche plusieurs lignes est enregistrée entièrement ou pas du tout. C'est le cas d'un déplacement, avec sa probabilité, sa date, son historique et les places des cartes. Les écritures se font l'une après l'autre.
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
| `GET` `/health` | Dire que le backend répond, pour le lancement |

- `PATCH` ne modifie que les champs envoyés. Si l'étape change sans probabilité envoyée, la probabilité habituelle s'applique ; de même pour la date du jour lors d'une conclusion.
- `position` est la place finale de la carte, une fois celle-ci retirée de son ancienne place. Une valeur trop grande la met en dernier.
- Les listes et les pages fournissent les nombres nécessaires aux messages de suppression.
- La valeur d'une affaire est envoyée dans `value`, sous forme de texte tel que saisi (« 1 234,56 »). Les réponses contiennent `value_cents`, un entier en centimes.
- Codes : 201 à la création, 204 à la suppression, 404 si l'enregistrement n'existe pas, 422 si la saisie est invalide, 403 pour une écriture venant d'un autre site, 415 si elle n'est pas en JSON.
- Un champ inconnu est refusé, de même qu'un lien vers un enregistrement qui n'existe plus.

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

Le backend est la seule source des règles de validation. Ses erreurs sont en français et le formulaire les place près des champs. Une erreur sans champ porte la clé `request` :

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
| `npm run api-types` | Régénère les types du frontend, après un changement de l'API |
| `npm run seed` | Demande de taper « oui », puis remet les données d'exemple. `npm run seed -- --yes` évite la question |

- **Prérequis :** Node.js 24 ou plus, et uv, qui installe Python 3.12. S'il manque uv ou si un port est occupé, un message en français dit quoi faire.
- **Internet** n'est nécessaire qu'à la première installation, puis quand les dépendances changent.
- **Réglages :** les variables `ACCOUNTABLE_WEB_PORT` (5173), `ACCOUNTABLE_API_PORT` (8000) et `ACCOUNTABLE_DB` (`data/accountable.db`) changent les ports et l'emplacement de la base.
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

| Exigence | Preuve |
|---|---|
| Démarrage | Essai depuis une copie neuve du dépôt ; test de l'arrivée sur le tableau de bord |
| Tableaux, saisie, suppression, persistance | pytest pour les règles ; Playwright pour les parcours, avec rafraîchissement et redémarrage du backend |
| Filtre et liens | Vitest et Playwright |
| Pipeline | pytest pour l'étape, la date et la place ; Playwright pour le glisser-déposer et les totaux |
| Chronologie et relances | pytest et Playwright |
| Chiffres du tableau de bord | pytest avec des données dont les résultats sont connus ; Playwright après une vente et une relance |
| Apparence et rapidité | Captures comparées à la maquette et à la charte ; temps d'affichage mesuré sur chaque écran |
| Parcours complet | Essai manuel dans un vrai navigateur ; les tests Playwright échouent aussi sur toute erreur de console, sauf les 422 et 404 qu'ils provoquent exprès |

Le fonctionnement hors ligne est vérifié en coupant internet après l'installation. Les commandes doivent fonctionner sous Mac, Linux et Windows ; `docs/STATUS.md` dit quels systèmes ont été essayés.
