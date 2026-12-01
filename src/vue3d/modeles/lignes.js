// Modèles 3D des lignes de Plans de chantier (0.381.0) : un tronçon le long d'une polyligne [[x, y]…] (m, repère du plan).
import * as THREE from 'three';
import { modeleDepuis2D } from './depuis-2d.js';

/** Constructeurs par genre de ligne : (points, style) → THREE.Group. Remplis plus bas / par d'autres fichiers. */
export const LIGNES_3D = {};

/** { objet, provisoire } d'un genre de ligne, sur un tronçon droit de 10 m (planches) ou sur des points donnés. */
export function modeleLigne3D(style, points = [[-5, 0], [5, 0]], o = {}) {
  const f = LIGNES_3D[style.cle];
  if (f) return { objet: f(points, style, o), provisoire: false }; // o : l'objet posé (étages de l'échafaudage, hauteur des parois…)
  // provisoire : une bande de la couleur de la ligne posée au sol
  const l = Math.hypot(points[1][0] - points[0][0], points[1][1] - points[0][1]), w = style.motif?.largeurM ?? 0.15;
  const prims = [{ g: 'h', k: style.couleur, p: [[-l / 2, -w / 2, l / 2, -w / 2, l / 2, w / 2, -l / 2, w / 2]] }];
  return { objet: modeleDepuis2D(prims, 0.05), provisoire: true };
}
