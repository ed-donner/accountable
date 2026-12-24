Ce projet utilisera la pile technique générale suivante :

1. Node.js 26, la version LTS actuelle (la 24 ou une version ultérieure fonctionne) / TypeScript pour le frontend, avec React et Vite, dans `frontend/`
2. Python 3.12 pour le backend avec uv, avec FastAPI, dans `backend/`, avec `pyproject.toml` et `uv.lock` à la racine du dépôt

Le frontend obtient ses données de l'API JSON du backend. Le backend conserve les données dans un fichier de base de données SQLite local, avec SQLAlchemy Core et sans SQL brut, et le remplit avec les données d'exemple quand la base est nouvelle.

Préférez les bibliothèques populaires et bien maintenues au code sur mesure, par exemple pour les tableaux de données, les graphiques et le pipeline en glisser-déposer. Ne refaites pas à la main ce qu'une bibliothèque mature fait bien.

Pour l'instant, l'application tourne en local. Plus tard, Supabase fournira la connexion et la base de données, et l'application sera déployée sur Render.

Les commandes sont des scripts npm dans un `package.json` à la racine du dépôt, avec `frontend/` comme espace de travail npm, pour qu'elles fonctionnent de la même façon sous Mac, Linux et Windows :

- `npm run dev` compile le frontend, puis le démarre en même temps que le backend
- `npm run dev:live` fait de même avec le serveur de développement de Vite, qui recharge la page à chaque changement du code
- `npm test` lance tous les tests et échoue si l'un d'eux échoue
- `npm run check` lance tous les contrôles, dont `npm test` ; `npm run check:quick` fait de même sans les tests de bout en bout
- `npm run format` corrige le formatage
- `npm run seed` réinitialise la base de données aux données d'exemple

`docs/STATUS.md` dit comment lancer l'application. `README.md` est le guide du cours lui-même : laissez-le tel quel.

Les tests couvriront :

1. Les tests unitaires du frontend, avec Vitest
2. Les tests unitaires du backend, avec pytest
3. Les tests de bout en bout de toute l'application dans un navigateur, dans `e2e/`, avec Playwright Test (`@playwright/test`) et le Google Chrome installé. Ils démarrent eux-mêmes l'application : `npm test` n'a donc besoin de rien d'autre en cours d'exécution.

Les contrôles de code utilisent Prettier et ESLint pour le frontend, ruff et ty pour le backend, et gitleaks pour les secrets. lefthook les lance avant chaque commit, sans les tests. GitHub Actions lance `npm run check` à chaque push.

Les tests utilisent leur propre base de données : les lancer ne modifie donc jamais vos données.
