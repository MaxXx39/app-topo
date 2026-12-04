// Poses des modèles réalistes (demande du 04.12) : benne levée, bras déplié, tourelle tournée. Aides communes.
import * as THREE from 'three';
import { verin } from '../pieces.js';

/** Angle d'une benne levée, en degrés. Valeur courante choisie sans l'utilisateur : À VALIDER. */
export const ANGLE_BENNE = 48;

const AXES = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };

/**
 * Fait tourner un groupe (créé à l'origine, sans rotation) autour d'un axe x, y ou z qui passe par le point donné.
 * angle en radians. Autour de x : un angle négatif lève ce qui est vers +z.
 */
export function pivoter(grp, point, axe, angle) {
  const q = new THREE.Quaternion().setFromAxisAngle(AXES[axe], angle), p = new THREE.Vector3(...point);
  grp.quaternion.copy(q);
  grp.position.copy(p).sub(p.clone().applyQuaternion(q));
  return grp;
}

/** Où arrive un point [x, y, z] d'un groupe après `pivoter` (pour y accrocher un vérin). */
export function pointPivote(p, point, axe, angle) {
  const q = new THREE.Quaternion().setFromAxisAngle(AXES[axe], angle), c = new THREE.Vector3(...point);
  return new THREE.Vector3(...p).sub(c).applyQuaternion(q).add(c).toArray();
}

/** Vérin sorti : le corps garde sa longueur (m), la tige fait le reste. */
export function verinSorti(parent, a, b, rayon, mat, corps, options = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  return verin(parent, a, b, rayon, mat, { ...options, part: Math.max(0.2, Math.min(0.62, corps / L)) });
}
