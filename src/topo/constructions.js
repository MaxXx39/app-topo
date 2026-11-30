// Lignes de construction communes (0.377.0, demande du 30.11 : « les mêmes lignes de construction que Plans de chantier »
// dans Métré, puis Plateformes et Lever). Une ligne = { id, p: [[est, nord], …] (2 points ou plus, m, MN95), couleur }.
// Elles servent seulement à l'accroche et au dessin : rien n'est mesuré dessus.
// Calculs sans écran ; l'outil (boutons, clics, dessin) est dans plan/outils-construction.js.
import { prolongerPolyligne, ajusterPolyligne, couperPolyligne } from './modifier-plan.js';
import { decalerPolyligne } from './plan-chantier.js';

const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** Ortho : le point pos est ramené sur l'horizontale ou la verticale qui passe par « depuis » (la plus proche). */
export function orthoDepuis(depuis, pos) {
  if (!depuis) return pos;
  return Math.abs(pos[0] - depuis[0]) >= Math.abs(pos[1] - depuis[1]) ? [pos[0], depuis[1]] : [depuis[0], pos[1]];
}

/** Pied de t sur le segment [a, b] : { u (0 à 1), point, d (m) }. */
export function piedSurSegment(a, b, t) {
  const r = [b[0] - a[0], b[1] - a[1]];
  const l2 = r[0] * r[0] + r[1] * r[1];
  const u = l2 < 1e-12 ? 0 : Math.min(1, Math.max(0, ((t[0] - a[0]) * r[0] + (t[1] - a[1]) * r[1]) / l2));
  const point = [a[0] + r[0] * u, a[1] + r[1] * u];
  return { u, point, d: distance(point, t) };
}

/** Ligne la plus proche du point t à moins de tol (m) : { i (indice), segment, d } ou null. */
export function ligneProche(lignes, t, tol) {
  let meilleure = null;
  (lignes ?? []).forEach((l, i) => {
    for (let k = 0; k + 1 < (l.p?.length ?? 0); k++) {
      const { d } = piedSurSegment(l.p[k], l.p[k + 1], t);
      if (d <= tol && (!meilleure || d < meilleure.d)) meilleure = { i, segment: k, d };
    }
  });
  return meilleure;
}

/** Côté de t par rapport à la ligne (son segment le plus proche) : +1 = à gauche en suivant la ligne, −1 = à droite. */
export function coteDe(ligne, t) {
  let meilleur = null;
  for (let k = 0; k + 1 < ligne.p.length; k++) {
    const pied = piedSurSegment(ligne.p[k], ligne.p[k + 1], t);
    if (!meilleur || pied.d < meilleur.d) meilleur = { ...pied, k };
  }
  const [a, b] = [ligne.p[meilleur.k], ligne.p[meilleur.k + 1]];
  const vectoriel = (b[0] - a[0]) * (t[1] - a[1]) - (b[1] - a[1]) * (t[0] - a[0]);
  return vectoriel >= 0 ? 1 : -1;
}

/** Ligne décalée de d mètres (d > 0) du côté où se trouve le point t. Renvoie les nouveaux points. */
export function decalerVers(ligne, d, t) {
  return decalerPolyligne(ligne.p, Math.abs(d) * coteDe(ligne, t)).map(([e, n]) => [Math.round(e * 1000) / 1000, Math.round(n * 1000) / 1000]);
}

/** Croisement du rayon (départ e, direction d unité) avec le segment [a, b] : distance s > 0 le long du rayon, ou null. */
function rayonSegment(e, d, a, b) {
  const u = [b[0] - a[0], b[1] - a[1]];
  const det = d[0] * u[1] - d[1] * u[0];
  if (Math.abs(det) < 1e-12) return null;
  const w = [a[0] - e[0], a[1] - e[1]];
  const s = (w[0] * u[1] - w[1] * u[0]) / det;
  const k = (w[0] * d[1] - w[1] * d[0]) / det;
  return s > 1e-6 && k >= -1e-9 && k <= 1 + 1e-9 ? s : null;
}

/**
 * Prolonger : le bout de la ligne le plus proche du clic t est allongé jusqu'à la première ligne « limite » qu'il rencontre
 * (limites = autres lignes [[e, n], …]). Sans limite rencontrée : null.
 */
export function prolongerJusqua(points, t, limites) {
  if (points.length < 2) return null;
  const finit = distance(t, points.at(-1)) < distance(t, points[0]);
  const e = finit ? points.at(-1) : points[0];
  const avant = finit ? points.at(-2) : points[1];
  const l = distance(e, avant);
  if (l < 1e-9) return null;
  const d = [(e[0] - avant[0]) / l, (e[1] - avant[1]) / l];
  let meilleur = null;
  for (const lim of limites ?? []) {
    for (let k = 0; k + 1 < lim.length; k++) {
      const s = rayonSegment(e, d, lim[k], lim[k + 1]);
      if (s != null && (!meilleur || s < meilleur.s)) meilleur = { s, droite: [lim[k], lim[k + 1]] };
    }
  }
  return meilleur ? prolongerPolyligne(points, t, meilleur.droite) : null;
}

/**
 * Ajuster : coupe la ligne à la limite qui la traverse le plus près du clic t et enlève le morceau touché (côté du clic).
 * Renvoie les points gardés, ou null si aucune limite ne la traverse.
 */
export function ajusterA(points, t, limites) {
  let meilleur = null;
  for (const lim of limites ?? []) {
    for (let k = 0; k + 1 < lim.length; k++) {
      const res = ajusterPolyligne(points, t, [lim[k], lim[k + 1]]);
      if (!res) continue;
      // Garder la coupe la plus proche du clic (le morceau enlevé est le plus court possible du côté du clic).
      const enleve = Math.abs(longueur(points) - longueur(res));
      const croise = traverse(points, lim[k], lim[k + 1]);
      if (croise && (!meilleur || enleve < meilleur.enleve)) meilleur = { res, enleve };
    }
  }
  return meilleur?.res ?? null;
}

/** Couper : la ligne est coupée au point le plus proche du clic ; renvoie [début, fin] ou null. */
export function couperA(points, t) {
  return couperPolyligne(points, t);
}

function longueur(points) {
  let s = 0;
  for (let k = 0; k + 1 < points.length; k++) s += distance(points[k], points[k + 1]);
  return s;
}

/** Vrai si le segment [a, b] (borné) traverse la ligne. */
function traverse(points, a, b) {
  for (let k = 0; k + 1 < points.length; k++) {
    const p = points[k], q = points[k + 1];
    const d1 = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    const d2 = (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]);
    const d3 = (q[0] - p[0]) * (a[1] - p[1]) - (q[1] - p[1]) * (a[0] - p[0]);
    const d4 = (q[0] - p[0]) * (b[1] - p[1]) - (q[1] - p[1]) * (b[0] - p[0]);
    if (d1 * d2 <= 0 && d3 * d4 <= 0) return true;
  }
  return false;
}

/** Lignes de construction pour l'accroche (format de topo/accroche.js) : [{ points: [{ est, nord, altitude }], ferme }]. */
export function lignesPourAccroche(lignes) {
  return (lignes ?? []).filter((l) => l.p?.length >= 2).map((l) => ({ points: l.p.map(([est, nord]) => ({ est, nord, altitude: null })), ferme: false }));
}
