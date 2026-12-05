// Nouveau 2D du bas des grues (0.431.0, demande n° 101, choix « les deux » du 03.12) : le pied (ancrage, croix, châssis
// roulant ou stabilisateurs), le mât et la couronne, vus de dessus, tirés des modèles 3D réalistes par
// outils-dev/pieds-grues-2d.mjs (plans-chantier/pieds-grues-2d.json). La flèche, les cercles et les charges restent ceux
// d'aujourd'hui (réglables). Une grue posée avec « nouveau2D » utilise ce pied ; les autres gardent l'ancien dessin.
import PIEDS from '../plans-chantier/pieds-grues-2d.json';
import { transformerPrimitives, chassisLibre, coteChassis, coteDuChassis } from './symboles.js';
import { bornesPrimitives } from './blocs-dxf.js';

const memoire = new Map();

/**
 * Primitives du pied d'une grue : genre 'tour' ou 'auto' ; type du pied (FA ancrage fixe, CB croix, UC châssis roulant,
 * ST stabilisateurs) ; c = écart des appuis (m) ; mat = côté du mât (m). Le pied livré le plus proche (même genre, même
 * type si possible), mis à l'échelle : par le côté du mât pour un ancrage fixe, par l'écart des appuis sinon.
 * Renvoie la liste des primitives (point de base = axe de la tour), ou null s'il n'y a aucun pied de ce genre.
 */
export function piedGrue2D(genre, type, c, mat) {
  const cle = `${genre}|${type}|${c}|${mat}`;
  if (memoire.has(cle)) return memoire.get(cle);
  const memeGenre = PIEDS.filter((p) => p.genre === genre);
  const candidats = memeGenre.filter((p) => p.type === type).length ? memeGenre.filter((p) => p.type === type) : memeGenre.filter((p) => p.type !== 'FA');
  let res = null;
  if (candidats.length) {
    const fixe = type === 'FA';
    const voulu = Number(fixe ? mat : c) || 0;
    const mesure = (p) => (fixe ? p.mat : p.c);
    const base = candidats.reduce((m, p) => (Math.abs(mesure(p) - voulu) < Math.abs(mesure(m) - voulu) ? p : m));
    const k = voulu > 0 ? voulu / mesure(base) : 1;
    res = Math.abs(k - 1) < 1e-6 ? base.primitives : transformerPrimitives(base.primitives, (x, y) => [Math.round(x * k * 1000) / 1000, Math.round(y * k * 1000) / 1000]);
  }
  memoire.set(cle, res);
  return res;
}

/**
 * Châssis d'une grue générique (« Grue à tour » / « Grue automontante » de la bibliothèque) : avec « nouveau2D », le pied
 * tiré de la 3D (croix pour une grue à tour, stabilisateurs pour une automontante) au côté choisi, avec sa cote ; sinon
 * le châssis de la bibliothèque (chassisLibre). Renvoie { primitives, cote } ou null (sans châssis).
 */
export function chassisDeLaGrue(bib, o) {
  const c = coteChassis(o.chassis);
  if (!o.nouveau2D || !c) return chassisLibre(bib, o.chassis);
  const genre = o.modele === 'auto' ? 'auto' : 'tour';
  const prims = piedGrue2D(genre, genre === 'auto' ? 'ST' : 'CB', c, 1.68);
  if (!prims) return chassisLibre(bib, o.chassis);
  const cle = `ch|${genre}|${c}`;
  if (!memoire.has(cle)) memoire.set(cle, { primitives: [...prims, ...coteDuChassis(c, bornesPrimitives(prims))], cote: c });
  return memoire.get(cle);
}
