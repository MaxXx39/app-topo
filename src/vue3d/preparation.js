// Préparation des éléments de la vue 3D (0.371.0, sans three.js : calculs simples, testés).
// Repère de la scène (celui de three.js) : x = Est − Est du centre, y = altitude − altitude du centre (vers le haut),
// z = −(Nord − Nord du centre) (le nord est « vers le fond »). Unités : m. Les grandes coordonnées MN95 sont ramenées
// près de 0 pour garder la précision de la carte graphique.
import { altitudeAUtiliser } from '../topo/altitude-reference.js';
import { draperLignes } from '../topo/drapage.js';

/** Fonds proposés dans la fenêtre 3D (clé, nom). */
export const CHOIX_FONDS = [['ciel', 'Ciel'], ['blanc', 'Blanc'], ['gris', 'Gris clair'], ['sombre', 'Gris foncé'], ['noir', 'Noir']];

/** Exagérations des hauteurs proposées (×). */
export const EXAGERATIONS_3D = [1, 1.5, 2, 3, 5];

/**
 * Cadre de tous les sommets : { centre: { est, nord, altitude }, taille (plus grand côté en plan, m), altMin, altMax }.
 * sommets : [{ est, nord, altitude }] (altitude manquante ignorée pour la hauteur). null s'il n'y a rien.
 */
export function cadreDesSommets(sommets) {
  let [eMin, eMax, nMin, nMax, aMin, aMax] = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
  for (const p of sommets) {
    if (!Number.isFinite(p?.est) || !Number.isFinite(p?.nord)) continue;
    eMin = Math.min(eMin, p.est);
    eMax = Math.max(eMax, p.est);
    nMin = Math.min(nMin, p.nord);
    nMax = Math.max(nMax, p.nord);
    if (Number.isFinite(p.altitude)) {
      aMin = Math.min(aMin, p.altitude);
      aMax = Math.max(aMax, p.altitude);
    }
  }
  if (!Number.isFinite(eMin)) return null;
  if (!Number.isFinite(aMin)) [aMin, aMax] = [0, 0];
  return {
    centre: { est: (eMin + eMax) / 2, nord: (nMin + nMax) / 2, altitude: (aMin + aMax) / 2 },
    taille: Math.max(eMax - eMin, nMax - nMin, 1),
    altMin: aMin,
    altMax: aMax,
  };
}

/** Point MN95 → [x, y, z] de la scène (exageration : hauteurs multipliées, à partir de l'altitude du centre). */
export function versScene(p, centre, exageration = 1) {
  return [p.est - centre.est, ((p.altitude ?? centre.altitude) - centre.altitude) * exageration, -(p.nord - centre.nord)];
}

/** [x, y, z] de la scène → { est, nord, altitude } (inverse de versScene). */
export function depuisScene([x, y, z], centre, exageration = 1) {
  return { est: x + centre.est, nord: -z + centre.nord, altitude: y / exageration + centre.altitude };
}

/**
 * Points posés selon la règle du Z (topo/altitude-reference.js) : Z proche du terrain = vrai Z, sinon sur la surface.
 * altitudeReference(est, nord) : altitude de la surface de référence ou null. Les points sans altitude possible sont retirés.
 */
export function pointsPoses(points, altitudeReference) {
  return points
    .map((p) => ({ ...p, ...altitudeAUtiliser(p.altitude, altitudeReference?.(p.est, p.nord) ?? null) }))
    .filter((p) => Number.isFinite(p.altitude));
}

/**
 * Lignes posées (plans DXF, cadastre…) : une ligne dont tous les sommets ont un Z proche du terrain garde ses Z ; les autres
 * (Z à 0, lignes 2D) sont posées sur la surface de référence (découpées tous les "pas" m), ou à plat sur l'altitude
 * "altitudeAPlat" s'il n'y a pas de surface sous elles. lignes : [{ points: [{ est, nord, altitude? }], couleur }].
 */
export function lignesPosees(lignes, altitudeReference, { pas = 1, altitudeAPlat = 0 } = {}) {
  const resultat = [];
  const aPoser = [];
  for (const ligne of lignes) {
    const aSonZ = ligne.points.length >= 2 && ligne.points.every((p) => {
      const ref = altitudeReference?.(p.est, p.nord) ?? null;
      return !altitudeAUtiliser(p.altitude, ref).posee && Number.isFinite(p.altitude) && p.altitude !== 0;
    });
    if (aSonZ) resultat.push(ligne);
    else aPoser.push(ligne);
  }
  if (aPoser.length === 0) return resultat;
  if (altitudeReference) resultat.push(...draperLignes(aPoser, altitudeReference, { pas }));
  else resultat.push(...aPoser.map((l) => ({ ...l, points: l.points.map((p) => ({ ...p, altitude: altitudeAPlat })) })));
  return resultat;
}

/** Pas de la grille au sol (m) : 1, 2, 5, 10, 20, 50… pour une dizaine de cases sur la taille de la scène. */
export function pasDeGrille(taille) {
  const brut = Math.max(taille, 1) / 10;
  const puissance = 10 ** Math.floor(Math.log10(brut));
  for (const f of [1, 2, 5, 10]) if (f * puissance >= brut) return f * puissance;
  return 10 * puissance;
}
