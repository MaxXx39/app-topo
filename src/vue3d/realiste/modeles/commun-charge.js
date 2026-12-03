// Chargements communs des modèles réalistes : un tas de matériau (terre, enrobé, gravats) posé dans une benne.
import * as THREE from 'three';
import { peinture, suite } from '../matieres.js';
import { ajouter, boite } from '../formes.js';

export const MATIERES_TAS = {
  terre: () => peinture('#7c6a58', { rugosite: 0.97, vernis: 0, salete: 0.25 }),
  enrobe: () => peinture('#1d1e20', { rugosite: 0.9, vernis: 0.05 }),
  gravier: () => peinture('#8d8a84', { rugosite: 0.95, vernis: 0, salete: 0.15 }),
};

/**
 * Tas bombé sur une emprise rectangulaire : largeur l (x) × longueur L (z), centré en (x, z), posé à la hauteur y (m),
 * sommet à y + h. bosses : relief du dessus (0 = lisse comme de l'enrobé, 1 = mottes de terre). cailloux : nombre de
 * mottes posées dessus. Toujours le même tas pour la même graine.
 */
export function tas(parent, { l, L, x = 0, y = 0, z = 0, h = 0.4, matiere = 'terre', bosses = 1, cailloux = 30, graine = 7 }) {
  const N = 26, M = 40, r = suite(graine);
  const ondes = Array.from({ length: 7 }, () => [r() * 6, r() * 6, 2 + r() * 5, 2 + r() * 5, 0.5 + r() * 0.5]);
  const haut = (u, v) => { // u, v de 0 à 1 ; 0 au bord, bombé au milieu, avec des bosses
    const bord = Math.min(1, Math.min(u, 1 - u) * 4.5) * Math.min(1, Math.min(v, 1 - v) * 7);
    const dome = Math.pow(Math.sin(Math.PI * u), 0.8) * (0.75 + 0.25 * Math.sin(Math.PI * v));
    let b = 0; for (const [a, c, fu, fv, k] of ondes) b += k * Math.sin(a + u * fu * 3) * Math.sin(c + v * fv * 3);
    return bord * h * (0.25 + 0.75 * dome) * (1 + 0.1 * bosses * b);
  };
  const pos = [], idx = [];
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const u = i / N, v = j / M; pos.push(x + (u - 0.5) * l, y + haut(u, v), z + (v - 0.5) * L); }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const mat = MATIERES_TAS[matiere]();
  const m = ajouter(parent, geo, mat); m.userData.piece = 'chargement';
  for (let i = 0; i < cailloux; i++) { // mottes posées sur le tas
    const u = 0.12 + r() * 0.76, v = 0.08 + r() * 0.84, t = 0.05 + r() * 0.09 * (0.4 + bosses);
    const c = boite(parent, t, t * 0.7, t * (0.7 + r() * 0.6), mat, x + (u - 0.5) * l, y + haut(u, v) + t * 0.15, z + (v - 0.5) * L, t * 0.3);
    c.rotation.set(r() * 3, r() * 3, r() * 3); c.userData.plan = false;
  }
  return m;
}
