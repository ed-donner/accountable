# Intention : le MVP d'Accountable

## Problème

Une petite entreprise suit ses clients et ses ventes dans des tableurs, des boîtes mail et la tête des gens. Personne ne peut voir d'un coup d'œil avec quelles entreprises nous travaillons, qui sont nos contacts, ce qu'il y a dans le pipeline commercial, ce qui s'est passé en dernier avec un client ou ce qu'il faut faire ensuite.

## Résultat proposé

Accountable est un système de gestion d'entreprise : un CRM commercial qui deviendra un Business OS complet, ERP compris. Cette première version, le MVP, est un CRM commercial complet pour une seule personne, qui tourne sur son propre ordinateur. Voyez-le comme un Salesforce privé qui fait vraiment bien l'essentiel du CRM au quotidien. Il doit paraître soigné, moderne et professionnel, et être un plaisir à utiliser.

### Cinq sections

- **Tableau de bord**, la page d'accueil : où en sont les ventes, d'un coup d'œil. Les affaires gagnées et le chiffre d'affaires gagné mois par mois, le pipeline ouvert et son chiffre d'affaires attendu (la valeur de chaque affaire multipliée par sa probabilité de conclusion), un entonnoir de vente montrant quelle valeur atteint chaque étape, l'activité récente, et les relances à venir ou en retard. Il doit être visuellement superbe, avec au moins un graphique en courbes, un graphique en barres et une représentation visuelle du pipeline. Le choix des chiffres que montre chacun, et de la manière de les montrer, revient au designer.
- **Organisations** : les entreprises avec lesquelles nous travaillons. En ouvrir une pour voir ses contacts et ses affaires.
- **Contacts** : les personnes avec qui nous traitons, prospects et clients compris, avec un filtre par statut. En ouvrir un pour voir son organisation et une chronologie de tout ce qui s'est passé avec lui.
- **Affaires** : les ventes potentielles, avec pour chacune son étape, sa valeur et sa date de conclusion. En ouvrir une pour voir ses détails et sa chronologie. Une affaire encore ouverte après sa date de conclusion prévue se démarque, dans le tableau et sur sa carte du pipeline.
- **Pipeline** : les affaires sous forme de cartes sur un tableau, une colonne par étape. Faire glisser une carte vers une autre colonne pour changer l'étape de l'affaire, ou à l'intérieur d'une colonne pour changer sa place ; une carte peut être déposée n'importe où dans une colonne, et elle reste là où elle a été déposée. Une nouvelle affaire peut être ajoutée directement dans une colonne, à cette étape. Le tableau affiche la valeur totale et le chiffre d'affaires attendu des affaires encore ouvertes, chaque colonne affiche les siens, et les chiffres changent dès qu'une carte bouge.

Chaque tableau possède un champ de recherche, des colonnes que l'on peut trier en cliquant sur leurs en-têtes, un moyen d'ajouter un nouvel enregistrement, et la modification et la suppression sur chaque ligne. C'est ainsi que l'on ajoute une nouvelle affaire, un nouveau prospect ou un nouveau client. La suppression demande d'abord confirmation, et indique ce qu'il adviendra des enregistrements liés à celui que l'on supprime. Les enregistrements liés sont détachés, pas supprimés : supprimer une organisation laisse ses contacts et ses affaires, sans organisation ; supprimer un contact laisse ses affaires, sans contact principal. Seules les activités d'un contact ou d'une affaire supprimé disparaissent avec lui.

Les saisies sont vérifiées avant d'être enregistrées : les champs obligatoires (au moins le nom de chaque enregistrement), le format de l'e-mail, une valeur positive ou nulle et une probabilité entre 0 et 100. Un message clair, à côté du champ concerné, dit ce qui ne va pas.

Depuis n'importe quel contact ou affaire, on peut consigner une activité (une note, un appel ou un e-mail) et lui donner une date de relance. Une relance apparaît sur le tableau de bord comme une tâche jusqu'à ce qu'elle soit marquée comme faite. Les activités peuvent aussi être modifiées et supprimées. Quand une affaire passe à une autre étape, y compris Gagnée ou Perdue, une entrée telle que « Passée de Proposition à Négociation » apparaît d'elle-même dans sa chronologie et dans l'activité récente du tableau de bord.

### Quatre types d'enregistrement

- **Organisation** : une entreprise avec laquelle nous travaillons. Nom, site web, secteur d'activité et notes. Une organisation a plusieurs contacts et plusieurs affaires.
- **Contact** : une personne avec qui nous traitons. Nom, e-mail, téléphone, intitulé de poste, l'organisation à laquelle elle appartient, et un statut (prospect, qualifié ou client). Un prospect est un contact ayant le statut prospect ; il n'y a donc pas de liste de prospects séparée.
- **Affaire** : une vente potentielle. Nom, l'organisation et le contact principal concernés, son étape (Nouvelle, Qualifiée, Proposition, Négociation, Gagnée ou Perdue), sa valeur en euros, sa probabilité de conclusion, et sa date de conclusion prévue ou effective. Chaque étape a une probabilité de conclusion habituelle : Nouvelle 10 %, Qualifiée 20 %, Proposition 40 %, Négociation 60 %, Gagnée 100 % et Perdue 0 %. Une affaire prend la probabilité de sa nouvelle étape lorsqu'elle change d'étape ; une probabilité saisie à la main est conservée jusqu'au changement d'étape. Quand une affaire passe à Gagnée ou Perdue, sa date de conclusion devient la date du jour, et reste modifiable ensuite.
- **Activité** : quelque chose qui s'est passé, ou qui doit se passer, avec un contact ou une affaire. Type (note, appel ou e-mail), le contact ou l'affaire concerné, une description et le moment où elle a eu lieu, et facultativement une date de relance et l'indication qu'elle est faite ou non.

### Données d'exemple

Accountable est fourni avec un petit jeu de données d'exemple réalistes, en français, pour que chaque écran paraisse vivant dès le premier démarrage : environ 6 organisations, 15 contacts, 12 affaires et 30 activités. On y trouve des organisations de plusieurs secteurs, des contacts à chaque statut, des affaires à chaque étape (dont des affaires gagnées et perdues au cours des derniers mois, des affaires dont la conclusion est prévue dans les mois à venir et quelques-unes en retard), et des activités dont certaines relances sont bientôt dues et d'autres en retard.

### Apparence et ressenti

L'interface est entièrement en français : libellés, étapes, messages et données d'exemple. Les montants sont en euros et les nombres et les dates au format français (1 234,56 €, 22/12/2026).

L'apparence suit la charte graphique d'Accountable, qui prime sur toute recommandation de design générale. Cette charte est la compétence `brand`, dans `.claude/skills/brand/SKILL.md`. Le MVP est en mode clair, conçu pour un écran d'ordinateur portable ou de bureau.

## Utilisateurs et systèmes concernés

- Un commercial, qui utilise Accountable sur son propre ordinateur tous les jours. Le reste de l'équipe commerciale le rejoindra plus tard.
- Aucun autre système n'est encore concerné.

## Contraintes

- Les technologies décrites dans `docs/TECH_STACK.md`.
- Il tourne en local avec une seule commande documentée qui fonctionne sous Mac, Linux et Windows, et ne nécessite aucune connexion internet pour être utilisé.
- Chaque modification est conservée : elle est toujours là après un rafraîchissement du navigateur, et à chaque démarrage l'application affiche toutes les modifications faites auparavant.
- Une commande documentée réinitialise les données aux données d'exemple, pour repartir de zéro.
- Chaque écran s'affiche en moins d'une seconde avec les données d'exemple.
- Hors du MVP : connexion, comptes utilisateurs ou plusieurs utilisateurs ; un mode sombre ou une mise en page pour téléphones ; des fonctionnalités d'IA ; des intégrations e-mail, agenda ou téléphone ; des devises autres que l'euro ; une interface dans une autre langue que le français ; des rapports au-delà du tableau de bord ; des étiquettes ou des champs personnalisés ; la modification des étapes du pipeline ; l'import ou l'export de données.

## Critères de réussite

1. Une personne non technique peut démarrer Accountable avec la seule commande documentée, l'ouvrir dans un navigateur et arriver sur le tableau de bord, avec des données d'exemple sur chaque écran.
2. Les organisations, les contacts (prospects, contacts qualifiés et clients) et les affaires peuvent chacun être ajoutés, retrouvés par recherche, triés, modifiés et supprimés depuis leurs tableaux, et chaque modification est toujours là après un rafraîchissement et après un redémarrage. La suppression demande d'abord confirmation et détache les enregistrements liés au lieu de les supprimer. Une saisie invalide est refusée avec un message clair. La commande de réinitialisation restaure les données d'exemple.
3. Les contacts peuvent être filtrés par statut, et la page de chaque enregistrement affiche les enregistrements auxquels il est lié.
4. Faire glisser une affaire vers une autre colonne du pipeline change son étape et sa probabilité de conclusion (la probabilité habituelle de la nouvelle étape), et la passer à Gagnée ou Perdue fixe sa date de conclusion à la date du jour, et la liste des affaires affiche les deux. Une carte déposée n'importe où dans une colonne, y compris plus haut ou plus bas dans sa propre colonne, y reste après un rafraîchissement. Les totaux et le chiffre d'affaires attendu du tableau et des colonnes changent dès que la carte bouge. Une affaire ajoutée dans une colonne commence à cette étape, et les affaires en retard se démarquent.
5. Une activité ou une relance consignée sur un contact ou une affaire apparaît dans sa chronologie, la plus récente en premier, tout comme une entrée pour chaque changement d'étape. Les relances apparaissent sur le tableau de bord comme à venir ou en retard jusqu'à ce qu'elles soient marquées comme faites.
6. Les chiffres du tableau de bord correspondent aux données, et ils reflètent une affaire marquée comme gagnée ou une nouvelle relance.
7. Chaque écran est soigné, moderne et professionnel, en français, avec les montants en euros, et respecte la charte. Chaque écran s'affiche en moins d'une seconde avec les données d'exemple. Le tableau de bord est visuellement superbe, avec un graphique en courbes, un graphique en barres et une représentation visuelle du pipeline.
8. Avant qu'il soit déclaré terminé, quelqu'un l'a utilisé de bout en bout dans un vrai navigateur, comme le ferait un commercial : chaque section et chaque action ci-dessus, chaque écran vérifié à l'œil, sans aucune erreur dans la console du navigateur, hormis les messages que Chrome y écrit lui-même quand une saisie est refusée ou qu'un enregistrement est introuvable. Réussir les tests est nécessaire, mais ne suffit pas.

## Questions ouvertes

- La connexion, le partage des mêmes données entre plusieurs personnes, et un historique de qui a fait quoi relèvent d'une intention ultérieure.
- Rendre Accountable accessible à des personnes au-delà de l'ordinateur sur lequel il tourne relève aussi d'une étape ultérieure.
