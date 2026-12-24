# Plan : le MVP d'Accountable

Ce plan dit comment construire ce que décrit `docs/spec.md`, pour atteindre les huit critères de réussite de `docs/intent.md`. Les renvois comme (2.4) désignent les sections de la spécification.

---

## 1. Fichiers modifiés

Aucun code n'existe encore : presque tous les fichiers sont à créer. Le découpage dans les dossiers peut évoluer pendant la construction, pas les dossiers eux-mêmes, fixés par la spécification (2.3).

### Fichiers existants

| Fichier | Changement |
|---|---|
| `docs/STATUS.md` | Mis à jour à chaque phase ; à la fin : prérequis, commandes, emplacement des données, systèmes non essayés |
| `.gitignore` | Ajout de `data/` |

`README.md`, `docs/intent.md`, `docs/spec.md`, `docs/TECH_STACK.md` et `docs/mockups/` ne changent pas pendant la construction.

### Racine et commandes

| Fichier | Rôle |
|---|---|
| `package.json`, `package-lock.json` | Commandes `dev`, `test` et `seed` ; `frontend/` en espace de travail npm ; concurrently, Playwright, axe et openapi-typescript |
| `pyproject.toml`, `uv.lock` | Python 3.12, FastAPI, SQLAlchemy, pytest |
| `playwright.config.ts` | Chrome installé, ports et base réservés aux tests |
| `scripts/setup.mjs` | Vérifie Node.js et uv, installe ce qui manque. N'utilise que les modules fournis par Node.js |
| `scripts/dev.mjs` | Vérifie les ports, puis lance les deux serveurs |
| `scripts/test.mjs` | Contrôle les types de l'API, puis lance pytest, Vitest et Playwright ; échoue si l'un d'eux échoue |
| `scripts/api-types.mjs` | Génère les types du frontend avec openapi-typescript ; avec `--check`, échoue s'ils ne sont plus à jour |
| `scripts/seed.mjs` | Lance la réinitialisation et transmet `--yes` |

### Backend

| Fichier | Rôle |
|---|---|
| `backend/app/main.py` | Application, démarrage, sécurité locale, format des erreurs |
| `backend/app/config.py` | Chemin de la base et ports, modifiables par variables d'environnement |
| `backend/app/clock.py` | « Aujourd'hui » et « maintenant », seule source de date |
| `backend/app/db.py`, `schema.py` | Connexion, `PRAGMA foreign_keys=ON`, quatre tables et leurs contraintes |
| `backend/app/stages.py` | Étapes, ordre, probabilités, noms français |
| `backend/app/validation.py` | Modèles Pydantic et messages en français |
| `backend/app/responses.py` | Modèles des réponses (2.5), dont sont tirés les types du frontend |
| `backend/app/deal_rules.py` | Changement d'étape et places dans les colonnes. Seul endroit où ces règles existent : la création, la modification et le déplacement passent par lui. Ne connaît pas l'API |
| `backend/app/organizations.py`, `contacts.py`, `deals.py`, `activities.py`, `dashboard.py` | Un module par sujet : requêtes et adresses de l'API |
| `backend/app/export_schema.py` | Écrit le schéma OpenAPI sans démarrer le serveur |
| `backend/app/sample_data.py`, `seed.py` | Données d'exemple ; création et réinitialisation de la base |
| `backend/tests/` | Tests pytest (section 4) |

### Frontend

| Fichier | Rôle |
|---|---|
| `frontend/package.json`, `vite.config.ts`, `tsconfig.json`, `index.html` | Configuration, relais de `/api`, page en français |
| `frontend/src/main.tsx`, `App.tsx` | Démarrage, adresses, barre latérale |
| `frontend/src/styles/` | Variables de la charte, polices, styles communs |
| `frontend/src/api/schema.d.ts` | Types générés à partir du backend, jamais modifiés à la main |
| `frontend/src/api/client.ts`, `queries.ts` | Appels à l'API et erreurs ; requêtes TanStack Query et rechargement après modification |
| `frontend/src/lib/` | Formats français, recherche sans accents, tri, étapes |
| `frontend/src/components/` | Composants communs : `DataTable`, `FormDialog`, champs, `DeleteDialog`, états d'écran, étiquettes d'étape et de retard |
| `frontend/src/activities/` | `Timeline` et `ActivityForm`, communs aux contacts et aux affaires |
| `frontend/src/organizations/` | Tableau, page et formulaire |
| `frontend/src/contacts/` | Tableau avec filtre, page et formulaire |
| `frontend/src/deals/` | Tableau et page ; `DealForm`, qui gère l'étape, la probabilité, la date et le choix du contact, et sert aussi au pipeline |
| `frontend/src/pipeline/` | `PipelineBoard`, `PipelineColumn`, `DealCard` ; `board.ts` pour le déplacement local et les totaux, sans affichage ; `useMoveDeal.ts` pour l'enregistrement et le retour en arrière |
| `frontend/src/dashboard/` | Page, `KeyFigures`, `RevenueLineChart`, `WonDealsBarChart`, `Funnel`, `FollowUps`, `RecentActivity` |
| `frontend/src/**/*.test.ts(x)` | Tests Vitest, à côté du code testé |

### Tests de bout en bout

| Fichier | Rôle |
|---|---|
| `e2e/fixtures.ts` | Remet les données d'exemple avant chaque test ; fait échouer sur toute erreur de console inattendue |
| `e2e/*.spec.ts` | Un fichier par parcours (section 4) |

---

## 2. Ordre des travaux

Neuf phases, dans cet ordre. Chacune écrit ses tests en même temps que son code et se termine sur une application qui fonctionne. On ne passe à la suivante que si sa condition de fin est remplie, si `npm test` réussit et si `docs/STATUS.md` est à jour. C'est aussi le bon moment pour faire un commit.

### Phase 1 : le socle

But : une page vide mais réelle, de la commande au navigateur.

1. Créer la racine, `backend/` et `frontend/`, avec une adresse `/api/health` et une page qui l'appelle.
2. Écrire les scripts d'installation, de lancement et de test, avec leurs messages en français (uv absent, Node.js trop ancien, port occupé).
3. Mettre en place la sécurité locale (2.5) : écoute sur `127.0.0.1`, noms d'hôte, JSON obligatoire en écriture.
4. Mettre en place pytest, Vitest et Playwright, avec un test chacun, des ports et une base à part.

**Fin :** depuis une copie neuve du dépôt, `npm run dev` affiche la page et `npm test` réussit.

### Phase 2 : la base, les organisations et les contacts

But : fixer la forme du backend sur les deux types d'enregistrement les plus simples.

1. Les quatre tables et leurs contraintes (2.4), `clock.py` et `stages.py`.
2. Validation et messages (1.1), au format d'erreur prévu (2.5).
3. Organisations et contacts : lecture, création, modification, suppression, nombres d'enregistrements liés.
4. Modèles de réponse (2.5), génération des types du frontend et contrôle qu'ils sont à jour.

**Fin :** `test_validation.py`, `test_organizations.py` et `test_contacts.py` réussissent, sauf le test de la chronologie réunie d'un contact, écrit en phase 3. Les tests insèrent directement dans la base les affaires et les activités dont ils ont besoin. `npm test` échoue si les types générés ne sont plus à jour.

### Phase 3 : les affaires, les activités et les données d'exemple

But : le reste des règles métier, sans écran.

1. `deal_rules.py` et ses tests, avant toute adresse de l'API : changement d'étape, date de conclusion, `lost_from_stage`, places dans les colonnes.
2. API des affaires, déplacement compris.
3. Activités et relances ; chronologie réunie d'un contact.
4. Données d'exemple (2.8), création de la base au premier démarrage, `npm run seed`.

**Fin :** tous les tests pytest de la section 4 réussissent, sauf ceux du tableau de bord. Les modifications survivent à un redémarrage du backend.

### Phase 4 : l'interface commune et les organisations

But : fixer les composants partagés sur la section la plus simple.

1. Charte en variables CSS, polices locales, barre latérale et adresses, selon la maquette 1.
2. Composants communs : tableau avec recherche et tri, fenêtre de formulaire, erreurs près des champs, confirmation de suppression, états de chargement, vide, introuvable et serveur injoignable.
3. Tableau et page des organisations.
4. `quality.spec.ts` : accessibilité, rapidité, débordements, clavier et absence de requête vers internet. Chaque phase suivante y ajoute ses écrans.

**Fin :** le parcours complet d'une organisation et `quality.spec.ts` passent dans Playwright. L'écran a été comparé à la maquette et à la charte.

### Phase 5 : les contacts et les affaires

But : les deux autres tableaux, avec les composants de la phase 4.

1. Contacts : tableau, filtre par statut, formulaire, page.
2. Affaires : tableau, retard, page, formulaire avec changement d'étape et choix du contact (1.5).
3. Message « Modifier la date » quand une affaire est rouverte.

**Fin :** les critères 2 et 3 de l'intention sont couverts de bout en bout.

### Phase 6 : les activités et les chronologies

1. Chronologie commune aux pages d'un contact et d'une affaire, changements d'étape compris.
2. Ajout, modification et suppression d'une activité ; date de relance ; marquer comme faite et annuler.
3. Sur la page d'un contact, activités de ses affaires avec le nom de l'affaire.

**Fin :** le critère 5 est couvert, sauf la partie visible sur le tableau de bord.

### Phase 7 : le pipeline

1. Six colonnes, cartes, totaux des colonnes et du tableau.
2. Glisser-déposer à la souris et au clavier, y compris vers une colonne vide.
3. Mise à jour immédiate, puis retour en arrière avec un message si l'enregistrement échoue.
4. Ajout d'une affaire depuis une colonne.

**Fin :** le critère 4 est couvert, avec vérification de l'ordre après rafraîchissement.

### Phase 8 : le tableau de bord

Il vient en dernier car il s'appuie sur toutes les autres sections.

1. Calculs du backend (1.2), testés avec des données aux résultats connus.
2. Chiffres clés, courbe, barres et entonnoir.
3. Relances, avec la case « faite » et « Tout afficher », puis activité récente.

**Fin :** le critère 6 est couvert. L'écran a été comparé à la maquette.

### Phase 9 : la vérification finale

1. Revue de chaque écran à 1280 px et 1024 px : charte, français, contrastes, clavier.
2. Dernière mesure du temps d'affichage de chaque écran et corrections.
3. Essai hors ligne, essai depuis une copie neuve, puis parcours manuel complet (section 4).
4. Mise à jour finale de `docs/STATUS.md`.

**Fin :** les huit critères de l'intention ont chacun leur preuve.

---

## 3. Risques

### Points tranchés

Ces trois points ont été validés le 23/12/2026 et reportés dans `docs/spec.md` (décisions 6, 9 et 10).

| Point | Décision |
|---|---|
| **Erreurs de console.** Chrome écrit lui-même une erreur dans la console à chaque réponse 422 ou 404. Une saisie refusée par le backend en produit donc une, alors que l'intention n'en voulait aucune ; son critère 8 admet désormais cette exception. | Garder la validation dans le backend. Les tests acceptent uniquement les 422 et 404 qu'ils provoquent exprès ; toute autre erreur les fait échouer. |
| **Format de la valeur.** La base stocke des centimes, mais le backend doit valider ce que l'utilisateur a tapé, comme « 1 234,56 ». | Le formulaire envoie le texte dans `value`. Le backend le vérifie et le convertit ; ses réponses contiennent `value_cents`. |
| **Affaire rouverte.** Elle garde son ancienne date de conclusion (décision 6). Si cette date est passée, l'affaire apparaît aussitôt « En retard ». | L'accepter : le message « Modifier la date » permet de corriger tout de suite. |

### Risques techniques

| Risque | Conséquence | Parade | Phase |
|---|---|---|---|
| Lancement différent sous Windows (`npm.cmd`, arrêt des processus) | La commande unique échoue | Scripts Node.js sans syntaxe propre à un shell ; essai réel si une machine est disponible, sinon mention dans `docs/STATUS.md` | 1, 9 |
| `npm run dev` cherche internet après l'installation | Inutilisable hors ligne | N'installer que si les fichiers de verrouillage ont changé ; lancer uv sans synchronisation | 1, 9 |
| Les tests touchent aux vraies données | Perte de données | Base de test imposée par variable d'environnement ; les tests refusent de démarrer si elle désigne `data/accountable.db` | 1 |
| Création de la base interrompue | Base vide ou incomplète, jamais remplie ensuite | Créer et remplir un fichier temporaire, puis le renommer | 3 |
| Réinitialisation pendant que l'application tourne | Fichier verrouillé sous Windows | Vider et remplir les tables dans une seule transaction, sans supprimer le fichier | 3 |
| Places des cartes incohérentes après un déplacement ou une suppression | Une carte change de place après rafraîchissement | Renuméroter les colonnes touchées dans la même transaction ; vérifier après chaque test que les places vont de 0 à n-1 | 3 |
| Dates d'exemple fausses en début de mois (vente « ce mois-ci » dans le futur) | Données refusées ou graphiques vides | Borner les dates à aujourd'hui ; tester un 1er, un 31, un 29 février et un 1er janvier | 3 |
| Règles d'étape présentes des deux côtés, car le formulaire affiche la probabilité avant l'enregistrement | Écart entre l'écran et la base | Une seule table d'étapes par côté ; un test de bout en bout compare les six étapes | 5 |
| Valeur d'affaire démesurée | Erreur du serveur au lieu d'un message clair | Maximum de 999 999 999,99 € (1.1), vérifié par l'API et par la base | 2 |
| Réponses de l'API et types du frontend qui s'écartent | Champs manquants à l'écran | Types générés, contrôlés par `npm test` | 2 |
| Espaces insécables du format français | Tests fragiles, caractère absent de JetBrains Mono | Une seule fonction de format et une seule aide de comparaison dans les tests ; contrôle visuel | 4 |
| Valeurs vides mal triées par TanStack Table | Elles passent en tête du tri décroissant | Les convertir en `undefined` et demander leur placement en dernier | 4 |
| Glisser-déposer : clic pris pour un déplacement, colonne vide, déplacements rapides | Carte mal placée ou totaux faux | Distance minimale avant déplacement, zone de dépôt par colonne, enregistrements traités l'un après l'autre | 7 |
| Rechargement automatique pendant un déplacement (fenêtre redevenue active, autre modification) | La carte revient un instant à son ancienne place | Annuler les rechargements en cours au dépôt, les suspendre jusqu'à la dernière réponse du serveur, puis recharger une seule fois | 7 |
| Tests de glisser-déposer instables | On cesse de croire aux tests | Mouvements de souris par étapes, attente de la réponse du serveur, aucune pause fixe | 7 |
| Premier affichage lent, car Vite prépare les modules à la demande | Plus d'une seconde | Préparation des modules au démarrage ; mesure sur chaque écran dès sa création | 4 à 9 |
| Graphiques conformes mais ternes, alors que l'intention demande un tableau de bord superbe | Critère 7 manqué | Comparer à la maquette dès la phase 8, avec votre avis avant la phase 9 | 8 |

Les risques déjà acceptés dans la spécification restent valables : pas de sauvegarde, pas de migration, pas de connexion.

---

## 4. Preuves

`npm test` vérifie d'abord que les types générés correspondent au backend, puis lance les trois séries ci-dessous. Chaque test porte sur une règle de la spécification.

### Tests unitaires du backend (pytest)

Ils utilisent une base temporaire et une date fixe.

| Fichier | Ce qui est vérifié |
|---|---|
| `test_validation.py` | Chaque règle du tableau 1.1 et son message exact ; nom fait d'espaces ; 200 et 201 caractères ; `https://` ajouté ; valeur avec virgule ou point, à trois décimales, négative, égale au maximum et juste au-dessus ; probabilité à -1, 0, 100, 101 et décimale |
| `test_organizations.py` | Création, lecture, modification partielle, suppression ; contacts et affaires conservés sans organisation ; nombres de liens exacts |
| `test_contacts.py` | Mêmes opérations ; affaires conservées sans contact principal ; activités du contact supprimées, celles de ses affaires conservées ; chronologie réunie dans le bon ordre |
| `test_deal_rules.py` | Les règles seules, sans API : chaque passage d'une étape à une autre, avec sa probabilité, sa date et `lost_from_stage` (2.4) ; calcul des places |
| `test_deals.py` | Probabilité par étape ; probabilité saisie conservée jusqu'au changement d'étape ; date du jour à la conclusion ; date future ou absente refusée pour une affaire conclue ; réouverture ; création directe à chaque étape, sans entrée dans la chronologie ; règle du retard hier, aujourd'hui et demain |
| `test_deal_moves.py` | Déplacement en haut, au milieu, en bas, vers une colonne vide, dans la même colonne, position trop grande ; places sans trou ni doublon ; texte « Passée de … à … » ; aucune entrée si l'étape ne change pas ; même résultat par le formulaire et par le déplacement ; rien d'enregistré si une partie échoue |
| `test_activities.py` | Rattachement à un contact ou à une affaire, jamais aux deux ; relance facultative ; « faite » retirée avec la date ; changements d'étape non modifiables ni supprimables |
| `test_dashboard.py` | Contenu de la réponse (2.5) ; six mois, dont ceux à 0 et le passage d'une année à l'autre ; pipeline ouvert et chiffre attendu calculés à la main ; entonnoir avec affaires ouvertes, gagnées, perdues et hors période ; relances triées et en retard ; dix dernières activités passées |
| `test_sample_data.py` | Nombres exacts (2.8) ; toutes les étapes, statuts et types présents ; deux affaires en retard ; données valides pour chaque date délicate |
| `test_database.py` | Contraintes et liens actifs ; données conservées après réouverture ; base vidée qui reste vide ; réinitialisation, avec confirmation et `--yes` |
| `test_api_security.py` | Hôte inconnu refusé ; autre site non autorisé ; écriture qui n'est pas en JSON refusée ; codes 201, 204, 404 et 422 |

### Tests unitaires du frontend (Vitest)

| Sujet | Ce qui est vérifié |
|---|---|
| Formats | Montants, pourcentages, dates et heures en français |
| Recherche | Majuscules, accents, champs vides, aucun résultat |
| Tri | Croissant puis décroissant ; vides en dernier dans les deux sens ; ordre métier des étapes et des statuts |
| Totaux du pipeline | Total et chiffre attendu par colonne et pour le tableau ; affaires conclues exclues du total général ; recalcul après déplacement ; même arrondi que le backend |
| Déplacement local | Nouvel ordre des cartes, retour à l'état précédent |
| Formulaires | Erreurs du serveur près du bon champ ; saisie conservée ; probabilité verrouillée si l'affaire est conclue ; contacts de l'organisation en premier ; organisation remplie par le contact |
| Suppression | Phrases exactes au singulier, au pluriel et sans enregistrement lié |
| Filtre des contacts | Chaque statut, et combinaison avec la recherche |
| États | Chargement, vide, introuvable, serveur injoignable |

### Tests de bout en bout (Playwright)

Ils tournent dans Chrome, sur l'application entière, et échouent sur toute erreur de console inattendue.

| Fichier | Parcours | Critère |
|---|---|---|
| `startup.spec.ts` | Arrivée sur le tableau de bord ; données d'exemple dans les cinq sections ; bouton Retour ; adresse inconnue | 1 |
| `organizations.spec.ts` | Ajouter, rechercher, trier, modifier, supprimer ; contacts et affaires détachés ; rafraîchissement après chaque étape | 2, 3 |
| `contacts.spec.ts` | Même parcours ; filtre par statut ; e-mail invalide refusé puis corrigé ; liens vers l'organisation et les affaires | 2, 3 |
| `deals.spec.ts` | Même parcours ; changement d'étape dans le formulaire pour les six étapes ; affaire gagnée puis rouverte ; retard visible | 2, 3, 4 |
| `persistence.spec.ts` | Modifications présentes après redémarrage du backend ; réinitialisation qui restaure les données d'exemple | 2 |
| `pipeline.spec.ts` | Glisser vers une autre colonne, vers une colonne vide et dans sa colonne, à la souris et au clavier ; totaux changés avant la réponse du serveur ; ordre conservé après rafraîchissement ; étape, probabilité et date visibles dans la liste des affaires ; ajout dans une colonne ; retour en arrière si le serveur échoue ; carte stable si un rechargement survient pendant l'enregistrement | 4 |
| `activities.spec.ts` | Note, appel et e-mail sur un contact et une affaire ; ordre de la chronologie ; entrée automatique après un changement d'étape ; modifier et supprimer ; relance faite puis annulée | 5 |
| `dashboard.spec.ts` | Chiffres, courbe, barres et entonnoir mis à jour après une vente ; relance à venir et en retard ; case « faite » ; activité récente | 5, 6 |
| `quality.spec.ts` | Chaque écran visible en moins d'une seconde ; aucune requête vers internet ; aucun débordement à 1280 px et 1024 px ; formulaires et menus utilisables au clavier ; contrôle axe de chaque écran et d'une fenêtre ouverte, contrastes compris | 7 |

### Vérifications manuelles

Réussir les tests ne suffit pas (critère 8). Avant de déclarer le MVP terminé :

1. **Copie neuve :** suivre `docs/STATUS.md` à la lettre, dans un dossier vierge.
2. **Hors ligne :** couper internet, redémarrer l'application et ouvrir chaque écran.
3. **Apparence :** capturer chaque écran et le comparer à la maquette 1 et à la charte.
4. **Parcours d'un commercial :** dans un vrai navigateur, console ouverte, créer une organisation, un contact et une affaire, consigner un appel avec relance, faire avancer l'affaire jusqu'à Gagnée, contrôler le tableau de bord, puis modifier et supprimer chaque enregistrement.
5. **Systèmes :** essayer les trois commandes sous Linux, puis sous Mac et Windows si possible. Noter dans `docs/STATUS.md` ce qui n'a pas été essayé.
