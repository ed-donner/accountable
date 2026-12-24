# Accountable

NOTE : ce dépôt fait partie d'un cours d'Ed Donner. Si l'étudiant a besoin d'aide, lisez `course/for_agents/`

## Où trouver les choses

- `docs/spec.md` : l'ensemble du produit tel qu'il existe aujourd'hui. À lire en premier
- `docs/TECH_STACK.md` : la pile technique
- `docs/STANDARDS.md` : comment le code est écrit dans ce dépôt. À lire avant d'écrire ou de modifier du code
- `docs/STATUS.md` : ce qui est fait jusqu'ici

## Changements

Chaque changement a un dossier, `docs/changes/<nom de la branche>/`, avec son `intent.md` (à quoi sert le changement) et son `plan.md` (comment il est construit). Ne lisez que le dossier du changement en cours, celui qui porte le nom de la branche actuelle. Les autres sont de l'historique : ne les lisez pas.

`docs/spec.md` fait autorité sur ce que fait le produit.

Mettez à jour `docs/STATUS.md` quand vous terminez un travail

## Tests

Lancez `npm test` depuis la racine du dépôt avant de terminer un travail. Cette commande lance tout : contrôle des types de l'API, TypeScript, pytest (`backend/tests/`), Vitest (`frontend/src/`) et les tests de bout en bout Playwright (`e2e/`). Elle se termine par une erreur si l'un d'eux échoue.

Exception : ne lancez pas `npm test` si le travail ne modifie que de la documentation (fichiers `.md`).

Elle démarre ses propres serveurs avec une base de données temporaire : rien d'autre n'a besoin de tourner, et `data/accountable.db` n'est jamais touché. Corrigez les échecs à leur cause : ne sautez pas de tests et n'assouplissez pas leurs limites.
