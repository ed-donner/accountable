# Politique de revue

Chaque changement est relu selon cette politique avant d'être fusionné. Le relecteur rend compte de ses constats et ne modifie aucun code.

## Passes

Faites une passe distincte sur chaque changement pour chacun de ces points :

- **Bugs :** le code fait ce qu'il est censé faire, y compris quand quelque chose se passe mal.
- **Sécurité :** aucun secret ni aucune donnée personnelle n'est exposé, et personne ne peut faire ce qu'il ne devrait pas.
- **Conforme à spec.md et plan.md :** le changement fait ce que disent ces documents, sans rien qui manque ni rien en trop. `plan.md` est celui du dossier du changement en cours, `docs/changes/<nom de la branche>/`.
- **Décrit dans spec.md :** signalez tout code dont le comportement n'est pas décrit par `docs/spec.md`.
- **Respecte STANDARDS.md :** le changement respecte les règles de code de `docs/STANDARDS.md`.

## Important

Un constat Important doit être corrigé avant que le changement soit fusionné. Un constat est Important si le changement casse un comportement qui devrait fonctionner, laisse fuir des données ou enfreint une règle d'AGENTS.md.

## Détails

Un détail est un point mineur, comme le style ou le nommage, qui ne bloque pas la fusion. Signalez-en cinq au plus par revue.
