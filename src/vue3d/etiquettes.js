// Étiquettes libres de la 3D (0.384.0, demande du 01.12) : on touche un endroit de la 3D et on tape un texte. Rangées dans
// le projet (projet.etiquettes3d), donc partagées par Drive avec le projet et montrées dans toutes les vues.
// Une étiquette : { id, texte, est, nord, altitude (MN95, m : le point touché), creeLe, creePar }.
import { nouvelIdentifiant } from '../topo/surface.js';

/** Longueur maximale du texte d'une étiquette. */
export const LONGUEUR_ETIQUETTE = 80;

/** Nouvelle étiquette au point touché (null si le texte est vide ou le point incomplet). */
export function nouvelleEtiquette3d({ texte, point, auteur = '', maintenant = new Date() }) {
  const t = String(texte ?? '').trim().slice(0, LONGUEUR_ETIQUETTE);
  if (!t || !Number.isFinite(point?.est) || !Number.isFinite(point?.nord) || !Number.isFinite(point?.altitude)) return null;
  const mm = (v) => Math.round(v * 1000) / 1000;
  return { id: nouvelIdentifiant(), texte: t, est: mm(point.est), nord: mm(point.nord), altitude: mm(point.altitude), creeLe: maintenant.toISOString(), creePar: auteur };
}

/** Étiquettes valables du projet (les autres sont ignorées, jamais de position inventée). */
export function etiquettesValables(liste) {
  return (Array.isArray(liste) ? liste : []).filter((e) => e && String(e.texte ?? '').trim() && [e.est, e.nord, e.altitude].every(Number.isFinite));
}
