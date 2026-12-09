// 0.482.0 (n° 153, « harmoniser dans toutes les applis où il y a du dessin ») : point pris par un clic de dessin, avec les
// accroches choisies (boutons de la bande du bas) et l'Ortho, la même règle que Plans de chantier :
// 1) point levé (si « Point » est allumé) ; 2) sommet, milieu, croisement, centre de cercle (0.484.0), perpendiculaire, sur la ligne (dans cet ordre,
// seulement ceux allumés) ; 3) sinon, Ortho (direction du repère ou ses perpendiculaires depuis le point d'avant) ; sinon null.
// Coordonnées MN95 (m) ; tolérance en m.
import { accrocher, piedPerpendiculaire } from './accroche.js';
import { pointOrthoDepuis } from './ortho.js';

export const MODES_ACCROCHE_DESSIN = ['point', 'sommet', 'milieu', 'ligne', 'croisement', 'perpendiculaire', 'centre'];

/**
 * position { est, nord } ; accroches : Set des modes allumés ; points : points levés [{ est, nord }] ;
 * sources : { lignes, cercles, points } (voir sourcesDesPlans) ; dernier : point d'avant { est, nord } ou null ;
 * ortho : { actif, angle (degrés depuis l'Est, 0 = N S E O) }.
 * Renvoie { est, nord, altitude (celle de l'accroche, ou null), mode } (mode = 'point', 'sommet'…, 'ortho') ou null (point libre).
 */
export function pointAccrocheDessin({ position, tolerance, accroches, points = [], sources = { lignes: [] }, dernier = null, ortho = null }) {
  if (accroches.has('point')) {
    const t = accrocher('point', position, tolerance, { points });
    if (t) return { est: t.est, nord: t.nord, altitude: t.altitude ?? null, nom: t.nom ?? '', mode: 'point' };
  }
  for (const mode of ['sommet', 'milieu', 'croisement', 'centre', 'perpendiculaire', 'ligne']) {
    if (!accroches.has(mode)) continue;
    if (mode === 'perpendiculaire') {
      if (!dernier) continue;
      const pied = piedPerpendiculaire(dernier, position, tolerance, sources.lignes ?? []);
      if (pied) return { est: pied.est, nord: pied.nord, altitude: null, mode };
      continue;
    }
    const t = accrocher(mode, position, tolerance, sources);
    if (t) return { est: t.est, nord: t.nord, altitude: t.altitude ?? null, mode };
  }
  if (ortho?.actif && dernier) {
    const o = pointOrthoDepuis(dernier, position, ortho.angle || 0);
    if (o) return { est: o.est, nord: o.nord, altitude: null, mode: 'ortho' };
  }
  return null;
}
