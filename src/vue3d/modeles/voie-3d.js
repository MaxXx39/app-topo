// Voie ferrée en 3D (0.442.0, demande n° 118) : ballast en trapèze (talus 3/2), traverses béton tous les 0,60 m, deux rails
// (patin + âme et champignon), mesures v30 de topo/voie-ferree.js. Épaisseur des traverses : valeur de dessin.
// points [[x, y]…] en m (repère du plan) → groupe (x, hauteur, −y). Matières données par le modèle simple ou réaliste.
import * as THREE from 'three';
import { VOIE_NORMALE, TRAVERSE_EPAISSEUR, profilVoie } from '../../topo/voie-ferree.js';

/** Boîte l × h × p (x le long de la ligne, y en haut, z en travers) ajoutée au parent. */
function boite(parent, l, h, p, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(l, h, p), mat);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

export function voieFerree3D(points, { ballast, beton, acier }) {
  const g = new THREE.Group(), pv = profilVoie(), V = VOIE_NORMALE, hB = V.ballastSousTraverse, hT = TRAVERSE_EPAISSEUR;
  const profil = new THREE.Shape();
  profil.moveTo(-pv.pied, 0); profil.lineTo(pv.pied, 0); profil.lineTo(pv.crete, hB); profil.lineTo(-pv.crete, hB); profil.closePath();
  const traverses = []; // [x, y, angle] tous les 0,60 m, la première à 0,30 m du début
  let reste = V.traverseEntraxe / 2;
  for (let i = 0; i + 1 < points.length; i++) {
    const [ax, ay] = points[i], [bx, by] = points[i + 1], L = Math.hypot(bx - ax, by - ay);
    if (L < 0.01) continue;
    const a = Math.atan2(by - ay, bx - ax);
    const p = new THREE.Group();
    p.position.set((ax + bx) / 2, 0, -(ay + by) / 2);
    p.rotation.y = a;
    g.add(p);
    const geo = new THREE.ExtrudeGeometry(profil, { depth: L, bevelEnabled: false });
    geo.translate(0, 0, -L / 2);
    geo.rotateY(Math.PI / 2); // extrusion le long de x, profil en travers (z)
    p.add(new THREE.Mesh(geo, ballast));
    for (const s of [-1, 1]) {
      boite(p, L, 0.02, V.railPatin, acier, 0, hB + hT + 0.01, s * pv.rail);
      boite(p, L, V.railHauteur - 0.02, V.railChampignon, acier, 0, hB + hT + 0.02 + (V.railHauteur - 0.02) / 2, s * pv.rail);
    }
    for (; reste <= L; reste += V.traverseEntraxe) traverses.push([ax + Math.cos(a) * reste, ay + Math.sin(a) * reste, a]);
    reste -= L;
  }
  if (traverses.length) { // une seule forme copiée (une voie de 500 m = plus de 800 traverses)
    const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(V.traverseLargeur, hT, V.traverseLongueur), beton, traverses.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), un = new THREE.Vector3(1, 1, 1), axeY = new THREE.Vector3(0, 1, 0);
    traverses.forEach(([x, y, a], i) => inst.setMatrixAt(i, m4.compose(new THREE.Vector3(x, hB + hT / 2, -y), q.setFromAxisAngle(axeY, a), un)));
    g.add(inst);
  }
  return g;
}
