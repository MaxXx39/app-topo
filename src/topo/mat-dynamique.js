// Plans de chantier (0.411.0, demande n° 60) : mâts réglables en 2D et en 3D : pylône électrique (treillis), mât
// d'éclairage (candélabre) et mât de caténaire CFF, avec la hauteur au choix. Vus de dessus en 2D ; la hauteur sert à la 3D
// et est écrite à côté du bloc. Dessins et proportions indicatifs (pas des dimensions de fiche technique) : À VALIDER.
import { rectArrondi, cercle, epais, plein, trait, piece, texte } from './symboles-outils.js';
import { versSymbole } from './symboles-retouches.js';

export const CLE_MAT = 'dyn:mat';
export const GENRES_MAT = [['pylone', 'Pylône électrique'], ['eclairage', 'Mât d\'éclairage (candélabre)'], ['cff', 'Mât CFF (caténaire)']];
/** Hauteur (m) : départ, mini, maxi, selon le genre. */
export const HAUTEUR_MAT = { pylone: { depart: 40, min: 10, max: 90 }, eclairage: { depart: 10, min: 3, max: 40 }, cff: { depart: 8, min: 5, max: 15 } };
const GALVA = '#9aa3ab';
const FONCE = '#4b5563';
const memoire = new Map();

/** Réglages valides d'un mât posé : { genre, hauteur (m), bras (éclairage : 1 ou 2 crosses) }. */
export function reglagesMat(o = {}) {
  const genre = HAUTEUR_MAT[o.genre] ? o.genre : 'pylone';
  const lim = HAUTEUR_MAT[genre];
  const hauteur = Math.min(lim.max, Math.max(lim.min, Number(o.hauteur) || lim.depart));
  return { genre, hauteur: Math.round(hauteur * 10) / 10, bras: Number(o.bras) === 2 ? 2 : 1 };
}

/** Côté de la base d'un pylône (m) selon sa hauteur : environ 1 / 6 de la hauteur, 2 m au moins. */
export const basePylone = (h) => Math.max(2, Math.round((h / 6) * 10) / 10);
/** Longueur totale des traverses d'un pylône (m) : environ la moitié de la hauteur. */
export const traversePylone = (h) => Math.max(6, Math.round(h * 0.5 * 10) / 10);
/** Longueur de la crosse d'un mât d'éclairage (m). */
export const crosseEclairage = (h) => Math.min(3, Math.max(0.8, Math.round(h * 0.15 * 10) / 10));
/** Longueur de la console d'un mât CFF (m), vers la voie (côté −y du bloc). */
export const CONSOLE_CFF = 3.2;

/** Primitives 2D (vue de dessus, centrée sur le pied du mât). */
function primitivesMat(r) {
  const res = [];
  const h = r.hauteur;
  if (r.genre === 'pylone') {
    const b = basePylone(h);
    const t = traversePylone(h) / 2;
    // Base carrée en treillis : contour, diagonales, 4 pieds (massifs de fondation).
    res.push(plein('#e5e7eb', 'peinture', rectArrondi(-b / 2, -b / 2, b / 2, b / 2)));
    res.push(trait([[-b / 2, -b / 2], [b / 2, -b / 2], [b / 2, b / 2], [-b / 2, b / 2]], true, FONCE));
    res.push(trait([[-b / 2, -b / 2], [b / 2, b / 2]], false, FONCE), trait([[-b / 2, b / 2], [b / 2, -b / 2]], false, FONCE));
    const p = b * 0.12;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) res.push(...piece('#9b9b96', 'beton', rectArrondi(sx * b / 2 - p, sy * b / 2 - p, sx * b / 2 + p, sy * b / 2 + p), FONCE));
    // Fût (sommet vu de dessus) et traverses en treillis de part et d'autre.
    res.push(...piece(GALVA, 'metal', rectArrondi(-b * 0.15, -b * 0.15, b * 0.15, b * 0.15), FONCE));
    const e = Math.max(0.6, b * 0.16);
    res.push(...piece(GALVA, 'metal', rectArrondi(-t, -e / 2, t, e / 2), FONCE));
    for (let x = -t; x < t - 0.01; x += e * 1.5) res.push(trait([[x, -e / 2], [Math.min(t, x + e * 1.5), e / 2]], false, FONCE));
    // Isolateurs au bout des traverses.
    for (const sx of [-1, 1]) res.push(...piece('#7c3aed', 'peinture', cercle(sx * (t - e * 0.4), 0, e * 0.35, 12), '#3b1d74'));
  } else if (r.genre === 'eclairage') {
    const c = crosseEclairage(h);
    res.push(...piece('#9b9b96', 'beton', rectArrondi(-0.35, -0.35, 0.35, 0.35, 0.05), FONCE)); // socle
    for (const s of r.bras === 2 ? [-1, 1] : [1]) {
      res.push(...piece(GALVA, 'metal', epais([[0, 0], [s * c, 0]], 0.1), FONCE));
      res.push(...piece('#374151', 'metal', rectArrondi(s * c - 0.3, -0.14, s * c + 0.3, 0.14, 0.06), '#111827'));
      res.push(plein('#fde68a', 'peinture', rectArrondi(s * c - 0.22, -0.08, s * c + 0.22, 0.08, 0.04)));
    }
    res.push(...piece(GALVA, 'metal', cercle(0, 0, 0.15, 16), FONCE)); // fût
  } else {
    // Mât CFF : profil en H, socle béton, console vers la voie (−y) avec le fil de contact.
    res.push(...piece('#9b9b96', 'beton', rectArrondi(-0.5, -0.5, 0.5, 0.5, 0.05), FONCE));
    res.push(plein('#6b7280', 'metal', [[-0.15, -0.16], [0.15, -0.16], [0.15, -0.12], [0.02, -0.12], [0.02, 0.12], [0.15, 0.12], [0.15, 0.16], [-0.15, 0.16], [-0.15, 0.12], [-0.02, 0.12], [-0.02, -0.12], [-0.15, -0.12]]));
    res.push(...piece(GALVA, 'metal', epais([[0, -0.16], [0, -CONSOLE_CFF]], 0.09), FONCE));
    res.push(...piece('#b45309', 'peinture', rectArrondi(-0.07, -0.5, 0.07, -0.3, 0.03), '#78350f')); // isolateur
    res.push(trait([[-1.5, -CONSOLE_CFF + 0.2], [1.5, -CONSOLE_CFF + 0.2]], false, '#b45309')); // fil de contact (bout)
  }
  // Hauteur écrite à côté (lisible sur le plan et le PDF).
  const dx = r.genre === 'pylone' ? basePylone(h) / 2 + 1 : 1.2;
  res.push(texte(`H ${h.toFixed(1)} m`, dx, r.genre === 'pylone' ? basePylone(h) / 2 + 0.6 : 0.8, r.genre === 'pylone' ? Math.max(0.8, basePylone(h) * 0.12) : 0.45));
  return res;
}

/** Symbole { cle, nom, primitives, boite… } d'un mât posé (recalculé depuis ses réglages, comme le portail). */
export function matDynamique(o = {}) {
  const r = reglagesMat(o);
  const cle = `${r.genre}|${r.hauteur}|${r.bras}`;
  if (memoire.has(cle)) return memoire.get(cle);
  if (memoire.size > 80) memoire.clear();
  const nom = `${GENRES_MAT.find(([v]) => v === r.genre)[1].replace(/ \(.*\)/, '')} ${r.hauteur.toFixed(1)} m`;
  const sym = versSymbole(nom, 'Installations', primitivesMat(r), { prefixe: 'dyn:', centre: false });
  memoire.set(cle, { ...sym, cle: CLE_MAT, nom, prises: [[0, 0]] });
  return memoire.get(cle);
}
