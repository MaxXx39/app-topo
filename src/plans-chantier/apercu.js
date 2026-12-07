// Plans de chantier (0.288.0) : petits aperçus dessinés devant chaque genre de ligne et de zone (la « légende » de la
// liste de choix) : le trait avec son motif (poteaux, chevrons, ELEC ⚡…), ou un carré de la couleur et de la transparence.
// Chaque fonction rend un morceau de SVG (texte) prêt à poser dans la page.
import { STYLES_LIGNE, CATEGORIES_ZONE, opaciteZone } from '../topo/plan-chantier.js';

const L = 120; // largeur de l'aperçu d'une ligne
const H = 18;

/** Éclair (électricité) centré en (x, y), tenant dans un carré de 10 px. */
const eclair = (x, y) => {
  const u = 0.85;
  const p = [[6, -6], [1.5, 1], [5, 1], [3, 7], [9, -1], [5.5, -1]].map(([a, b]) => `${(x + (a - 5) * u).toFixed(1)},${(y + b * u).toFixed(1)}`);
  return `<polygon points="${p.join(' ')}"/>`;
};

/** Aperçu SVG d'un genre de ligne (style de STYLES_LIGNE) : le trait, ses tirets et son motif. */
export function apercuLigne(style, couleur = style.couleur) {
  const y = H / 2;
  const ep = Math.min(4, Math.max(1.2, style.epaisseurMm * 3.4));
  const dash = style.tirets.length ? ` stroke-dasharray="${style.tirets.map((t) => (t * 1.5).toFixed(1)).join(' ')}"` : '';
  const m = style.motif;
  let marques = '';
  const trou = (x, w) => `<rect x="${(x - w / 2).toFixed(1)}" y="2" width="${w.toFixed(1)}" height="${H - 4}" fill="var(--surface, #fff)"/>`;
  if (m?.type === 'poteau') {
    for (let x = 8; x < L; x += 18) marques += `<rect x="${x - 1.6}" y="${y - 5}" width="3.2" height="10" fill="#fff" stroke="${couleur}" stroke-width="1.2"/>`;
  } else if (m?.type === 'chevron') {
    for (const x of [22, 60, 98]) marques += `${trou(x, 14)}<polyline points="${x - 3},${y - 5} ${x + 3},${y} ${x - 3},${y + 5}" fill="none" stroke="${couleur}" stroke-width="1.8"/>`;
  } else if (m?.type === 'double') {
    for (const x of [32, 90]) {
      marques += `${trou(x, 22)}<polyline points="${x - 1},${y - 5} ${x - 6},${y} ${x - 1},${y + 5}" fill="none" stroke="${couleur}" stroke-width="1.8"/>`
        + `<polyline points="${x + 1},${y - 5} ${x + 6},${y} ${x + 1},${y + 5}" fill="none" stroke="${couleur}" stroke-width="1.8"/>`;
    }
  } else if (m?.type === 'gba') {
    marques += `<rect x="2" y="${y - 4.5}" width="${L - 4}" height="9" rx="2" fill="#c4cad0" stroke="#334155" stroke-width="1"/>`;
    for (let x = 32; x < L - 2; x += 30) marques += `<line x1="${x}" y1="${y - 4.5}" x2="${x}" y2="${y + 4.5}" stroke="#475569" stroke-width="1"/>`;
  } else if (m?.type === 'echafaudage') {
    marques += `<rect x="2" y="${y - 5}" width="${L - 4}" height="10" fill="#e2e8f0" stroke="#475569" stroke-width="1"/>`;
    for (let x = 2; x < L - 2; x += 20) marques += `<line x1="${x}" y1="${y - 5}" x2="${x}" y2="${y + 5}" stroke="#64748b"/><line x1="${x}" y1="${y - 5}" x2="${Math.min(L - 2, x + 20)}" y2="${y + 5}" stroke="#64748b"/><line x1="${x}" y1="${y + 5}" x2="${Math.min(L - 2, x + 20)}" y2="${y - 5}" stroke="#64748b"/>`;
  } else if (m?.type === 'filet') {
    marques += `<rect x="2" y="${y - 4}" width="${L - 4}" height="8" fill="${couleur}" fill-opacity="0.25"/>`;
    for (let x = 4; x < L - 4; x += 6) marques += `<line x1="${x}" y1="${y - 4}" x2="${x + 3}" y2="${y + 4}" stroke="${couleur}" stroke-width="1"/>`;
  } else if (m?.type === 'cloture') {
    marques += `<rect x="2" y="${y - 3}" width="${L - 4}" height="6" fill="#f2a20c" stroke="#7a4b00" stroke-width="0.8"/>`;
    for (let x = 6; x < L - 4; x += 8) marques += `<line x1="${x}" y1="${y - 3}" x2="${x + 8}" y2="${y + 3}" stroke="#7a4b00" stroke-width="0.6"/><line x1="${x}" y1="${y + 3}" x2="${x + 8}" y2="${y - 3}" stroke="#7a4b00" stroke-width="0.6"/>`;
    for (const x of [8, 58, 108]) marques += `<rect x="${x - 2.5}" y="${y - 5}" width="5" height="10" fill="#3a3f45"/>`;
  } else if (m?.type === 'lattes') {
    for (const dy of [-2.6, 2.6]) {
      marques += `<rect x="2" y="${y + dy - 2}" width="${L - 4}" height="4" fill="#f8fafc" stroke="#334155" stroke-width="0.6"/>`;
      for (let x = 2; x < L - 6; x += 12) marques += `<rect x="${x}" y="${y + dy - 2}" width="6" height="4" fill="#d63a3a"/>`;
    }
  } else if (m?.type === 'pieton') {
    marques += `<rect x="2" y="${y - 5}" width="${L - 4}" height="10" fill="#22c55e" fill-opacity="0.28" stroke="${couleur}" stroke-width="1"/>`;
    for (let x = 20; x < L - 8; x += 30) marques += `<g stroke="${couleur}" stroke-width="1.1" fill="${couleur}" stroke-linecap="round"><circle cx="${x}" cy="${y - 3.2}" r="1.3"/><path d="M${x} ${y - 1.8}V${y + 0.8}M${x} ${y - 1.2}L${x + 2} ${y + 0.4}M${x} ${y - 1.2}L${x - 1.8} ${y + 0.4}M${x} ${y + 0.8}L${x + 2} ${y + 3.6}M${x} ${y + 0.8}L${x - 1.6} ${y + 3.6}" fill="none"/></g>`;
  } else if (m?.type === 'haie') {
    const vert = ['#4d8f3a', '#6fae4f', '#3a7a2e'];
    for (let x = 6, i = 0; x < L - 2; x += 8, i++) marques += `<circle cx="${x}" cy="${y + (i % 2 ? 1 : -1)}" r="${[6, 5.2, 5.7][i % 3]}" fill="${vert[i % 3]}" stroke="#2f5e22" stroke-width="0.6"/>`;
  } else if (m?.type === 'palplanches') {
    let d = `M2 ${y - 3}`;
    for (let x = 2; x < L - 6; x += 14) d += `H${x + 5}L${x + 7} ${y + 3}H${x + 12}L${x + 14} ${y - 3}`;
    marques += `<path d="${d}" fill="none" stroke="${couleur}" stroke-width="1.6" stroke-linejoin="miter"/>`;
  } else if (m?.type === 'berlinoise') {
    marques += `<rect x="2" y="${y - 2.5}" width="${L - 4}" height="5" fill="#b88955" stroke="#475569" stroke-width="0.6"/>`;
    for (let x = 8; x < L - 4; x += 22) marques += `<path d="M${x - 2.5} ${y - 5}H${x + 2.5}M${x - 2.5} ${y + 5}H${x + 2.5}M${x} ${y - 5}V${y + 5}" stroke="${couleur}" stroke-width="1.6" fill="none"/>`;
  } else if (m?.type === 'pieux') {
    for (let x = 7, i = 0; x < L - 2; x += 9, i++) marques += `<circle cx="${x}" cy="${y}" r="6" fill="${i % 2 ? 'rgba(148,163,184,0.55)' : 'rgba(71,85,105,0.55)'}" stroke="${couleur}" stroke-width="0.8"/>`;
  } else if (m?.type === 'rail') {
    marques += `<rect x="2" y="${y - 7}" width="${L - 4}" height="14" fill="#9c9488"/><rect x="2" y="${y - 5.5}" width="${L - 4}" height="11" fill="#bdb5a8"/>`;
    for (let x = 4; x < L - 2; x += 5) marques += `<rect x="${x}" y="${y - 4}" width="2" height="8" fill="#8b8f93"/>`;
    for (const dy of [-2.4, 2.4]) marques += `<line x1="2" y1="${y + dy}" x2="${L - 2}" y2="${y + dy}" stroke="${couleur}" stroke-width="1.2"/>`;
  } else if (m?.type === 'heras') {
    for (let x = 10; x < L; x += 36) marques += `<line x1="${x}" y1="${y - 5}" x2="${x}" y2="${y + 5}" stroke="#334155" stroke-width="2.4"/><circle cx="${x}" cy="${y}" r="1.8" fill="#cbd5e1"/>`;
  } else if (m?.type === 'texte') {
    const w = m.texte.length * 6 + (m.eclair ? 10 : 0) + 6;
    const xs = w > 50 ? [60] : [32, 90];
    for (const x of xs) {
      marques += trou(x, w);
      if (m.eclair) marques += `<g fill="${couleur}">${eclair(x - w / 2 + 8, y)}</g>`;
      marques += `<text x="${(x + (m.eclair ? 5 : 0)).toFixed(1)}" y="${y + 3.2}" text-anchor="middle" font-size="9.5" font-weight="600" font-family="system-ui, sans-serif" fill="${couleur}">${m.texte}</text>`;
    }
  }
  return `<svg class="apercu-genre" viewBox="0 0 ${L} ${H}" width="${L}" height="${H}" aria-hidden="true">`
    + `<path d="M2 ${y}H${L - 2}" stroke="${couleur}" stroke-width="${ep.toFixed(1)}"${dash} fill="none"/>${marques}</svg>`;
}

/** Aperçu SVG d'un genre de zone : un rectangle de sa couleur, fond transparent (opacité en %, 20 au départ), contour. */
export function apercuZone(categorie, opacite = 20) {
  const c = CATEGORIES_ZONE.find((x) => x.cle === categorie) ?? CATEGORIES_ZONE[0];
  const o = opaciteZone({ opacite });
  const contour = categorie === 'emprise' ? 2.6 : 1.4;
  return `<svg class="apercu-genre" viewBox="0 0 40 18" width="40" height="18" aria-hidden="true">`
    + `<rect x="2" y="2" width="36" height="14" rx="2" fill="${c.couleur}" fill-opacity="${o}" stroke="${c.couleur}" stroke-width="${contour}"/></svg>`;
}

/**
 * Liste de choix d'un genre, avec l'aperçu devant chaque nom. type : 'ligne' ou 'zone' ; valeur : la clé choisie ;
 * cible : 'outil' (réglage de l'outil) ou 'objet' (élément choisi) ; l'événement est géré par la page (data-genre).
 */
export function listeGenres(type, valeur, cible, echapper) {
  const genres = type === 'zone' ? CATEGORIES_ZONE : STYLES_LIGNE;
  return `<div class="liste-genres" role="listbox" aria-label="Genre de ${type === 'zone' ? 'zone' : 'ligne'}">${genres.map((g) => `
    <button type="button" role="option" aria-selected="${g.cle === valeur}" class="${g.cle === valeur ? 'actif' : ''}" data-genre="${type}" data-cible="${cible}" data-valeur="${g.cle}">
      ${type === 'zone' ? apercuZone(g.cle) : apercuLigne(g)}<span>${echapper(g.nom)}</span></button>`).join('')}</div>`;
}
