# Instructions de la semaine 1, jour 4

Tous les prompts pour construire votre harness et implémenter la fonctionnalité du jour.

## Partie 1 : le harness

### Démarrer la branche

Depuis votre propre `main` :

```
git checkout main
git checkout -b harness
```

Ou pour repartir de ma version du jour 3. Ces commandes conservent votre propre travail sur une branche nommée `my-version` et déplacent votre `main` sur ma branche :

```
git branch my-version
git checkout --no-track -B main origin/week1day3-end
git checkout -b harness
```

Installez gitleaks une fois pour toutes.

Mac :

```
brew install gitleaks
```

Windows :

```
winget install -e --id Gitleaks.Gitleaks
```

### Le dépôt comme mémoire : réorganiser la documentation

```
Réorganise la documentation, pour qu'elle soit prête pour les changements à venir. Déplace docs/intent.md et docs/plan.md dans docs/changes/mvp/. Réécris docs/spec.md pour qu'il décrive l'ensemble du produit tel qu'il existe aujourd'hui, en y intégrant l'énoncé du problème qui figure dans l'intent et en retirant tout ce qui fait de l'intent le document qui fait autorité. Mets à jour AGENTS.md : spec.md est la première chose à lire, chaque changement a un dossier docs/changes/<nom de la branche>/ avec son intent.md et son plan.md, et seul le dossier du changement en cours est lu. Ajoute une ligne à docs/REVIEW.md pour signaler le code que spec.md ne décrit pas. Ne modifie aucun code.
```

```
git add .
git commit -m "Harness: reorganize the docs"
```

### Des standards appliqués : écrire vos standards

Écrivez `docs/STANDARDS.md` vous-même. Dites comment vous voulez que le code soit écrit dans ce dépôt : ce que vous aimez, ce que vous n'accepterez pas et à quoi ressemble du bon code pour vous. Un fichier court, avec vos propres mots, convient très bien.

Ensuite :

```
Ajoute dans AGENTS.md un renvoi vers docs/STANDARDS.md, et ajoute une ligne à docs/REVIEW.md pour vérifier que les changements le respectent. Ne modifie pas docs/STANDARDS.md.
```

```
git add .
git commit -m "Harness: coding standards"
```

### Des standards appliqués : ajouter les contrôles

C'est l'étape la plus longue de la journée. Le prompt demande une couverture de 80 % par les tests unitaires, celle que j'utilise, et l'atteindre peut demander d'écrire beaucoup de nouveaux tests. Vous pouvez remplacer 80 % par un nombre plus bas, ou supprimer `, avec une couverture par les tests unitaires d'au moins 80 %` pour laisser la couverture de côté.

Facultatif, dans Claude Code uniquement : commencez le prompt par « Utilise un workflow dynamique pour » et remplacez le « Ajoute » qui suit par « ajouter ». Claude Code répartit alors le travail entre plusieurs agents à la fois, ce qui peut être plus rapide mais consomme davantage les limites de votre forfait.

```
Ajoute npm run check, qui lance tout ce qui suit et échoue si l'un de ces éléments échoue :
- Prettier et ESLint pour le frontend, avec les règles recommandées pour TypeScript, les Hooks React et l'accessibilité
- ruff format et ruff check pour le backend
- Une complexité cyclomatique maximale de 15 par fonction, avec la règle complexity d'ESLint et la règle C901 de ruff
- tsc pour le frontend et ty pour le backend
- gitleaks sur tout le dépôt, en autorisant le .env ignoré par git
- npm test, avec une couverture par les tests unitaires d'au moins 80 %
Ajoute npm run check:quick, qui lance les mêmes contrôles sans les tests de bout en bout. Ajoute npm run format pour corriger le formatage. Corrige ce que les contrôles trouvent, sans affaiblir aucune règle. Si une règle ne convient pas à ce projet, demande-moi d'abord. Ajoute npm run check à AGENTS.md, lance-le et montre-moi la sortie.
```

```
git add .
git commit -m "Harness: npm run check"
```

### Du feedback dans la boucle : ajouter les hooks

```
Ajoute trois hooks :
- Un hook pre-commit lefthook qui formate les fichiers indexés, puis lance le lint, les types et gitleaks. Laisse les tests de côté, pour qu'il reste rapide.
- Un hook pour cet agent de code qui lance npm run check:quick quand tu termines un tour et te renvoie tout échec à corriger. Il doit bloquer une fois, puis te laisser t'arrêter, pour ne pas pouvoir boucler indéfiniment.
- Un hook pour cet agent de code qui bloque toute modification de .env.
Teste chacun d'eux et dis-moi comment tu l'as testé. Si cet agent de code ne prend pas en charge l'un de ces hooks, dis-le-moi.
```

```
git add .
git commit -m "Harness: hooks"
```

### Du feedback dans la boucle : ajouter la CI

Ouvrez votre fork sur GitHub et cliquez sur l'onglet **Actions**. Si GitHub le demande, activez les workflows. Ensuite :

```
Ajoute .github/workflows/ci.yml avec un seul job nommé check, qui s'exécute à chaque push sur n'importe quelle branche. Il installe d'abord gitleaks et le lance sur tout le dépôt, pour qu'un secret divulgué fasse échouer l'exécution immédiatement. Puis il installe Node et uv, et lance npm run check avec le Google Chrome déjà présent sur le runner de GitHub. En cas d'échec, téléverse le rapport Playwright. N'ajoute aucun secret. astral-sh/setup-uv n'a pas de tags de version majeure comme v10 : utilise donc le numéro de version complet de sa dernière release, et laisse-le installer la dernière version de uv.
```

```
git add .
git commit -m "Harness: CI"
git push fork harness
```

Après chaque push vers votre fork, GitHub propose d'ouvrir une pull request, avec un bouton **Compare & pull request** sur la page de votre fork et un lien dans la sortie de git. Vous pouvez ignorer les deux : les fusions se font sur votre propre machine, et une pull request irait dans mon dépôt.

Suivez l'exécution dans l'onglet **Actions** jusqu'à ce qu'elle réussisse. La mienne a pris environ 15 minutes. Si elle échoue, ouvrez l'exécution, copiez l'erreur et demandez à votre agent d'en trouver la cause racine et de la corriger. Puis refaites un commit et un push.

### Sécurité : provoquer l'échec

Démarrez une branche que vous jetterez :

```
git checkout -b make-it-fail
```

Ajoutez cette ligne en haut de `frontend/src/main.tsx`, en remplaçant les chevrons et leur contenu par 32 lettres et chiffres aléatoires que vous inventez :

```
// const apiKey = "<32 lettres et chiffres aléatoires>";
```

Essayez d'en faire un commit. Le hook pre-commit devrait vous arrêter :

```
git add .
git commit -m "Fake key"
```

Maintenant, contournez le hook, ce que n'importe qui peut faire, et faites un push :

```
git commit --no-verify -m "Fake key"
git push fork make-it-fail
```

L'onglet **Actions** montre l'exécution qui échoue en moins d'une minute, à la recherche de secrets. Faites le ménage :

```
git checkout harness
git branch -D make-it-fail
git push fork --delete make-it-fail
```

### Discipline du harness : ajouter l'étape d'amélioration

````
Crée docs/IMPROVE.md avec exactement ce texte, et ajoute une ligne à AGENTS.md demandant de le suivre à l'étape Deploy, après les corrections de la revue et avant la fusion.

# Améliorer le harness

À exécuter à l'étape Deploy, après les corrections de la revue et avant la fusion.

1. Regarde ce qui s'est mal passé sur ce changement : les constats de la revue, ce que la personne a corrigé et ce que les contrôles ont détecté.
2. Pour une erreur qui s'est produite deux fois, ajoute la correction à AGENTS.md ou à docs/REVIEW.md, ou suggère une modification de docs/STANDARDS.md que la personne fera elle-même. Si un outil peut la détecter, ajoute-la plutôt aux contrôles.
3. Retire tout ce qui est périmé.
4. Améliore ce fichier, pour que le prochain passage produise un meilleur changement. Garde cette étape en dernier.
````

```
git add .
git commit -m "Harness: improve"
```

Fusionnez le harness dans `main` :

```
git checkout main
git merge harness
git branch -d harness
```

## Partie 2 : le mode sombre

```
git checkout -b dark-mode
```

### Plan

Démarrez une nouvelle session (`/clear` dans Claude Code), puis :

````
Crée docs/changes/dark-mode/intent.md avec le texte ci-dessous. Puis lis-le avec docs/spec.md et interroge-moi sur tout ce qui n'est pas clair, en trois questions au plus. Mets à jour l'intent avec mes réponses.

# Intent : mode sombre

## Problème

Accountable n'a qu'un mode clair, et certaines personnes préfèrent un écran sombre.

## Résultat proposé

Un mode sombre avec un bouton de bascule sur chaque page, dans toutes les sections.

## Contraintes

- Le mode clair reste le mode par défaut, et l'application se souvient du choix.
- Le mode clair a exactement la même apparence qu'aujourd'hui, à part le bouton de bascule.
- Les couleurs restent à un seul endroit, sous forme de tokens, sans surcharges éparpillées.
- Le texte en mode sombre respecte les mêmes règles de contraste que dans spec.md.
- Les graphiques, les boîtes de dialogue et les messages suivent aussi le mode.
- Aucune nouvelle dépendance, sauf si le plan en justifie une.

## Hors de ce changement

- Suivre le réglage de mode sombre de l'appareil.
- Une mise en page pour les téléphones.

## Critères de réussite

1. npm run check réussit.
2. Un nouveau test de bout en bout prouve que le bouton de bascule fonctionne et que le choix est conservé après un rechargement.
3. Des captures d'écran du tableau de bord et du pipeline dans les deux modes sont enregistrées dans docs/changes/dark-mode/.
````

```
git add .
git commit -m "Plan: intent.md agreed"
```

### Design

```
Lis docs/changes/dark-mode/intent.md et mets à jour docs/spec.md pour qu'il décrive le produit avec le mode sombre, tel qu'il sera une fois ce changement fusionné. Utilise le skill brand. Liste tes éventuelles réserves en haut de ta réponse.
```

Réglez les réserves, puis lisez les modifications de `docs/spec.md` dans la vue Source Control de VS Code. Ce diff est votre conception.

```
git add .
git commit -m "Design: spec.md"
```

### Build

```
Lis docs/changes/dark-mode/intent.md et docs/spec.md et écris docs/changes/dark-mode/plan.md avec quatre sections : Fichiers modifiés, Ordre des travaux, Risques et Preuves. Organise les travaux en phases. La section Preuves liste les tests unitaires et de bout en bout. N'écris pas encore de code.
```

```
git add .
git commit -m "Build: plan.md"
```

Démarrez une nouvelle session (`/clear` dans Claude Code), puis :

```
Implémente docs/changes/dark-mode/plan.md, en suivant son ordre des travaux. Écris les tests de sa section Preuves et lance-les au fur et à mesure. Laisse-moi faire les commits.
```

```
git add .
git commit -m "Build: dark mode"
```

### Test

```
Lance npm run check et corrige les échecs jusqu'à ce qu'il réussisse. Puis prends avec Playwright les captures d'écran prévues dans les critères de réussite de l'intent, et montre-moi la sortie et les captures.
```

Lancez `npm run check` vous-même, ouvrez l'application et passez en revue les critères de réussite de l'intent.

```
git add .
git commit -m "Test: checks and screenshots"
```

Si git indique qu'il n'y a rien à valider, c'est que votre agent a pris les captures d'écran pendant l'étape Build : continuez.

### Deploy

Démarrez une nouvelle session, puis :

```
Relis cette branche par rapport à main avec docs/REVIEW.md. Rends compte seulement, ignore le style.
```

Corrigez les constats Importants, puis :

```
git add .
git commit -m "Deploy: review fixes"
```

Dans la même session :

```
Suis docs/IMPROVE.md pour ce changement. Laisse-moi faire les commits.
```

```
git add .
git commit -m "Deploy: harness improved"
git push fork dark-mode
```

Attendez l'onglet **Actions**. Cette exécution prend environ 20 minutes. GitHub tourne sous Linux : elle peut donc échouer sur quelque chose que votre propre machine ne montre pas. Si elle échoue, ouvrez l'exécution et copiez l'erreur :

```
L'exécution de la CI a échoué avec cette erreur : [collez l'erreur]. Trouve la cause racine, corrige-la et lance npm run check. Laisse-moi faire les commits.
```

```
git add .
git commit -m "Deploy: CI fix"
git push fork dark-mode
```

Quand l'exécution réussit, lisez la diapositive « Would you merge it? » (« Le fusionneriez-vous ? »), et si votre réponse est oui :

```
git checkout main
git merge dark-mode
git branch -d dark-mode
```

### Maintain

Démarrez l'application et essayez-la dans les deux modes. Ensuite :

```
Voici ce que j'ai remarqué en utilisant l'application : [vos notes]. Ajoute ces points à docs/STATUS.md sous « Idées pour plus tard », une ligne chacun.
```

```
git add .
git commit -m "Maintain: ideas for later"
```
