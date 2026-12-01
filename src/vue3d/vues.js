// Vues enregistrées de la 3D (0.373.0, décision du 30.11 : « tout est enregistré, pour tout le monde ») : rangées dans le
// projet (projet.vues3d), donc partagées par Drive avec le projet. Une vue = la caméra (MN95, m) et tous les réglages de la
// fenêtre (éléments cachés, transparences, images, fond, grille, axes, hauteurs, couleurs).
import { nouvelIdentifiant } from '../topo/surface.js';

/** Réglages gardés dans une vue (et seulement eux). */
const CLES = ['fond', 'grille', 'axes', 'exageration', 'couleurs', 'cachees', 'opacites', 'images', 'etiquettes']; // 0.384.0 : étiquettes montrées ou non

/** Nouvelle vue : { id, nom, camera: { position, cible }, reglages, creeLe, creePar }. */
export function nouvelleVue3d({ nom, camera, reglages, auteur = '', maintenant = new Date() }) {
  return {
    id: nouvelIdentifiant(),
    nom,
    camera: structuredClone(camera),
    reglages: structuredClone(Object.fromEntries(CLES.filter((c) => reglages[c] !== undefined).map((c) => [c, reglages[c]]))),
    creeLe: maintenant.toISOString(),
    creePar: auteur,
  };
}

/** Réglages à appliquer pour une vue : ceux de la vue par-dessus les réglages actuels (une vue ancienne peut en manquer). */
export function reglagesDeLaVue(vue, actuels) {
  return { ...actuels, ...structuredClone(vue.reglages ?? {}) };
}
