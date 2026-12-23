// Données fictives communes aux trois maquettes, selon spec.md 2.8. « Aujourd'hui » est figé.
const AUJOURDHUI = '2026-12-23';
const ETAPES = [
  { id: 'new', nom: 'Nouvelle', proba: 10 },
  { id: 'qualified', nom: 'Qualifiée', proba: 20 },
  { id: 'proposal', nom: 'Proposition', proba: 40 },
  { id: 'negotiation', nom: 'Négociation', proba: 60 },
  { id: 'won', nom: 'Gagnée', proba: 100 },
  { id: 'lost', nom: 'Perdue', proba: 0 },
];
const MOIS = [['2026-07', 'juil.'], ['2026-08', 'août'], ['2026-09', 'sept.'], ['2026-10', 'oct.'], ['2026-11', 'nov.'], ['2026-12', 'déc.']];
// L'ordre du tableau donne la place des cartes dans leur colonne.
const affaires = [
  { id: 1, nom: 'Refonte du site de vente', org: 'Maison Solène', etape: 'new', valeur: 14500, proba: 10, date: '2027-02-26' },
  { id: 2, nom: 'Contrat de maintenance 2027', org: 'Atelier Morvan', etape: 'new', valeur: 8400, proba: 10, date: '2027-03-12' },
  { id: 3, nom: 'Suivi des livraisons', org: 'Novalys Logistique', etape: 'qualified', valeur: 32000, proba: 20, date: '2027-02-05' },
  { id: 4, nom: 'Formation des équipes', org: 'Cabinet Ferrand', etape: 'qualified', valeur: 6800, proba: 25, date: '2026-12-18' },
  { id: 5, nom: 'Gestion des stocks', org: 'Brasserie du Vieux Port', etape: 'proposal', valeur: 18900, proba: 40, date: '2026-12-15' },
  { id: 6, nom: 'Gestion des rendez-vous', org: 'Clinique des Tilleuls', etape: 'proposal', valeur: 27500, proba: 40, date: '2027-01-29' },
  { id: 7, nom: 'Déploiement multi-sites', org: 'Novalys Logistique', etape: 'negotiation', valeur: 46000, proba: 60, date: '2027-01-15' },
  { id: 8, nom: 'Caisse et fidélité', org: 'Maison Solène', etape: 'won', valeur: 12600, proba: 100, date: '2026-12-17' },
  { id: 9, nom: 'Dossiers patients', org: 'Clinique des Tilleuls', etape: 'won', valeur: 34000, proba: 100, date: '2026-12-08' },
  { id: 10, nom: 'Planning des chantiers', org: 'Atelier Morvan', etape: 'won', valeur: 16800, proba: 100, date: '2026-10-14' },
  { id: 11, nom: 'Commandes en ligne', org: 'Brasserie du Vieux Port', etape: 'won', valeur: 21500, proba: 100, date: '2026-09-22' },
  { id: 12, nom: 'Audit informatique', org: 'Cabinet Ferrand', etape: 'won', valeur: 9200, proba: 100, date: '2026-07-16' },
  { id: 13, nom: 'Entrepôt connecté', org: 'Novalys Logistique', etape: 'lost', valeur: 24000, proba: 0, date: '2026-11-05', perdueDepuis: 'proposal' },
  { id: 14, nom: 'Affichage en boutique', org: 'Maison Solène', etape: 'lost', valeur: 5400, proba: 0, date: '2026-10-02', perdueDepuis: 'qualified' },
];
const relances = [
  { id: 1, type: 'call', texte: 'Demander une réponse sur le devis', lien: 'Gestion des stocks', date: '2026-12-18' },
  { id: 2, type: 'email', texte: 'Envoyer le programme détaillé', lien: 'Formation des équipes', date: '2026-12-21' },
  { id: 3, type: 'call', texte: 'Fixer la date de signature', lien: 'Déploiement multi-sites', date: '2026-12-23' },
  { id: 4, type: 'note', texte: 'Préparer la démonstration', lien: 'Gestion des rendez-vous', date: '2026-12-28' },
  { id: 5, type: 'call', texte: "Faire le point après l'installation", lien: 'Solène Aubry', date: '2027-01-05' },
  { id: 6, type: 'email', texte: "Demander le nombre d'entrepôts", lien: 'Suivi des livraisons', date: '2027-01-07' },
  { id: 7, type: 'email', texte: 'Envoyer les conditions du contrat', lien: 'Contrat de maintenance 2027', date: '2027-01-12' },
];
const activites = [
  { type: 'call', texte: 'Contrat relu, signature visée mi-janvier', lien: 'Déploiement multi-sites', date: '2026-12-23', heure: '09:40' },
  { type: 'stage_change', texte: 'Passée de Proposition à Négociation', lien: 'Déploiement multi-sites', date: '2026-12-22', heure: '16:20' },
  { type: 'email', texte: 'Devis envoyé, retour attendu en janvier', lien: 'Gestion des rendez-vous', date: '2026-12-22', heure: '11:05' },
  { type: 'note', texte: 'Budget à confirmer avec la direction', lien: 'Suivi des livraisons', date: '2026-12-21', heure: '14:30' },
  { type: 'stage_change', texte: 'Passée de Nouvelle à Qualifiée', lien: 'Suivi des livraisons', date: '2026-12-18', heure: '10:00' },
  { type: 'stage_change', texte: 'Passée de Négociation à Gagnée', lien: 'Caisse et fidélité', date: '2026-12-17', heure: '15:45' },
  { type: 'call', texte: 'Accord oral de Solène Aubry', lien: 'Caisse et fidélité', date: '2026-12-17', heure: '09:10' },
  { type: 'email', texte: 'Devis renvoyé avec les options', lien: 'Gestion des stocks', date: '2026-12-15', heure: '11:30' },
  { type: 'note', texte: 'Souhaite un site plus simple à tenir à jour', lien: 'Refonte du site de vente', date: '2026-12-14', heure: '16:00' },
  { type: 'stage_change', texte: 'Passée de Négociation à Gagnée', lien: 'Dossiers patients', date: '2026-12-08', heure: '17:20' },
];
