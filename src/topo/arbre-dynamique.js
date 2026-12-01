// Plans de chantier (0.378.0, demande du 01.12) : arbres réglables (feuillu, conifère, buisson), plusieurs teintes, taille
// de la couronne au choix, et « arbre à protéger » : une clôture ronde de panneaux dans le genre de la barrière Heras,
// mais rouge et plus épaisse (couleur, épaisseur et distance au tronc au choix). Dessins indicatifs, vus de dessus :
// À VALIDER par l'utilisateur. Le symbole est recalculé depuis les réglages de l'objet posé (comme le portail).
import { cercle, ellipse, epais, plein, trait, piece } from './symboles-outils.js';
import { versSymbole } from './symboles-retouches.js';

export const CLE_ARBRE = 'dyn:arbre';
export const GENRES_ARBRE = [['feuillu', 'Feuillu'], ['conifere', 'Conifère'], ['buisson', 'Buisson / haie isolée']];
/** Diamètre de la couronne (m) : départ, mini, maxi. */
export const DIAMETRE_ARBRE = { feuillu: { depart: 8, min: 1, max: 30 }, conifere: { depart: 5, min: 1, max: 20 }, buisson: { depart: 1.5, min: 0.3, max: 6 } };
/** Teintes de chaque genre : [couleur de la couronne, cœur plus clair, trait de contour]. */
export const TEINTES_ARBRE = {
  feuillu: [['vert', 'Vert', ['#4d8f3a', '#6fae4f', '#2f5e22']], ['clair', 'Vert clair', ['#7bb661', '#9bcf7f', '#4f8a3a']], ['fonce', 'Vert foncé', ['#2f6b2a', '#468a3d', '#1d4a1a']], ['automne', 'Automne', ['#c9822b', '#e0a24a', '#8a531a']], ['pourpre', 'Pourpre', ['#7a3b5e', '#9b5a7e', '#4d2038']]],
  conifere: [['vert', 'Vert', ['#2f6b4a', '#3f8a60', '#1d4a33']], ['bleute', 'Bleuté', ['#4a7a8c', '#6a9bad', '#2f5563']], ['fonce', 'Vert foncé', ['#1f4d36', '#2d6a4b', '#123324']]],
  buisson: [['vert', 'Vert', ['#4d8f3a', '#6fae4f', '#2f5e22']], ['clair', 'Vert clair', ['#7bb661', '#9bcf7f', '#4f8a3a']], ['fonce', 'Vert foncé', ['#2f6b2a', '#468a3d', '#1d4a1a']]],
};
export const CLOTURE_ARBRE = { couleur: '#dc2626', epaisseur: { depart: 0.5, min: 0.1, max: 2 }, marge: { depart: 1.5, min: 0.3, max: 15 } };
const PANNEAU = 3.5; // m, longueur d'un panneau (comme la barrière Heras)
const memoire = new Map();

/** Réglages valides d'un arbre posé : { genre, teinte, diametre, hauteur (m ou null), protege, marge (m, couronne → clôture), couleurCloture, epaisseurCloture (m) }. */
export function reglagesArbre(o = {}) {
  const genre = DIAMETRE_ARBRE[o.genre] ? o.genre : 'feuillu';
  const lim = DIAMETRE_ARBRE[genre];
  const diametre = Math.min(lim.max, Math.max(lim.min, Number(o.diametre) || lim.depart));
  const teinte = TEINTES_ARBRE[genre].some(([c]) => c === o.teinte) ? o.teinte : TEINTES_ARBRE[genre][0][0];
  const c = CLOTURE_ARBRE;
  const marge = Math.min(c.marge.max, Math.max(c.marge.min, Number(o.marge) || c.marge.depart));
  const epaisseur = Math.min(c.epaisseur.max, Math.max(c.epaisseur.min, Number(o.epaisseurCloture) || c.epaisseur.depart));
  const couleurCloture = /^#[0-9a-f]{6}$/i.test(o.couleurCloture ?? '') ? o.couleurCloture : c.couleur;
  // 0.382.0 : hauteur de l'arbre (m, 3D) tapée par l'utilisateur ; vide = d'après le diamètre
  const h = Number(o.hauteur);
  return { genre, teinte, diametre: Math.round(diametre * 100) / 100, hauteur: h > 0 ? Math.min(60, Math.round(h * 10) / 10) : null, protege: Boolean(o.protege), marge: Math.round(marge * 100) / 100, couleurCloture, epaisseurCloture: Math.round(epaisseur * 100) / 100 };
}

/** Couronne d'un arbre (primitives, centrée) : feuillu = lobes ronds, conifère = étoile à pointes, buisson = amas de boules. */
function couronne(genre, R, [k, clair, contour]) {
  const res = [];
  if (genre === 'conifere') {
    const pointes = [];
    for (let i = 0; i < 24; i++) {
      const a = (2 * Math.PI * i) / 24;
      const r = i % 2 ? R * 0.55 : R;
      pointes.push([r * Math.cos(a), r * Math.sin(a)]);
    }
    res.push(plein(k, 'peinture', pointes), trait(pointes, true, contour));
    res.push(plein(clair, 'peinture', cercle(0, 0, R * 0.32, 20)));
  } else if (genre === 'buisson') {
    const boules = [[0, 0, 0.62], [0.42, 0.18, 0.5], [-0.4, 0.22, 0.5], [0.1, -0.42, 0.52], [-0.28, -0.3, 0.42]];
    for (const [x, y, r] of boules) res.push(...piece(k, 'peinture', cercle(x * R, y * R, r * R, 20), contour));
    res.push(plein(clair, 'peinture', cercle(-0.12 * R, 0.1 * R, R * 0.28, 16)));
  } else {
    const lobes = [];
    for (let i = 0; i < 72; i++) {
      const a = (2 * Math.PI * i) / 72;
      const r = R * (0.9 + 0.1 * Math.cos(9 * a));
      lobes.push([r * Math.cos(a), r * Math.sin(a)]);
    }
    res.push(plein(k, 'peinture', lobes), trait(lobes, true, contour));
    res.push(plein(clair, 'peinture', cercle(-0.13 * R, 0.13 * R, R * 0.55, 24)));
    res.push(...piece('#6b4423', 'peinture', cercle(0, 0, Math.max(0.1, R * 0.07), 12), '#3f2814'));
  }
  return res;
}

/**
 * Clôture de protection : un anneau de panneaux de ~3,5 m (barrière Heras vue de dessus : bande, croix de contreventement,
 * pieds aux jonctions) à `rayon` m du tronc, bande de `epaisseur` m, de la couleur choisie.
 */
function clotureRonde(rayon, epaisseur, couleur) {
  const res = [];
  const n = Math.max(6, Math.round((2 * Math.PI * rayon) / PANNEAU));
  const sombre = '#450a0a';
  const pt = (i) => [rayon * Math.cos((2 * Math.PI * i) / n), rayon * Math.sin((2 * Math.PI * i) / n)];
  for (let i = 0; i < n; i++) {
    const [a, b] = [pt(i), pt(i + 1)];
    res.push(...piece(couleur, 'peinture', epais([a, b], epaisseur), sombre));
    // Croix de contreventement dans le panneau (traits fins)
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [ux, uy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    const [nx, ny] = [-uy * epaisseur * 0.35, ux * epaisseur * 0.35];
    res.push(trait([[a[0] + ux * l * 0.08 + nx, a[1] + uy * l * 0.08 + ny], [b[0] - ux * l * 0.08 - nx, b[1] - uy * l * 0.08 - ny]], false, sombre));
    res.push(trait([[a[0] + ux * l * 0.08 - nx, a[1] + uy * l * 0.08 - ny], [b[0] - ux * l * 0.08 + nx, b[1] - uy * l * 0.08 + ny]], false, sombre));
  }
  for (let i = 0; i < n; i++) { // pieds : une petite traverse en travers de la clôture à chaque jonction
    const [x, y] = pt(i);
    const [dx, dy] = [Math.cos((2 * Math.PI * i) / n), Math.sin((2 * Math.PI * i) / n)];
    const demi = epaisseur * 0.9;
    res.push(plein(sombre, 'peinture', epais([[x - dx * demi, y - dy * demi], [x + dx * demi, y + dy * demi]], Math.max(0.08, epaisseur * 0.3))));
  }
  return res;
}

/** Symbole { cle, nom, primitives, boite } d'un arbre posé (avec sa clôture s'il est à protéger). */
export function arbreDynamique(o = {}) {
  const r = reglagesArbre(o);
  const cle = `${r.genre}|${r.teinte}|${r.diametre}|${r.protege ? `${r.marge}|${r.couleurCloture}|${r.epaisseurCloture}` : '-'}`;
  if (memoire.has(cle)) return memoire.get(cle);
  if (memoire.size > 80) memoire.clear();
  const couleurs = TEINTES_ARBRE[r.genre].find(([c]) => c === r.teinte)[2];
  const R = r.diametre / 2;
  const prims = [...couronne(r.genre, R, couleurs), ...(r.protege ? clotureRonde(R + r.marge, r.epaisseurCloture, r.couleurCloture) : [])];
  const nom = `${r.protege ? 'Arbre à protéger' : GENRES_ARBRE.find(([v]) => v === r.genre)[1].replace(/ \/.*/, '')} ${r.diametre.toFixed(1)} m`;
  const sym = versSymbole(nom, 'Arbres', prims, { prefixe: 'dyn:', centre: true });
  memoire.set(cle, { ...sym, cle: CLE_ARBRE, nom, prises: [[0, 0]] });
  return memoire.get(cle);
}
void ellipse;
