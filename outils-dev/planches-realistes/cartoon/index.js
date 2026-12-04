// Essai de style « cartoon » (demande du 04.12, outil de planches seulement, rien dans l'appli) : des modèles redessinés
// avec peu de pièces, des formes rondes et des couleurs en aplats, aux dimensions du bloc 2D.
// Repère : x = x du plan, y = hauteur, z = −y du plan (l'avant de l'engin vers +z).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const TONS = (() => { const t = new THREE.DataTexture(new Uint8Array([188, 188, 188, 255, 255, 255, 255, 255]), 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const cache = new Map();
const mat = (c) => { if (!cache.has(c)) cache.set(c, new THREE.MeshToonMaterial({ color: c, gradientMap: TONS })); return cache.get(c); };
const C = { jaune: '#ffcb47', orange: '#ff9d4d', sombre: '#56607a', pneu: '#414a61', clair: '#eef1f5', vitre: '#bfe8f7', gris: '#aab3c5', rouge: '#ff7b6b' };

// contour : la même forme, un peu gonflée, vue de l'intérieur (trait régulier autour de chaque pièce)
const EP = { value: 0.035 };
const TRAIT = new THREE.MeshBasicMaterial({ color: '#3b3550', side: THREE.BackSide });
TRAIT.onBeforeCompile = (s) => { s.uniforms.ep = EP; s.vertexShader = 'uniform float ep;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * ep;'); };

function piece(parent, geo, couleur, x, y, z) {
  const m = new THREE.Mesh(geo, mat(couleur)); m.position.set(x, y, z); m.castShadow = true;
  const t = new THREE.Mesh(geo, TRAIT); t.userData.trait = true; m.add(t);
  parent.add(m); return m;
}
/** Boîte aux angles ronds, donnée par son centre. l : en x, h : en y, p : en z. */
const boite = (parent, couleur, l, h, p, x, y, z, r = 0.18) => piece(parent, new RoundedBoxGeometry(l, h, p, 5, Math.min(r, l / 2, h / 2, p / 2) * 0.98), couleur, x, y, z);
/** Barre ronde entre deux points (bras, vérin). */
function barre(parent, couleur, a, b, larg, ep) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const m = boite(parent, couleur, larg, ep, A.distanceTo(B) + ep, 0, 0, 0, ep / 2);
  m.position.copy(A).add(B).multiplyScalar(0.5); m.lookAt(B); return m;
}
/** Roue ronde comme un jouet (axe en x), avec son enjoliveur clair. */
function roue(parent, r, l, x, z) {
  const k = Math.min(l / 2, r) * 0.7, p = [[0, -l / 2]];
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; p.push([r - k + Math.sin(a) * k, -l / 2 + k - Math.cos(a) * k]); }
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; p.push([r - k + Math.cos(a) * k, l / 2 - k + Math.sin(a) * k]); }
  p.push([0, l / 2]);
  const g = new THREE.LatheGeometry(p.map(([u, v]) => new THREE.Vector2(u, v)), 40); g.rotateZ(Math.PI / 2);
  const m = piece(parent, g, C.pneu, x, r, z);
  const e = new THREE.CylinderGeometry(r * 0.5, r * 0.5, l + 0.06, 32); e.rotateZ(Math.PI / 2);
  piece(m, e, C.clair, 0, 0, 0);
  return m;
}
/** Disque d'articulation (axe en x). */
function axe(parent, couleur, r, l, x, y, z) { const g = new THREE.CylinderGeometry(r, r, l, 28); g.rotateZ(Math.PI / 2); return piece(parent, g, couleur, x, y, z); }

function pelle() {
  const g = new THREE.Group();
  // chenilles : deux gros patins ronds, trois galets clairs
  for (const s of [-1, 1]) {
    boite(g, C.pneu, 0.62, 0.84, 4.0, s * 0.94, 0.42, -1.96, 0.42);
    for (const z of [-3.3, -1.96, -0.62]) axe(g, C.gris, 0.2, 0.7, s * 0.94, 0.42, z);
  }
  boite(g, C.sombre, 1.5, 0.4, 2.2, 0, 0.62, -1.96, 0.15);
  // tourelle : capot arrière, contrepoids, cabine à grandes vitres
  boite(g, C.jaune, 2.4, 1.15, 2.5, 0, 1.52, -2.75, 0.3);
  boite(g, C.sombre, 2.4, 0.7, 0.55, 0, 1.3, -3.78, 0.25);
  boite(g, C.sombre, 0.9, 0.06, 0.7, 0.55, 2.11, -3.0, 0.03); // grille du moteur
  boite(g, C.jaune, 1.05, 1.75, 1.55, -0.62, 2.0, -1.25, 0.28);
  boite(g, C.vitre, 0.8, 1.0, 0.1, -0.62, 2.2, -0.46, 0.14);
  boite(g, C.vitre, 0.1, 0.9, 1.05, -1.15, 2.25, -1.2, 0.14);
  boite(g, C.vitre, 0.1, 0.9, 1.05, -0.09, 2.25, -1.2, 0.14);
  piece(g, new THREE.SphereGeometry(0.12, 20, 14), C.orange, -0.62, 2.93, -1.7);
  boite(g, C.jaune, 1.2, 0.9, 1.3, 0.55, 1.4, -1.0, 0.25); // avant droit (pied du bras)
  // bras : flèche, balancier, un vérin, godet
  const x = 0.2, pied = [x, 1.9, -1.1], coude = [x, 4.25, 1.7], bout = [x, 1.35, 3.25];
  barre(g, C.jaune, pied, coude, 0.5, 0.62);
  barre(g, C.jaune, coude, bout, 0.42, 0.5);
  barre(g, C.clair, [x, 1.75, -0.35], [x, 3.0, 0.75], 0.2, 0.2);
  for (const p of [pied, coude, bout]) axe(g, C.sombre, 0.2, 0.62, ...p);
  const godet = new THREE.Group(); godet.position.set(x, 1.3, 3.25); godet.rotation.x = 0.5; g.add(godet);
  boite(godet, C.sombre, 1.0, 0.85, 1.0, 0, -0.5, 0.2, 0.28);
  for (const dx of [-0.36, -0.12, 0.12, 0.36]) boite(godet, C.clair, 0.14, 0.14, 0.34, dx, -0.82, 0.76, 0.06);
  return g;
}

function camion() {
  const g = new THREE.Group();
  boite(g, C.sombre, 2.0, 0.4, 7.9, 0, 0.82, -0.1, 0.15); // châssis
  for (const z of [3.0, 1.55, -1.75, -3.05]) for (const s of [-1, 1]) roue(g, 0.6, 0.62, s * 0.96, z);
  // cabine : un bloc rond, pare-brise, calandre, phares ronds
  boite(g, C.jaune, 2.5, 2.25, 2.0, 0, 2.02, 3.15, 0.42);
  boite(g, C.vitre, 2.05, 0.9, 0.12, 0, 2.5, 4.13, 0.2);
  for (const s of [-1, 1]) boite(g, C.vitre, 0.12, 0.8, 0.95, s * 1.23, 2.5, 3.35, 0.2);
  boite(g, C.sombre, 1.5, 0.6, 0.12, 0, 1.5, 4.14, 0.16);
  boite(g, C.sombre, 2.56, 0.42, 0.5, 0, 0.85, 3.95, 0.18);
  for (const s of [-1, 1]) {
    const ph = piece(g, new THREE.SphereGeometry(0.17, 24, 16), C.clair, s * 0.95, 0.9, 4.14); ph.scale.z = 0.5;
    boite(g, C.sombre, 0.16, 0.5, 0.26, s * 1.52, 2.45, 3.95, 0.08); // rétroviseurs
    boite(g, C.sombre, 0.3, 0.08, 0.08, s * 1.36, 2.5, 3.95, 0.04);
  }
  piece(g, new THREE.SphereGeometry(0.13, 20, 14), C.orange, 0, 3.22, 3.0);
  // benne : fond, quatre bords épais, casquette au-dessus de la cabine
  const b = new THREE.Group(); g.add(b);
  boite(b, C.orange, 2.5, 0.3, 6.1, 0, 1.3, -1.1, 0.12);
  for (const s of [-1, 1]) boite(b, C.orange, 0.22, 1.5, 6.1, s * 1.14, 2.0, -1.1, 0.11);
  boite(b, C.orange, 2.5, 1.5, 0.22, 0, 2.0, -4.04, 0.11);
  boite(b, C.orange, 2.5, 1.75, 0.22, 0, 2.12, 1.84, 0.11);
  boite(b, C.orange, 2.3, 0.18, 0.9, 0, 3.0, 2.3, 0.09);
  boite(b, '#e07f3a', 2.06, 0.1, 5.7, 0, 1.5, -1.1, 0.04); // fond de la benne, plus sombre : on voit qu'elle est creuse
  for (const s of [-1, 1]) boite(g, C.rouge, 0.3, 0.2, 0.1, s * 0.85, 1.0, -4.1, 0.05); // feux arrière
  return g;
}

export const CARTOONS = { 'base:Pelle Chenille 20T': pelle, 'base:Camion Benne Vide': camion };
