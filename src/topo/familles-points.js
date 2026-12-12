// 0.539.0 (n° 203, réponse « un tableau par famille ») : familles des points d'un levé chantier pour le tableau du PDF :
// chambres et ouvrages, tuyaux / fourreaux / câbles, autres points de réseau, bordures / caniveaux, autres points.
import { categorieDuLibelle } from './chantier.js';

/** Familles dans l'ordre du PDF : [clé, titre]. */
export const FAMILLES_POINTS = [
  ['ouvrages', 'Chambres et ouvrages'],
  ['conduites', 'Tuyaux, fourreaux et câbles'],
  ['reseau', 'Autres points de réseau'],
  ['routes', 'Bordures, caniveaux et routes'],
  ['autres', 'Autres points'],
];

/**
 * Famille d'un point (clé de FAMILLES_POINTS). libelle : le type du point dans la bibliothèque ({ ouvrage, reseau,
 * ligne, categorie… }) ou null (type inconnu). Un point sans attribut de chantier : « autres ».
 */
export function familleDuPoint(point, libelle) {
  const c = point?.chantier;
  if (!c) return 'autres';
  if (c.raccord || libelle?.ouvrage) return 'ouvrages';
  if (!libelle) return 'autres';
  const categorie = categorieDuLibelle(libelle);
  if (categorie === 'reseau') return libelle.ligne ? 'conduites' : 'reseau';
  if (categorie === 'routes') return 'routes';
  return 'autres';
}

/** Points rangés par famille : [{ cle, titre, points }] (familles vides retirées, ordre des points gardé). */
export function pointsParFamille(points, libelleDe) {
  const groupes = new Map(FAMILLES_POINTS.map(([cle]) => [cle, []]));
  for (const p of points) groupes.get(familleDuPoint(p, libelleDe(p.chantier?.libelle)))?.push(p);
  return FAMILLES_POINTS.map(([cle, titre]) => ({ cle, titre, points: groupes.get(cle) })).filter((g) => g.points.length > 0);
}
