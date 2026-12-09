// Fabrique la page de l'audit (docs/audit-2026-12-doigts/index.html) à partir des mesures (*.json).
import { readFileSync, writeFileSync } from 'node:fs';
const ICI = '/tmp/audit-doigts/';
const SORTIE = process.argv[2] || '../../docs/audit-2026-12-doigts/index.html';
const lire = (n) => JSON.parse(readFileSync(ICI + n + '.json', 'utf8'));
const ech = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Boutons présents sur tous les écrans (en-tête et plan) : listés une seule fois.
const COMMUNS = ['entete-texte', 'pastille-entete', 'entete-icone-bouton', 'bandeaux-recepteur', 'puce', 'pastille-controle', 'bouton-nord', 'languette-menu'];
const estCommun = (b) => { const c = b.classe.split(' '); return COMMUNS.includes(c[0]) || c.includes('supprimer-point-tableau') || (b.balise === 'button' && c[0] === '' ) || c.includes('mode-cap'); };
// Noms clairs par classe (sinon : le texte du bouton).
const NOMS = {
  'entete-texte': 'Nom du projet (en haut à gauche)', 'bandeaux-recepteur': 'Bandeau du récepteur (FIXE, Z, canne, inclinaison)',
  'pastille-dossier': 'Dossier « Tout ▾ »', 'pastille-affaire': 'Listes « Toutes ▾ »', 'etat-drive': 'Drive (nuage)', 'pastille-verte': 'Main (prendre / rendre la main)',
  'bouton-mode': 'Mode (pyramide)', 'pastille-controle': '« Contrôle à refaire »', 'languette-menu': 'Languette ‹ (ranger le menu)', 'languette-bandeau': 'Languette ‹ › (replier le bandeau)',
  'coche-favori': 'Étoile ★ des tuiles (favori)', 'bouton-liste-tuile': 'Bouton liste ☰ dans la tuile', 'nouveau-dossier': '＋ (nouveau dossier)', 'bouton-carte-projet': 'Carte des projets (épingle)',
  'nouveau': '＋ Nouveau projet', 'texte-bandeau-projet': 'Nom du projet (bandeau jaune)', 'reduire': 'Réduire l\'appli (↓)', 'nom-levee-bande': 'Nom du levé ✎ (bande du bas)',
  'bouton-crayon-libelles': '⚙ Libellés', 'fleche-chantier': '› (suite des libellés)', 'chip-chantier': 'Libellés', 'bouton-accroche': 'Accroches', 'bouton-outil-accroche': 'Outils des accroches',
  'coord-h': 'Champ H (altitude à implanter)', 'bouton-inverser-ligne': 'Inverser le sens (drapeaux ⇄)', 'case-voir-ligne': 'Case « Voir toute la ligne »', 'puce-choix': 'Toute / Segment',
  'photo-point-controle': 'Photo du point de contrôle', 'bouton-engrenage-annotation': '⚙ d\'Annotation', 'id-annotation': 'Champ « Nom libre »', 'ligne-champ-annotation': 'Champ « Remarque »',
  'bouton-photo-gps-annotation': 'Photo GPS', 'bascule-angles-mesure': 'Case « Afficher les angles »', 'bascule-ferme-mesure': 'Case « Figure fermée »', 'puce-mode': 'Choix en puces',
  'bouton-suivant': 'Point précédent / Proche / suivant', 'onglet-reglages': 'Onglets des Réglages', 'clavier-topo-touche': 'Touches du clavier', 'clavier-topo-bandeau-bouton': '◀ ▶ ✕ du clavier',
};
const nomDe = (b) => { for (const c of b.classe.split(' ').reverse()) if (NOMS[c]) return NOMS[c]; if (b.balise === 'summary') return 'Ligne du levé (ouvre la liste de ses points)'; if (b.balise === 'select') return 'Liste déroulante'; return b.texte || b.aria || '(sans nom)'; };
const mm = (v) => v.toFixed(1).replace('.', ',');

/** Tableau des boutons rouges d'une capture (regroupés quand ils se suivent et se ressemblent). */
function tableau(nom, { communs = false, avecOrange = false } = {}) {
  const liste = lire(nom).filter((b) => (b.mm < 6 || (avecOrange && b.mm < 7.5)) && (communs ? estCommun(b) && !b.classe.includes('supprimer-point-tableau') && b.n : !estCommun(b)));
  const groupes = [];
  for (const b of liste) {
    const cle = nomDe(b) + '|' + Math.round(b.h / 3);
    const d = groupes[groupes.length - 1];
    if (d && d.cle === cle) { d.items.push(b); } else groupes.push({ cle, items: [b] });
  }
  if (!groupes.length) return '<p class="rien">Aucun bouton rouge propre à cet écran.</p>';
  const lignes = groupes.map((g) => {
    const a = g.items[0], z = g.items[g.items.length - 1];
    const num = a.n ? (g.items.length > 1 ? `${a.n}–${z.n}` : `${a.n}`) : '·';
    const textes = [...new Set(g.items.map((b) => b.texte).filter(Boolean))];
    const detail = NOMS[Object.keys(NOMS).find((k) => a.classe.split(' ').includes(k))] && g.items.length > 1 && textes.length > 1 ? ` <span class="detail">${ech(textes.slice(0, 5).join(', '))}${textes.length > 5 ? '…' : ''}</span>` : '';
    const petit = Math.min(...g.items.map((b) => b.mm));
    return `<tr><td class="num"><span class="pastille ${petit < 6 ? 'rouge' : 'orange'}">${num}</span></td><td>${ech(nomDe(a))}${detail}</td><td class="taille">${mm(a.lmm)} × ${mm(a.hmm)} mm</td><td class="taille pts">${a.l} × ${a.h}</td></tr>`;
  }).join('');
  return `<div class="defile"><table><thead><tr><th>N°</th><th>Bouton</th><th>Taille sur la 7″</th><th>en points</th></tr></thead><tbody>${lignes}</tbody></table></div>`;
}
const compte = (noms) => { const vus = new Map(); for (const n of noms) for (const b of lire(n)) { if (estCommun(b)) continue; const k = b.classe + '|' + b.texte; if (!vus.has(k) || vus.get(k) > b.mm) vus.set(k, b.mm); } const v = [...vus.values()]; return [v.filter((x) => x < 6).length, v.filter((x) => x >= 6 && x < 7.5).length, v.filter((x) => x >= 7.5).length]; };

const capture = (nom, legende, opt) => `<figure class="capture"><div class="cadre"><img src="img/${nom}.jpg" alt="${ech(legende)}" loading="lazy" width="1484" height="928" /></div><figcaption>${legende}</figcaption>${opt?.sansTableau ? '' : tableau(nom, opt)}</figure>`;
const maquette = (id, titre, type, nom, texte, { plus = [], moins = [], html = '' } = {}) => `<article class="prop" id="${id.toLowerCase()}"><header><span class="idp">${id}</span><h4>${titre}</h4><span class="type">${type}</span></header><p>${texte}</p>${nom ? `<div class="cadre maq"><img src="img/${nom}.jpg" alt="Maquette ${id} : ${ech(titre)}" loading="lazy" width="1484" height="928" /></div>` : ''}${html}<ul class="bilan">${plus.map((p) => `<li class="plus">${p}</li>`).join('')}${moins.map((p) => `<li class="moins">${p}</li>`).join('')}</ul></article>`;

const ECRANS = [
  ['Menu principal', ['menu-1', 'menu-2']], ['Lever', ['lever-1', 'lever-2', 'lever-5', 'lever-4']], ['Implanter', ['imp-1', 'imp-3', 'imp-9', 'imp-7', 'imp-8']],
  ['Contrôle', ['ctrl-2', 'ctrl-3']], ['Mesure rapide', ['mes-1']], ['Annotation', ['ann-2', 'ann-3']], ['Réglages', ['reg-1-1', 'reg-1-2', 'reg-2-1', 'reg-3-1', 'reg-4-1']],
];
const communs = lire('menu-1').filter((b) => estCommun(b) && !b.classe.includes('supprimer-point-tableau'));
const resume = ECRANS.map(([t, n]) => { const [r, o, v] = compte(n); const tot = r + o + v; return `<tr><td><a href="#${t.toLowerCase().replace(/[^a-z]+/g, '-')}">${t}</a></td><td class="taille"><b class="tr">${r}</b></td><td class="taille"><b class="to">${o}</b></td><td class="taille">${v}</td><td class="barre"><span class="br" style="width:${r / tot * 100}%"></span><span class="bo" style="width:${o / tot * 100}%"></span><span class="bv" style="width:${v / tot * 100}%"></span></td></tr>`; }).join('');

const html = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Audit des boutons au doigt</title>
<meta name="claude:search" content="Audit des boutons trop petits pour le doigt dans Topo Tablette Windows sur une tablette 7 pouces en paysage. Captures annotées du menu principal, de Lever, Implanter, Contrôle, Mesure rapide, Annotation et Réglages, avec la taille de chaque bouton en millimètres. Pour chaque écran, des propositions avec maquettes : agrandir, passer par une liste ou par une fenêtre." />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Sans+Condensed:wght@600;700&display=swap" rel="stylesheet" />
<style>
/* Idée de mise en page : un rapport à lire de haut en bas, une colonne de texte étroite, les captures en pleine largeur dans un cadre de tablette. */
:root {
  --fond: #f3f5f4; --carte: #ffffff; --encre: #17211f; --doux: #55635f; --trait: #d5dcd9; --accent: #0f766e; --accent-pale: #e2f1ee;
  --rouge: #e11d48; --orange: #d97706; --vert: #15803d; --cadre: #1c2a2f;
  --titre: 'IBM Plex Sans Condensed', 'Arial Narrow', sans-serif; --texte: 'IBM Plex Sans', system-ui, sans-serif;
}
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { --fond: #121918; --carte: #1b2523; --encre: #e8eeec; --doux: #9fb0ab; --trait: #32403c; --accent: #4fd1c0; --accent-pale: #17332f; --rouge: #fb7185; --orange: #fbbf24; --vert: #4ade80; --cadre: #0a0f10; color-scheme: dark; } }
:root[data-theme="dark"] { --fond: #121918; --carte: #1b2523; --encre: #e8eeec; --doux: #9fb0ab; --trait: #32403c; --accent: #4fd1c0; --accent-pale: #17332f; --rouge: #fb7185; --orange: #fbbf24; --vert: #4ade80; --cadre: #0a0f10; color-scheme: dark; }
* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body { margin: 0; background: var(--fond); color: var(--encre); font: 400 17px/1.55 var(--texte); }
main { max-width: 1080px; margin: 0 auto; padding: 28px 18px 80px; display: flex; flex-direction: column; gap: 44px; }
h1, h2, h3, h4 { font-family: var(--titre); text-wrap: balance; margin: 0; line-height: 1.15; }
h1 { font-size: clamp(2rem, 5vw, 3rem); }
h2 { font-size: 1.9rem; padding-top: 14px; border-top: 3px solid var(--encre); }
h3 { font-size: 1.35rem; color: var(--accent); }
h4 { font-size: 1.2rem; }
p, li { max-width: 68ch; }
p { margin: 0; }
a { color: var(--accent); }
section { display: flex; flex-direction: column; gap: 18px; scroll-margin-top: 60px; }
.chapeau { font-size: 1.15rem; color: var(--doux); }
nav.sommaire { position: sticky; top: 0; z-index: 5; background: var(--fond); border-bottom: 1px solid var(--trait); margin: 0 -18px; padding: 8px 18px; display: flex; gap: 6px 14px; flex-wrap: wrap; font-size: .92rem; }
nav.sommaire a { text-decoration: none; font-weight: 600; padding: 4px 0; }
.constats { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 14px; }
.constat { background: var(--carte); border: 1px solid var(--trait); border-left: 5px solid var(--accent); border-radius: 8px; padding: 14px 16px; display: flex; flex-direction: column; gap: 6px; }
.constat b.gros { font: 700 2rem/1 var(--titre); font-variant-numeric: tabular-nums; }
.constat span { color: var(--doux); font-size: .95rem; }
.legende { display: flex; flex-wrap: wrap; gap: 10px 22px; font-size: .95rem; }
.legende span { display: inline-flex; align-items: center; gap: 8px; }
.legende i { display: inline-block; width: 34px; height: 22px; border-radius: 5px; }
.legende .lr { border: 3px solid var(--rouge); } .legende .lo { border: 2.5px dashed var(--orange); } .legende .lv { border: 2px solid var(--trait); }
.regle { display: flex; align-items: flex-end; gap: 18px; flex-wrap: wrap; background: var(--carte); border: 1px solid var(--trait); border-radius: 8px; padding: 16px; }
.regle div { display: flex; flex-direction: column; align-items: center; gap: 6px; font-size: .85rem; color: var(--doux); text-align: center; }
.regle i { display: block; border-radius: 6px; background: var(--accent-pale); border: 2px solid var(--accent); }
figure { margin: 0; display: flex; flex-direction: column; gap: 10px; }
.cadre { background: var(--cadre); padding: clamp(6px, 1.4vw, 14px); border-radius: clamp(10px, 2vw, 20px); }
.cadre img { display: block; width: 100%; height: auto; border-radius: 4px; }
.cadre.maq { background: var(--accent); }
.cadre.bande { padding: 8px; } .cadre.bande div { overflow: hidden; aspect-ratio: 1484 / 161; border-radius: 4px; } .cadre.bande img { border-radius: 0; }
figcaption { font-weight: 600; }
.defile { overflow-x: auto; }
table { border-collapse: collapse; width: 100%; font-size: .95rem; background: var(--carte); border: 1px solid var(--trait); border-radius: 8px; }
th, td { text-align: left; padding: 7px 12px; border-bottom: 1px solid var(--trait); vertical-align: top; }
th { font-size: .8rem; text-transform: uppercase; letter-spacing: .04em; color: var(--doux); }
tr:last-child td { border-bottom: 0; }
td.num { width: 64px; white-space: nowrap; } td.taille, th:nth-child(n+3) { white-space: nowrap; font-variant-numeric: tabular-nums; text-align: right; } td.pts { color: var(--doux); }
.pastille { display: inline-block; min-width: 26px; padding: 1px 7px; border-radius: 12px; color: #fff; font-weight: 700; font-size: .82rem; text-align: center; background: var(--rouge); }
.pastille.orange { background: var(--orange); }
.detail { color: var(--doux); font-size: .88rem; }
.rien { color: var(--doux); font-style: italic; }
.tr { color: var(--rouge); } .to { color: var(--orange); }
td.barre { width: 34%; min-width: 120px; } td.barre span { display: inline-block; height: 14px; vertical-align: middle; } .br { background: var(--rouge); } .bo { background: var(--orange); } .bv { background: var(--trait); }
.props { display: flex; flex-direction: column; gap: 22px; }
.prop { background: var(--carte); border: 1px solid var(--trait); border-radius: 10px; padding: 16px; display: flex; flex-direction: column; gap: 12px; scroll-margin-top: 60px; }
.prop header { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.idp { font: 700 1rem var(--titre); background: var(--accent); color: var(--carte); padding: 3px 10px; border-radius: 6px; }
.type { margin-left: auto; font-size: .8rem; font-weight: 600; text-transform: uppercase; letter-spacing: .04em; color: var(--doux); border: 1px solid var(--trait); padding: 2px 8px; border-radius: 999px; }
.bilan { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; font-size: .95rem; }
.bilan li { padding-left: 26px; position: relative; }
.bilan li::before { position: absolute; left: 0; font-weight: 700; }
.bilan .plus::before { content: '+'; color: var(--vert); } .bilan .moins::before { content: '−'; color: var(--rouge); }
.note { background: var(--accent-pale); border-radius: 8px; padding: 12px 16px; }
.mini { display: flex; gap: 14px; flex-wrap: wrap; align-items: flex-start; }
.mini > div { display: flex; flex-direction: column; gap: 6px; font-size: .85rem; color: var(--doux); }
.carte-pc { background: #fff; color: #17211f; border: 2px solid #dc2626; border-radius: 10px; display: flex; align-items: center; justify-content: space-between; gap: 12px; font-family: var(--texte); }
.carte-pc b { color: #dc2626; display: block; } .carte-pc small { color: #55635f; }
.carte-pc i { display: flex; align-items: center; justify-content: center; border: 1.5px solid #f59e0b; border-radius: 8px; font-style: normal; }
ol.choix { margin: 0; padding-left: 22px; display: flex; flex-direction: column; gap: 6px; }
@media (max-width: 520px) { body { font-size: 16px; } th, td { padding: 6px 8px; } }
</style>
</head>
<body>
<main>
<header style="display:flex;flex-direction:column;gap:14px">
  <p style="font-weight:600;color:var(--accent)">Topo Tablette Windows · tablette 7″ en paysage · version 0.470.0 · 09.12.2026</p>
  <h1>Les boutons trop petits pour le doigt</h1>
  <p class="chapeau">J'ai ouvert Topo comme sur une tablette Windows de 7 pouces, en mode Expert, et mesuré chaque bouton de 7 écrans. Voici où ça coince, et pour chaque écran des propositions avec maquettes.</p>
</header>

<nav class="sommaire" aria-label="Sommaire">
  <a href="#methode">Méthode</a><a href="#partout">Partout</a>${ECRANS.map(([t]) => `<a href="#${t.toLowerCase().replace(/[^a-z]+/g, '-')}">${t}</a>`).join('')}<a href="#agrandir-tout">Tout agrandir ?</a><a href="#choix">Mes conseils</a>
</nav>

<section id="methode">
  <h2>Méthode et résultat</h2>
  <div class="constats">
    <div class="constat"><b class="gros">6 mm</b><span>C'est la taille réelle d'un bouton « normal » de Topo (44 points) sur une 7″. Sur une tablette, on vise 7,5 à 9 mm pour un doigt.</span></div>
    <div class="constat"><b class="gros">1113 × 696</b><span>Topo Tablette Windows montre toujours la même quantité d'écran, quelle que soit la tablette. Sur une 7″ (151 × 94 mm), tout est donc plus petit que sur une 8″ ou une 10″.</span></div>
    <div class="constat"><b class="gros">${communs.filter((b) => b.mm < 6).length} + ${ECRANS.reduce((s, [, n]) => s + compte(n)[0], 0)}</b><span>boutons rouges : ${communs.filter((b) => b.mm < 6).length} sont sur tous les écrans (en-tête et plan), les autres sont propres à un écran.</span></div>
  </div>
  <p>Le calcul : une tablette 7″ au format 16:10 mesure 151 mm de large. L'appli Windows règle son zoom pour afficher 1113 points de large, donc <b>1 point = 0,136 mm</b>. J'ai mesuré la zone qui réagit au doigt (le bouton entier, pas seulement son dessin).</p>
  <div class="legende">
    <span><i class="lr"></i><b>Rouge</b> : moins de 6 mm, trop petit</span>
    <span><i class="lo"></i><b>Orange</b> : 6 à 7,5 mm, juste (ça passe au bureau, moins bien sur le chantier)</span>
    <span><i class="lv"></i>Sans cadre : 7,5 mm et plus, bon</span>
  </div>
  <div class="regle" aria-label="Repères de taille">
    <div><i style="width:14px;height:14px"></i>3,3 mm<br />le plus petit<br />(＋ dossier)</div>
    <div><i style="width:22px;height:22px"></i>5 mm<br />accroches<br />d'Implanter</div>
    <div><i style="width:26px;height:26px"></i>6 mm<br />bouton normal<br />de Topo</div>
    <div><i style="width:33px;height:33px;background:var(--accent)"></i>7,5 mm<br />minimum<br />visé</div>
    <div><i style="width:39px;height:39px;background:var(--accent)"></i>9 mm<br />confortable<br />(gants, pluie)</div>
    <p style="font-size:.85rem;color:var(--doux);max-width:30ch">Proportions entre elles seulement : la taille à l'écran dépend de l'appareil qui affiche cette page.</p>
  </div>
  <div class="defile"><table>
    <thead><tr><th>Écran</th><th>Rouges</th><th>Oranges</th><th>Bons</th><th>Part</th></tr></thead>
    <tbody><tr><td><a href="#partout">Partout (en-tête et plan)</a></td><td class="taille"><b class="tr">${communs.filter((b) => b.mm < 6).length}</b></td><td class="taille"><b class="to">${communs.filter((b) => b.mm >= 6 && b.mm < 7.5).length}</b></td><td class="taille">${communs.filter((b) => b.mm >= 7.5).length}</td><td class="barre"><span class="br" style="width:${communs.filter((b) => b.mm < 6).length / communs.length * 100}%"></span><span class="bo" style="width:${communs.filter((b) => b.mm >= 6 && b.mm < 7.5).length / communs.length * 100}%"></span><span class="bv" style="width:${communs.filter((b) => b.mm >= 7.5).length / communs.length * 100}%"></span></td></tr>${resume}</tbody>
  </table></div>
  <p class="note"><b>Une découverte en passant.</b> Nos essais automatiques ouvrent la tablette Windows en 1280 × 800, mais la vraie fenêtre fait 1113 × 696 (l'appli est agrandie de 15 % depuis la 0.267.0). Sur la vraie taille, la colonne des accroches d'Implanter et de Mesure rapide se tasse pour tout faire tenir : ses boutons tombent à 37 points (5 mm) au lieu des 60 prévus. Je propose de passer les essais à la vraie taille.</p>
</section>

<section id="partout">
  <h2>Partout : l'en-tête, le plan, le clavier</h2>
  <p>Ces boutons sont sur tous les écrans. Ils portent les numéros 1 à 7 sur chaque capture, je ne les répète pas plus bas.</p>
  ${capture('menu-1', 'En-tête et boutons du plan (ici sur le menu principal)', { communs: true })}
  <p>Les boutons du plan (Fond, Plan, Points, Seul, Coupe, +, −) font 6 à 6,5 mm : en orange. « 3D » est rouge parce qu'il est plus étroit (5,7 mm).</p>
  ${capture('clavier-1', 'Le clavier de Topo : touches de 7,9 × 7 mm (orange, presque bonnes), ◀ ▶ ✕ de 5,1 mm de haut (rouge)', { sansTableau: true })}
  <h3>Propositions</h3>
  <div class="props">
    ${maquette('E1', 'En-tête plus haut, boutons agrandis', 'Agrandir', '', 'La ligne du haut passe de 48 à 64 points, le bandeau du récepteur de 38 à 60. Tous les boutons de l\'en-tête font alors 7,3 mm au moins.', { html: '<div class="cadre maq bande"><div><img src="img/m-entete-A.jpg" alt="Maquette E1 : en-tête agrandi" loading="lazy" width="1484" height="928" /></div></div>', plus: ['Rien ne change de place, tout reste à un toucher.'], moins: ['L\'en-tête prend 38 points de plus : le plan et les panneaux perdent 5 % de hauteur sur tous les écrans.'] })}
    ${maquette('E2', 'Un seul bouton « Projet et listes » qui ouvre une liste', 'Liste', 'm-entete-B', 'Dossier, Listes, Drive, Main et Mode se rangent derrière un seul gros bouton. Il ouvre une liste aux lignes de 8,5 mm de haut, avec le nom en toutes lettres.', { plus: ['Cinq petits boutons deviennent un gros : l\'en-tête grandit à peine (+ 12 points pour un bouton de 7,5 mm ; sur la maquette il est encore dessiné à la hauteur d\'aujourd\'hui).', 'Chaque ligne dit ce qu\'elle fait (aujourd\'hui : des icônes sans texte).'], moins: ['Un toucher de plus pour changer de dossier ou de liste.', 'On ne voit plus d\'un coup d\'œil si Drive est connecté ou qui a la main (à montrer par une petite pastille sur le bouton).'] })}
    ${maquette('P1', 'Boutons du plan à 7,5 mm', 'Agrandir', 'm-menu-A', 'Fond, Plan, Points, Seul, 3D, Coupe et la colonne + / − passent à 56 points. C\'est le plan de cette maquette (elle montre aussi M1, plus bas).', { plus: ['Petit changement, valable sur tous les écrans.'], moins: ['La rangée passe sur deux lignes un peu plus tôt quand le plan est étroit.'] })}
  </div>
</section>

<section id="menu-principal">
  <h2>Menu principal</h2>
  ${capture('menu-1', 'Menu principal, en haut')}
  ${capture('menu-2', 'Menu principal, liste des applications descendue : les étoiles ★ (3,8 mm)')}
  <h3>Propositions</h3>
  <div class="props">
    ${maquette('M1', 'Agrandir le bandeau du projet et le pied, retirer les étoiles', 'Agrandir', 'm-menu-A', 'Épingle, Ouvrir, ＋ et le bouton de dossier passent à 7,5 mm. Réglages, Réduire et Fermer aussi. Le bouton liste ☰ des tuiles grandit. Les étoiles ★ quittent les tuiles : le favori se règle par un appui long sur la tuile.', { plus: ['Plus aucun bouton rouge sur le menu (hors en-tête).', 'Sans étoile, on ne risque plus de mettre un favori en voulant ouvrir l\'appli.'], moins: ['Le bandeau du projet est plus haut : on voit 2 rangées de tuiles au lieu de 3 avant de faire défiler.', 'L\'appui long est moins facile à découvrir qu\'une étoile.'] })}
    ${maquette('M2', 'Un bouton « Projet ▾ » qui ouvre une liste', 'Liste', '', 'Variante pour gagner de la place : Carte des projets, Ouvrir, Nouveau projet et Nouveau dossier passent dans une liste ouverte par un seul bouton, sur le même modèle que E2. Je n\'ai pas dessiné de maquette : elle ressemble à celle de E2.', { plus: ['Le bandeau du projet reste bas, on garde les 3 rangées de tuiles.'], moins: ['« Ouvrir » demande deux touchers au lieu d\'un, alors que c\'est le geste le plus courant du menu.'] })}
  </div>
</section>

<section id="lever">
  <h2>Lever</h2>
  ${capture('lever-1', '« Que lèves-tu ? » : rien de rouge, les cinq choix font 6,5 mm de haut (orange)')}
  ${capture('lever-2', 'Levé de stock en cours')}
  ${capture('lever-5', 'Levé de stock, liste des points ouverte : les × font 6 mm (orange)')}
  ${capture('lever-4', 'Levé chantier : la rangée des libellés')}
  <h3>Propositions</h3>
  <div class="props">
    ${maquette('L1', 'Libellés agrandis, sur plusieurs lignes', 'Agrandir', 'm-lever-A', 'Les libellés passent de 5,8 à 7,9 mm de haut et se rangent sur plusieurs lignes. La flèche › qui faisait défiler la rangée disparaît.', { plus: ['Toujours un seul toucher pour changer de libellé.', 'On voit tous les libellés d\'un coup, sans faire défiler.'], moins: ['Le bloc prend 3 lignes pour 9 libellés. Avec 20 libellés, il pousserait le reste hors de l\'écran.'] })}
    ${maquette('L2', 'Un bouton « Libellé » qui ouvre une grille', 'Fenêtre', 'm-lever-B', 'Le panneau montre seulement le libellé en cours. Un toucher ouvre une grille de grosses cases (9 mm), avec le nom entier au lieu de l\'abréviation.', { plus: ['Tient toujours, même avec beaucoup de libellés.', 'Noms entiers : « Chambre » au lieu de « Chamb. ».', '« Modifier la liste » y trouve une vraie place (aujourd\'hui : un ⚙ de 4,6 mm).'], moins: ['Deux touchers pour changer de libellé.'] })}
    ${maquette('L3', 'Lignes du levé et bande du bas agrandies', 'Agrandir', 'm-lever-C', 'La ligne « C-Stock-1 » qui ouvre la liste des points, les × de suppression, « Supprimer au doigt » et le nom du levé en bas passent à 7,5 mm. Pour le nom du levé, c\'est toute la case jaune qui réagit, pas seulement le texte.', { plus: ['Aucun changement d\'habitude.'], moins: ['La liste des points montre une ligne de moins à l\'écran.'] })}
  </div>
</section>

<section id="implanter">
  <h2>Implanter</h2>
  ${capture('imp-1', 'Choix du point : la colonne des accroches (11 boutons de 5 mm de haut)')}
  ${capture('imp-9', 'La liste des points à implanter : tout est rouge (noms de 4,3 mm de haut, ✕ de 5 mm)')}
  ${capture('imp-3', 'Guidage vers un point')}
  ${capture('imp-7', 'Guidage sur une ligne, bandeau ouvert')}
  ${capture('imp-8', 'Guidage sur une ligne, bandeau replié : seules la languette et la case « Voir toute la ligne » restent rouges')}
  <h3>Propositions</h3>
  <div class="props">
    ${maquette('I1', 'Accroches sur deux colonnes', 'Agrandir', 'm-imp-A', 'La colonne s\'élargit (de 96 à 202 points) et range les accroches deux par deux. Chaque bouton fait 12 × 8,7 mm.', { plus: ['Toujours un seul toucher pour changer d\'accroche.', 'Toutes les accroches restent visibles.'], moins: ['Le plan perd 106 points de large (10 %) pendant le choix du point.'] })}
    ${maquette('I2', 'Un bouton « Accroche » qui ouvre une grille', 'Fenêtre', 'm-imp-B', 'La colonne garde sa largeur et ne montre que 4 gros boutons : l\'accroche en cours, + Point, Liste, Proche. Toucher l\'accroche ouvre une grille avec une ligne d\'explication par accroche.', { plus: ['Le plan garde toute sa largeur.', 'Chaque accroche est expliquée : utile en mode Base ou pour un nouveau.'], moins: ['Deux touchers pour changer d\'accroche. Gênant si tu changes souvent (Sommet, puis Milieu, puis Point…).'] })}
    ${maquette('I3', 'Guidage vers un point : ligne de boutons agrandie', 'Agrandir', 'm-imp-C', '◀ 1, Proche, 3 ▶, ⚙, le champ H et « + À implanter » passent à 7,9 mm de haut.', { plus: ['Ce sont les boutons touchés en marchant, canne à la main : c\'est là que la taille compte le plus.'], moins: ['Le panneau grandit de 30 points. Sur l\'essai, les grandes flèches tiennent encore.'] })}
    ${maquette('I4', 'Guidage sur une ligne : boutons agrandis', 'Agrandir', 'm-imp-D', 'Inverser (drapeaux), ⚙, Toute / Segment, ◀ ▶ et la case « Voir toute la ligne » passent à 7,9 mm. La case à cocher elle-même grossit.', { plus: ['Même logique que I3.'], moins: ['Le nom de la ligne est un peu plus coupé (« 3 segmen… »).'] })}
    ${maquette('I5', 'Liste des points : une ligne par point', 'Liste', '', 'Dans la fenêtre « Points du projet », les noms sont aujourd\'hui de petites étiquettes côte à côte. Je propose une vraie liste : une ligne de 8,5 mm par point (nom à gauche, altitude à droite), le champ « Chercher » et le ✕ agrandis. Pas de maquette dessinée : c\'est le même modèle de lignes que E2.', { plus: ['Plus facile à viser, et on peut y montrer l\'altitude.'], moins: ['On voit moins de points à la fois (environ 6 par écran) : la recherche devient plus importante.'] })}
  </div>
</section>

<section id="contr-le">
  <h2>Contrôle</h2>
  ${capture('ctrl-2', 'Liste des points de contrôle')}
  ${capture('ctrl-3', 'Contrôle d\'un point : seul le ⚙ est rouge')}
  <h3>Proposition</h3>
  <div class="props">
    ${maquette('C1', 'Cartes des points plus grandes, photo à part', 'Agrandir', '', 'Le bouton photo (4 mm) est aujourd\'hui dans le coin de la carte du point : en le visant, on ouvre le contrôle. Je propose une carte plus large, avec un bouton photo de 7,9 mm bien séparé. Le ⚙ passe à 7,9 mm aussi.', { html: '<div class="mini"><div><span>Aujourd\'hui (photo 4 mm)</span><div class="carte-pc" style="width:168px;height:66px;padding:6px 8px"><span><b>PC1</b><small>jamais contrôlé</small></span><i style="width:30px;height:30px;align-self:flex-start">📷</i></div></div><div><span>Proposition C1 (photo 7,9 mm)</span><div class="carte-pc" style="width:250px;height:84px;padding:8px 10px 8px 14px"><span><b style="font-size:1.15rem">PC1</b><small>jamais contrôlé</small></span><i style="width:58px;height:58px;font-size:1.4rem">📷</i></div></div></div>', plus: ['Fini les touchers à côté.'], moins: ['Deux cartes par ligne au lieu de trois.'] })}
  </div>
</section>

<section id="mesure-rapide">
  <h2>Mesure rapide</h2>
  ${capture('mes-1', 'Mesure rapide avec trois points')}
  <h3>Proposition</h3>
  <div class="props">
    ${maquette('Q1', 'Accroches sur deux colonnes, cases agrandies', 'Agrandir', 'm-mes-A', 'Même idée que I1 : les accroches deux par deux (12 × 8,7 mm). Les cases « Figure fermée » et « Afficher les angles » passent à 7,9 mm. La variante « grille » I2 marcherait aussi ici.', { plus: ['Implanter et Mesure rapide gardent la même colonne : une seule habitude.'], moins: ['Le panneau des chiffres perd 106 points de large : les tableaux Côtés et Points sont plus serrés.'] })}
  </div>
</section>

<section id="annotation">
  <h2>Annotation</h2>
  ${capture('ann-2', 'Annotation en mode GNSS')}
  ${capture('ann-3', 'Annotation, réglage ⚙ ouvert')}
  <h3>Proposition</h3>
  <div class="props">
    ${maquette('A1', 'Champs côte à côte, boutons agrandis', 'Agrandir', 'm-ann-A', '« Nom libre » et « Remarque » passent de 5 à 7,9 mm de haut et se mettent côte à côte pour ne pas grossir la bande. ⚙ et « Photo GPS » passent à 7,9 mm.', { plus: ['La bande du bas garde sa hauteur.'], moins: ['Chaque champ est deux fois moins large : une longue remarque défile dans son champ.'] })}
  </div>
</section>

<section id="r-glages">
  <h2>Réglages</h2>
  ${capture('reg-1-1', 'Réglages › Affichage, en haut')}
  ${capture('reg-1-2', 'Réglages › Affichage, un peu plus bas : les puces (Normal, Petites…) font 5,2 mm')}
  ${capture('reg-2-1', 'Réglages › Libellés')}
  ${capture('reg-3-1', 'Réglages › Utilisateur')}
  ${capture('reg-4-1', 'Réglages › Récepteur')}
  <p>Un autre défaut sur une 7″ : le bloc « Boutons de la tablette » reste collé en bas de tous les onglets. Il ne laisse que 242 points de haut (3,3 cm) pour faire défiler les réglages.</p>
  <h3>Proposition</h3>
  <div class="props">
    ${maquette('G1', 'Un onglet « Tablette », puces agrandies', 'Agrandir + onglet', 'm-reg-A', '« Boutons de la tablette », la version et « Chercher une mise à jour » partent dans un nouvel onglet « Tablette ». Les réglages prennent toute la hauteur. Les puces et les onglets passent à 7,9 mm.', { plus: ['Presque deux fois plus de réglages visibles sans faire défiler.', 'Plus aucun rouge dans les Réglages (hors en-tête).'], moins: ['Six onglets au lieu de cinq : leurs noms sont un peu plus serrés.'] })}
  </div>
</section>

<section id="agrandir-tout">
  <h2>Et si on agrandissait tout de 20 % ?</h2>
  <p>C'est l'idée la plus simple : un réglage « petite tablette » qui grossit toute l'appli. J'ai essayé (la fenêtre vaut alors 928 × 580 points). Un bouton normal passe de 6 à 7,2 mm, le clavier devient bon.</p>
  ${capture('z-menu-1', 'Tout agrandi de 20 % : il reste des rouges, et les tuiles sont coupées', { sansTableau: true })}
  ${capture('z-clavier-1', 'Tout agrandi de 20 % : le clavier cache le bouton OK de la fenêtre', { sansTableau: true })}
  <ul class="bilan">
    <li class="plus">Un seul réglage, tout grossit d'un coup, textes compris.</li>
    <li class="moins">Il reste ${lire('z-menu-1').filter((b) => b.mm < 6).length} boutons rouges rien que sur le menu : les plus petits restent trop petits.</li>
    <li class="moins">L'écran n'a plus assez de place : le clavier cache le bouton OK, les tuiles du menu sont coupées. Au-delà de 23 %, l'appli bascule sur sa mise en page « écran étroit ».</li>
  </ul>
  <p><b>Mon avis :</b> pas seul. Mieux vaut agrandir les boutons un par un (propositions ci-dessus), et garder ce réglage comme option plus tard.</p>
</section>

<section id="choix">
  <h2>Mes conseils</h2>
  <p>Si je devais choisir, par ordre d'utilité sur le chantier :</p>
  <ol class="choix">
    <li><b><a href="#i3">I3</a> + <a href="#i4">I4</a></b> : les boutons du guidage d'Implanter. On les touche en marchant.</li>
    <li><b><a href="#i1">I1</a> + <a href="#q1">Q1</a></b> : accroches sur deux colonnes dans Implanter et Mesure rapide. Un seul toucher, gros boutons.</li>
    <li><b><a href="#l2">L2</a> + <a href="#l3">L3</a></b> : libellés du Levé chantier dans une grille, lignes et bande du bas agrandies.</li>
    <li><b><a href="#e2">E2</a> + <a href="#p1">P1</a></b> : un seul bouton dans l'en-tête, boutons du plan agrandis. Ça corrige 7 rouges sur tous les écrans à la fois.</li>
    <li><b><a href="#m1">M1</a>, <a href="#c1">C1</a>, <a href="#a1">A1</a>, <a href="#g1">G1</a></b> : menu, Contrôle, Annotation, Réglages.</li>
  </ol>
  <p class="note"><b>Deux questions avant de coder.</b> 1) Ces changements pour la tablette Windows seulement, ou aussi pour Topo Android ? 2) Tu avais refusé en novembre « les boutons à 44 points partout » (lot 1 de l'audit) : ici je propose d'aller plus loin (56 points) mais seulement sur les boutons listés. Dis-moi les numéros que tu gardes.</p>
  <p style="color:var(--doux);font-size:.9rem">Limites de l'audit : mode Expert, thème normal, projet d'essai (5 points, 1 plan DXF, 2 points de contrôle). Je n'ai pas mesuré les fenêtres ouvertes par les boutons (Fond, Plan, Points, Exporter…) ni les autres applis. Les maquettes sont faites sur la vraie appli, retouchée pour l'image : rien n'est codé.</p>
</section>
</main>
</body>
</html>
`;
writeFileSync(SORTIE, html);
console.log('page écrite', html.length, 'caractères');
