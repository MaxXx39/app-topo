// Pièces communes aux modèles du lot A (mini-pelle, chargeuse, dumper, compacteur tandem).
import * as THREE from 'three';
import { MAT } from '../matieres.js';
import { ajouter, profil, boite, cylindre, barre, tube, groupe } from '../formes.js';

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

/** Arc vu de côté [[z, y]…] : centre (cz, cy), rayon r, de a0 à a1 (degrés, 0 = vers l'avant +z, 90 = vers le haut). */
export function arcProfil(cz, cy, r, a0, a1, n = 16) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; pts.push([cz + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return pts;
}

/**
 * Contour d'une tôle vue de côté : la tôle suit le chemin [[z, y]…] et prend son épaisseur ep du côté gauche du sens de
 * marche (ep négatif : côté droit). Donne le polygone à passer à profil() : godets, bennes, garde-boue.
 */
export function toleProfil(chemin, ep) {
  const n = chemin.length, autre = [];
  for (let i = 0; i < n; i++) {
    const a = chemin[Math.max(0, i - 1)], b = chemin[Math.min(n - 1, i + 1)];
    const dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy) || 1;
    autre.push([chemin[i][0] - (dy / l) * ep, chemin[i][1] + (dz / l) * ep]);
  }
  return [...chemin, ...autre.reverse()];
}

/** Garde-boue : tôle cintrée au-dessus d'une roue (centre z, rayon r), de l'angle a0 à a1 (degrés), large de l, en x. */
export function gardeBoue(parent, x, z, r, a0, a1, l, mat, { y = null, ep = 0.025 } = {}) {
  return profil(parent, toleProfil(arcProfil(z, y ?? r, r, a0, a1, 18), ep), l, mat, { x, arrondi: 0.006 });
}

/** Phare de route dans son boîtier (face vers +z) avec un clignotant orange à côté (côté s = ±1 vers le dehors). */
export function phareRoute(parent, x, y, z, s = 1) {
  const g = groupe(parent, x, y, z, 'phare');
  boite(g, 0.24, 0.15, 0.12, MAT.chassis, 0, 0, 0, 0.02);
  boite(g, 0.13, 0.11, 0.02, MAT.phare, -s * 0.04, 0, 0.055, 0.008);
  boite(g, 0.05, 0.11, 0.02, MAT.clignotant, s * 0.075, 0, 0.055, 0.006);
  return g;
}

/**
 * Tôle plane entre 4 coins [x, y, z] donnés en tournant (un triangle : répéter un coin), épaisse de ep (moitié de chaque
 * côté), à arêtes vives. Pour les bennes aux côtés évasés, qu'on ne peut pas faire avec un profil de côté.
 */
export function tole3d(parent, coins, ep, mat) {
  const [a, b, c, d] = coins.map((p) => new THREE.Vector3(...p));
  const n = new THREE.Vector3().crossVectors(c.clone().sub(a), d.clone().sub(b)).normalize().multiplyScalar(ep / 2);
  const haut = [a, b, c, d].map((p) => p.clone().add(n)), bas = [a, b, c, d].map((p) => p.clone().sub(n));
  const tri = [];
  const face = (p, q, r) => tri.push(p.x, p.y, p.z, q.x, q.y, q.z, r.x, r.y, r.z);
  face(haut[0], haut[1], haut[2]); face(haut[0], haut[2], haut[3]);
  face(bas[0], bas[2], bas[1]); face(bas[0], bas[3], bas[2]);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; face(bas[i], bas[j], haut[j]); face(bas[i], haut[j], haut[i]); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tri), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((tri.length / 3) * 2), 2));
  geo.computeVertexNormals();
  return ajouter(parent, geo, mat);
}
