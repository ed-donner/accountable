// Comportement commun : calculs de spec.md 1.2, graphiques, navigation, glisser-déposer.
// Chaque maquette définit `vues.tableau()` et `vues.pipeline()`, qui renvoient du HTML.
const vues = {};
const TYPES = { call: 'Appel', email: 'E-mail', note: 'Note', stage_change: "Changement d'étape" };
const eur = n => Math.round(n).toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0') + '\u00a0€';
const num = s => `<span class="num">${s}</span>`;
const jour = d => d.split('-').reverse().join('/');
const icone = (n, t = 16) => `<svg class="icone" width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[n]}</svg>`;
const somme = (l, f) => l.reduce((t, x) => t + f(x), 0);
const etape = id => ETAPES.find(e => e.id === id);
const estOuverte = a => a.etape !== 'won' && a.etape !== 'lost';
const enRetard = a => estOuverte(a) && a.date < AUJOURDHUI;
const parEtape = id => affaires.filter(a => a.etape === id);
const totaux = l => ({ nb: l.length, valeur: somme(l, a => a.valeur), attendu: somme(l, a => a.valeur * a.proba / 100) });
const pastille = id => `<i class="pastille e-${id}">${id === 'won' ? icone('coche', 9) : ''}</i>`;
const badgeRetard = () => `<span class="retard">${icone('alerte', 12)}En retard</span>`;

function chiffres() {
  const mois = MOIS.map(([cle, nom]) => {
    const l = affaires.filter(a => a.etape === 'won' && a.date.startsWith(cle));
    return { nom, nb: l.length, valeur: somme(l, a => a.valeur), affaires: l };
  });
  const suivies = affaires.filter(a => estOuverte(a) || a.date >= MOIS[0][0]);
  const rang = id => ETAPES.findIndex(e => e.id === id);
  const entonnoir = ETAPES.slice(0, 5).map((e, i) => ({ ...e,
    valeur: somme(suivies.filter(a => rang(a.etape === 'lost' ? a.perdueDepuis : a.etape) >= i), a => a.valeur) }));
  entonnoir.forEach(e => e.part = entonnoir[0].valeur ? Math.round(100 * e.valeur / entonnoir[0].valeur) : 0);
  return { mois, entonnoir, ouvertes: totaux(affaires.filter(estOuverte)), ceMois: mois[5] };
}
const groupesRelances = () => [
  ['En retard', relances.filter(r => r.date < AUJOURDHUI)],
  ["Aujourd'hui", relances.filter(r => r.date === AUJOURDHUI)],
  ['À venir', relances.filter(r => r.date > AUJOURDHUI)],
].filter(g => g[1].length);
const caseRelance = r => `<input type="checkbox" class="case" data-faite="${r.id}" aria-label="Marquer comme faite : ${r.texte}">`;

/* Graphiques, dessinés à la largeur réelle de leur conteneur */
const echelle = max => { const pas = [5000, 10000, 20000, 50000, 100000].find(p => max / p <= 5) || 200000; return { pas, haut: Math.max(pas, Math.ceil(max / pas) * pas) }; };
const graphiques = {
  courbe(l, h) {
    const m = chiffres().mois, { pas, haut } = echelle(Math.max(...m.map(x => x.valeur)));
    const g = 66, d = 34, t = 26, b = 28, x = i => g + 36 + i * (l - g - 36 - d) / 5, y = v => h - b - v / haut * (h - t - b);
    let s = '';
    for (let v = 0; v <= haut; v += pas) s += `<line x1="${g - 6}" x2="${l}" y1="${y(v)}" y2="${y(v)}" class="grille"/><text x="${g - 16}" y="${y(v) + 4}" text-anchor="end" class="num axe">${eur(v)}</text>`;
    const pts = m.map((p, i) => `${x(i)},${y(p.valeur)}`);
    s += `<polygon points="${x(0)},${y(0)} ${pts.join(' ')} ${x(5)},${y(0)}" fill="#06D6A0" opacity=".13"/><polyline points="${pts.join(' ')}" class="trait"/>`;
    m.forEach((p, i) => { s += `<g data-tip="${p.nom} : ${eur(p.valeur)} gagnés" tabindex="0"><rect x="${x(i) - 26}" y="0" width="52" height="${h}" fill="transparent"/><circle cx="${x(i)}" cy="${y(p.valeur)}" r="5" class="point"/>
      <text x="${x(i)}" y="${y(p.valeur) - 12}" text-anchor="middle" class="num val">${eur(p.valeur)}</text><text x="${x(i)}" y="${h - 6}" text-anchor="middle" class="axe">${p.nom}</text></g>`; });
    return s;
  },
  barres(l, h) {
    const m = chiffres().mois, haut = Math.max(2, ...m.map(x => x.nb)), pas = l / 6, w = Math.min(44, pas * .6), t = 26, b = 28;
    return m.map((p, i) => { const c = pas * (i + .5), H = p.nb / haut * (h - t - b), y = h - b - H;
      return `<g data-tip="${p.nom} : ${p.nb} affaire${p.nb > 1 ? 's' : ''} gagnée${p.nb > 1 ? 's' : ''}" tabindex="0"><rect x="${c - pas / 2}" y="0" width="${pas}" height="${h}" fill="transparent"/>
      ${p.nb ? `<path d="M${c - w / 2} ${h - b}V${y + 5}q0-5 5-5h${w - 10}q5 0 5 5V${h - b}z" fill="#073B4C"/>` : ''}
      <text x="${c}" y="${y - 9}" text-anchor="middle" class="num val">${p.nb}</text><text x="${c}" y="${h - 6}" text-anchor="middle" class="axe">${p.nom}</text></g>`; }).join('') + `<line x1="0" x2="${l}" y1="${h - b}" y2="${h - b}" class="grille"/>`;
  },
  // Une affaire gagnée = un bloc
  blocs(l, h) {
    const m = chiffres().mois, haut = Math.max(2, ...m.map(x => x.nb)), pas = l / 6, w = pas - 12, b = 28, t = 24, H = (h - t - b) / haut;
    return m.map((p, i) => { const c = pas * (i + .5);
      return `<g data-tip="${p.nom} : ${p.nb ? p.affaires.map(a => a.nom).join(', ') : 'aucune affaire gagnée'}" tabindex="0"><rect x="${c - pas / 2}" y="0" width="${pas}" height="${h}" fill="transparent"/>
      ${p.affaires.map((a, k) => `<rect x="${c - w / 2}" y="${h - b - (k + 1) * H}" width="${w}" height="${H - 3}" rx="8" fill="#073B4C"/>`).join('')}
      <text x="${c}" y="${h - b - p.nb * H - 9}" text-anchor="middle" class="num val">${p.nb}</text><text x="${c}" y="${h - 6}" text-anchor="middle" class="axe">${p.nom}</text></g>`; }).join('') + `<line x1="0" x2="${l}" y1="${h - b + 1}" y2="${h - b + 1}" class="grille"/>`;
  },
  // Entonnoir couché : la hauteur du flux est la valeur ayant atteint l'étape
  flux(l, h) {
    const e = chiffres().entonnoir, max = e[0].valeur || 1, w = l / 5, H = v => Math.max(3, v / max * h), c = h / 2;
    return e.map((s, i) => { const a = H(s.valeur) / 2, z = H((e[i + 1] || s).valeur) / 2, x = i * w, x2 = x + w - (i < 4 ? 3 : 0), m = x + w * .55, k = x + w * .8, r = i ? 0 : 14, q = i === 4 ? 14 : 0;
      return `<path data-tip="${s.nom} : ${eur(s.valeur)}, ${s.part} % du total" tabindex="0" class="f-${s.id}" d="M${x + r} ${c - a}H${m}C${k} ${c - a} ${k} ${c - z} ${x2 - q} ${c - z}${q ? `q${q} 0 ${q} ${q}V${c + z - q}q0 ${q} ${-q} ${q}` : `V${c + z}`}C${k} ${c + z} ${k} ${c + a} ${m} ${c + a}H${x + r}${r ? `q${-r} 0 ${-r} ${-r}V${c - a + r}q0 ${-r} ${r} ${-r}` : ''}z"/>`; }).join('');
  },
};
const graphique = (type, h, titre) => `<div class="graphique" data-graphique="${type}" data-h="${h}" data-titre="${titre}"></div>`;
function dessiner() {
  document.querySelectorAll('[data-graphique]').forEach(n => { const l = n.clientWidth, h = +n.dataset.h;
    n.innerHTML = `<svg width="${l}" height="${h}" role="group" aria-label="${n.dataset.titre}">${graphiques[n.dataset.graphique](l, h)}</svg>`; });
}

/* Pages : #tableau-de-bord et #pipeline */
function afficher() {
  const page = location.hash === '#pipeline' ? 'pipeline' : 'tableau';
  document.querySelector('main').innerHTML = vues[page]();
  document.body.dataset.page = page;
  document.querySelectorAll('nav a').forEach(a => a.dataset.page === page ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  dessiner();
}
const NAV = [['tableau', 'Tableau de bord', '#tableau-de-bord'], ['organisations', 'Organisations'], ['contacts', 'Contacts'], ['affaires', 'Affaires'], ['pipeline', 'Pipeline', '#pipeline']];
const menu = t => NAV.map(([id, nom, h]) => `<a href="${h || '#'}" data-page="${id}" ${h ? '' : 'data-inerte'}>${icone(id, t)}<span>${nom}</span></a>`).join('');
function message(t) {
  let n = document.querySelector('.message');
  if (!n) { n = document.createElement('div'); n.className = 'message'; n.setAttribute('role', 'status'); document.body.append(n); }
  n.textContent = t; n.classList.add('visible'); clearTimeout(message.t); message.t = setTimeout(() => n.classList.remove('visible'), 3500);
}

document.addEventListener('click', e => { if (e.target.closest('[data-inerte]')) { e.preventDefault(); message("Cet élément n'est pas actif dans la maquette."); } });
document.addEventListener('change', e => { const id = +e.target.dataset.faite; if (!id) return;
  relances.splice(relances.findIndex(r => r.id === id), 1); afficher(); message('Relance marquée comme faite.'); });

let prise = null;
document.addEventListener('dragstart', e => { const c = e.target.closest?.('[data-affaire]'); if (!c) return; prise = +c.dataset.affaire; e.dataTransfer.setData('text/plain', prise); e.dataTransfer.effectAllowed = 'move'; setTimeout(() => c.classList.add('prise')); });
const suivante = (col, y) => [...col.querySelectorAll('[data-affaire]:not(.prise)')].find(c => { const r = c.getBoundingClientRect(); return y < r.top + r.height / 2; });
const oterRepere = () => document.querySelectorAll('.repere').forEach(n => n.remove());
document.addEventListener('dragover', e => { const col = e.target.closest?.('[data-colonne]'); if (!prise || !col) return; e.preventDefault(); oterRepere();
  const r = document.createElement('div'); r.className = 'repere'; col.querySelector('.cartes').insertBefore(r, suivante(col, e.clientY) || null); });
document.addEventListener('drop', e => { const col = e.target.closest?.('[data-colonne]'); if (!prise || !col) return; e.preventDefault();
  const avant = suivante(col, e.clientY), a = affaires.find(x => x.id === prise), de = a.etape, vers = col.dataset.colonne;
  affaires.splice(affaires.indexOf(a), 1);
  const i = avant ? affaires.findIndex(x => x.id === +avant.dataset.affaire) : affaires.length;
  affaires.splice(i, 0, a);
  if (de !== vers) {
    const conclue = !estOuverte(a);
    a.etape = vers; a.proba = etape(vers).proba;
    if (vers === 'lost') a.perdueDepuis = de === 'won' ? 'negotiation' : de; else delete a.perdueDepuis;
    if (!estOuverte(a)) a.date = AUJOURDHUI;
    const texte = `Passée de ${etape(de).nom} à ${etape(vers).nom}`;
    activites.unshift({ type: 'stage_change', texte, lien: a.nom, date: AUJOURDHUI, heure: '10:00' }); activites.length = 10;
    message(conclue && estOuverte(a) ? `${texte}. La date de conclusion reste le ${jour(a.date)}.` : texte + '.');
  }
  afficher(); });
document.addEventListener('dragend', () => { prise = null; oterRepere(); document.querySelectorAll('.prise').forEach(c => c.classList.remove('prise')); });

const bulle = document.createElement('div'); bulle.className = 'bulle'; bulle.hidden = true;
function montrer(e) { const c = e.target.closest?.('[data-tip]'); if (!c) { bulle.hidden = true; return; }
  bulle.textContent = c.dataset.tip; bulle.hidden = false; const r = c.getBoundingClientRect(), x = e.clientX ?? r.x + r.width / 2, y = e.clientY ?? r.y + 20;
  bulle.style.left = Math.max(8, Math.min(innerWidth - bulle.offsetWidth - 8, x - bulle.offsetWidth / 2)) + 'px'; bulle.style.top = Math.max(8, y - 44) + 'px'; }
document.addEventListener('mousemove', montrer); document.addEventListener('focusin', montrer);
document.addEventListener('DOMContentLoaded', () => { document.body.append(bulle); document.querySelector('nav').innerHTML = menu(+document.querySelector('nav').dataset.icone || 18); afficher(); document.fonts.ready.then(dessiner); });
addEventListener('hashchange', () => { afficher(); scrollTo(0, 0); }); addEventListener('resize', dessiner);
