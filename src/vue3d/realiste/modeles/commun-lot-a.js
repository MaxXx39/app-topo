// Pièces communes aux modèles du lot A (mini-pelle, chargeuse, dumper, compacteur tandem).
import * as THREE from 'three';
import { MAT } from '../matieres.js';
import { profil, boite, cylindre, barre, tube, groupe } from '../formes.js';

/**
 * Bande d'une chenille en caoutchouc : la pièce commune chenille(..., { type: 'caoutchouc' }) dessine une plaque pleine
 * (le dedans de la boucle est bouché). On retire cette plaque et on pose une vraie bande creuse (même tracé que la pièce
 * commune : mêmes entraxe, rayons, flèche), pour voir le barbotin, les galets et le longeron.
 */
export function bandeCreuse(chenilleGroupe, { entraxe, rayonBarbotin, rayonFolle, largeur, fleche = 0.035 }) {
  const plaque = chenilleGroupe.children.find((o) => o.isMesh && !o.isInstancedMesh && o.material === MAT.pneu && o.geometry.type === 'ExtrudeGeometry');
  if (plaque) { chenilleGroupe.remove(plaque); plaque.geometry.dispose(); }
  const E = entraxe / 2, rB = rayonBarbotin, rF = rayonFolle, t = 0.035, e = 0.02;
  const ligne = [];
  for (let i = 0; i < 24; i++) ligne.push([E - (2 * E * i) / 24, t, 0, -1]); // [z, y, normale vers le dehors (z, y)]
  for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 - (Math.PI * i) / 16; ligne.push([-E + Math.cos(a) * rB, rB + t + Math.sin(a) * rB, Math.cos(a), Math.sin(a)]); }
  for (let i = 1; i < 40; i++) { const u = i / 40; ligne.push([-E + 2 * E * u, 2 * rB + t + (2 * rF - 2 * rB) * u - fleche * Math.sin(3 * Math.PI * u) ** 2, 0, 1]); }
  for (let i = 0; i <= 16; i++) { const a = Math.PI / 2 - (Math.PI * i) / 16; ligne.push([E + Math.cos(a) * rF, rF + t + Math.sin(a) * rF, Math.cos(a), Math.sin(a)]); }
  const dehors = ligne.map(([z, y, nz, ny]) => [z + nz * e, y + ny * e]), dedans = ligne.map(([z, y, nz, ny]) => [z - nz * e, y - ny * e]);
  return profil(chenilleGroupe, dehors, largeur, MAT.pneu, { arrondi: 0.008, trous: [dedans] });
}

/** Arc vu de dessus [[x, z]…] : centre (cx, cz), rayons (rx, rz), de a0 à a1 (radians, 0 = +x, π/2 = +z). */
export function arcDessus(cx, cz, rx, rz, a0, a1, n = 24) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; pts.push([cx + Math.cos(a) * rx, cz + Math.sin(a) * rz]); }
  return pts;
}

/** Volant sur sa colonne : base de la colonne en (x, y, z), penchée vers le conducteur (qui regarde vers +z). */
export function volant(parent, x, y, z, { hauteur = 0.55, rayon = 0.19 } = {}) {
  const g = groupe(parent, x, y, z, 'volant');
  barre(g, [0, 0, 0], [0, hauteur, -0.14], 0.05, MAT.plastique, { rond: true });
  const v = new THREE.Mesh(new THREE.TorusGeometry(rayon, 0.016, 8, 28), MAT.plastique);
  v.position.set(0, hauteur + 0.01, -0.145); v.rotation.x = -Math.PI / 2 + 0.25; v.castShadow = true; g.add(v);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5; barre(g, [0, hauteur + 0.01, -0.145], [Math.cos(a) * rayon, hauteur + 0.01 + Math.sin(a) * rayon * 0.25, -0.145 + Math.sin(a) * rayon * 0.97], 0.022, MAT.plastique, { rond: true, seg: 6 }); }
  return g;
}

/** Échelle d'accès : deux montants et n marches, bas en (x, y, z), hauteur h, largeur l (en z si axe = 'z', sinon en x). */
export function echelle(parent, x, y, z, h, { l = 0.36, n = 3, axe = 'z', mat = MAT.chassis } = {}) {
  const g = groupe(parent, x, y, z, 'echelle');
  const d = axe === 'z' ? [0, 0, l / 2] : [l / 2, 0, 0];
  for (const s of [-1, 1]) barre(g, [s * d[0], 0, s * d[2]], [s * d[0], h, s * d[2]], 0.03, mat);
  for (let i = 0; i < n; i++) { const yy = (h * (i + 0.5)) / n; boite(g, axe === 'z' ? 0.12 : l, 0.02, axe === 'z' ? l : 0.12, mat, 0, yy, 0, 0.004); }
  return g;
}

/** Arceau en tube (ROPS, garde-corps) : points [x, y, z] reliés par des coudes serrés. */
export function arceau(parent, points, rayon, mat) {
  return tube(parent, points, rayon, mat, { lisse: 0.05, seg: 10 });
}

export { cylindre };
