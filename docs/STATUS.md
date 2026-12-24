# État d'avancement

Le produit décrit par `docs/spec.md` est construit. Le MVP est terminé ; son intention et son plan sont archivés dans `docs/changes/mvp/`.

## Lancer Accountable

**Prérequis :** [Node.js](https://nodejs.org) 24 ou plus, et [uv](https://docs.astral.sh/uv/getting-started/installation/), qui installe Python 3.12 lui-même. Google Chrome est nécessaire pour les tests seulement, et [gitleaks](https://github.com/gitleaks/gitleaks#installing) pour `npm run check` seulement.

| Commande | Effet |
|---|---|
| `npm run dev` | Installe ce qui manque, compile l'interface, démarre l'application et affiche l'adresse à ouvrir : http://127.0.0.1:5173 |
| `npm run dev:live` | Pour développer : comme `npm run dev`, mais la page suit chaque changement du code. L'affichage est plus lent |
| `npm test` | Lance tous les tests, unitaires et de bout en bout, et échoue si l'un d'eux échoue |
| `npm run check` | Lance tous les contrôles : formatage, règles de code, types, secrets, puis `npm test` |
| `npm run check:quick` | Comme `npm run check`, sans les tests de bout en bout |
| `npm run format` | Corrige le formatage |
| `npm run seed` | Demande de taper « oui », puis remet les données d'exemple. `npm run seed -- --yes` évite la question |
| `npm run api-types` | Régénère les types du frontend, après un changement de l'API |

Internet n'est nécessaire qu'à la première commande, puis quand les dépendances changent. L'application utilise les ports 5173 et 8000. Pour en changer : `ACCOUNTABLE_WEB_PORT` et `ACCOUNTABLE_API_PORT`.

## Données

Elles tiennent dans un seul fichier, `data/accountable.db`, hors de git. Il est créé avec les données d'exemple au premier démarrage. Il n'y a pas de sauvegarde automatique : copiez ce fichier, application arrêtée. Les tests utilisent des bases temporaires et n'y touchent jamais.

## Ce qui est fait

- **Backend** (`backend/`) : organisations, contacts, affaires, déplacements du pipeline, activités et relances, tableau de bord, données d'exemple, sécurité locale.
- **Frontend** (`frontend/`) : les cinq sections et les pages de chaque enregistrement, selon la maquette 1 et la charte.
- **Tests** : pytest, Vitest, puis Playwright dans Chrome, avec contrôle de l'accessibilité, de la rapidité, des débordements, des erreurs de console et des requêtes vers internet.
- **Contrôles** (`npm run check`) : Prettier, ESLint, ruff, ty, `tsc`, gitleaks, complexité de 15 au plus, et 80 % de couverture au moins par les tests unitaires de chaque côté.
- **Amélioration du harness** (`docs/IMPROVE.md`) : procédure à suivre à l'étape Deploy, avant la fusion.

## Hooks

- **Avant chaque commit** (`lefthook.yml`) : formate les fichiers indexés, puis lance le lint, les types et gitleaks, sans les tests. `npm ci` l'installe, donc `npm run dev` aussi quand les dépendances ont changé. Pour le remettre en place : `npx lefthook install`.
- **À la fin de chaque tour de Claude Code** (`.claude/hooks/check-on-stop.mjs`) : lance `npm run check:quick` et renvoie les échecs à l'agent, une seule fois par tour. S'il en reste ensuite, un message le signale.
- **Avant chaque modification par Claude Code** (`.claude/hooks/protect-env.mjs`) : refuse de toucher à `.env`. Pour les commandes shell, le filtre lit le texte de la commande : il arrête les écritures directes, pas un script qui écrirait dans `.env`.

Les deux derniers sont déclarés dans `.claude/settings.json` : les autres agents de code ne les lancent pas.

## CI

`.github/workflows/ci.yml` s'exécute sur GitHub à chaque push, sur toutes les branches. Le job `check` cherche d'abord des secrets dans tout l'historique avec gitleaks, puis lance `npm run check` avec le Chrome du runner. Si un test Playwright échoue, le rapport est à télécharger sur la page de l'exécution, sous le nom `playwright-report` : un dossier pour les parcours, un pour la qualité.

La version de gitleaks et son empreinte SHA-256 sont fixées dans ce fichier : changez-les ensemble.

## Vérifications manuelles

Faites le 23/12/2026 sous Linux (WSL2), Node.js 26 et Chrome 159 :

- démarrage depuis une copie neuve du dépôt, avec `npm run dev` seul ;
- redémarrage, puis parcours d'un commercial dans Chrome, dans un environnement coupé d'internet, sans erreur de console ;
- captures de chaque écran, comparées à la maquette 1 et à la charte, à 1440, 1280 et 1024 px.

**Non essayé :** Mac et Windows. Les scripts évitent toute syntaxe propre à un système, mais les trois commandes restent à y essayer.

## À savoir

- Une fenêtre ne se ferme pas pendant un enregistrement ou une suppression, pour qu'un échec y soit toujours signalé. Une modification n'envoie que les champs changés depuis l'ouverture du formulaire, même si la page derrière s'est rechargée.
- `npm run dev` et les tests de bout en bout servent l'interface compilée. En mode développement, le tableau de bord mettait 1 à 2 s à s'afficher, au-dessus de la limite d'une seconde. Après un changement du frontend, relancez `npm run dev`, ou utilisez `npm run dev:live`.
- Les champs de date sont ceux du navigateur : ils suivent la langue de Chrome. Dans un Chrome en anglais, la saisie s'affiche en mois/jour/année. Partout ailleurs, les dates sont au format français.
- ESLint reste en version 9 : `eslint-plugin-jsx-a11y` ne prend pas encore en charge la version 10.
- Pas de migration de la base : prévoir Alembic avant la première version qui change le schéma.
