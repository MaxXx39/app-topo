// Arbre feuillu (bloc « Feuillu (vert) », couronne de 8 m au départ). Tronc qui s'affine, quelques grosses branches,
// couronne faite d'une vingtaine de boules de feuillage bosselées en 3 verts. Détail « moyen ».
import * as THREE from 'three';
import { peinture, suite } from '../matieres.js';
import { ajouter, groupe, cylindre, barre, patiner } from '../formes.js';

/** Arbre : diametre de la couronne (m), hauteur (m, vide = 1,1 × diamètre), 3 verts. */
export function creerArbre({ diametre = 8, hauteur = null, verts = ['#4d8f3a', '#6fae4f', '#2f5e22'] } = {}) {
  const g = new THREE.Group();
  const H = hauteur ?? diametre * 1.1, Rc = diametre / 2, yc = H - Rc * 0.85, h = suite(7);
  const E = peinture('#5b4632', { rugosite: 0.95, vernis: 0, genre2D: 'bois' });
  const tronc = groupe(g, 0, 0, 0, 'tronc');
  cylindre(tronc, 0.045 * diametre, yc, E, 'y', 0, yc / 2, 0, { seg: 12, rayon2: 0.028 * diametre });
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.4; barre(tronc, [0, yc * 0.75, 0], [Math.cos(a) * Rc * 0.55, yc + Rc * 0.1, Math.sin(a) * Rc * 0.55], 0.02 * diametre, E, { rond: true }); }
  const feu = groupe(g, 0, 0, 0, 'feuillage');
  const mats = verts.map((c) => peinture(c, { rugosite: 0.95, vernis: 0, genre2D: 'feuillage' }));
  for (let i = 0; i < 22; i++) {
    const a = h() * Math.PI * 2, v = h() * 2 - 0.8, k = Math.sqrt(Math.max(0, 1 - v * v * 0.8)) * (0.25 + 0.5 * h());
    const r = Rc * (0.34 + 0.16 * h()), d = Rc - r;
    const geo = new THREE.IcosahedronGeometry(r, 2), p = geo.attributes.position;
    for (let j = 0; j < p.count; j++) { const n = 1 + 0.12 * Math.sin(p.getX(j) * 9 / r + i) * Math.cos(p.getZ(j) * 7 / r + p.getY(j) * 8 / r); p.setXYZ(j, p.getX(j) * n, p.getY(j) * n * 0.9, p.getZ(j) * n); }
    geo.computeVertexNormals();
    ajouter(feu, geo, mats[i % 3], Math.cos(a) * d * k * 1.6, yc + v * d * 0.75, Math.sin(a) * d * k * 1.6);
  }
  return patiner(g, { hauteur: 0.5, force: 0.1 });
}

export default { plan2D: 'bloc', cle: 'dyn:arbre:feuillu:vert', machine: 'Arbre feuillu, couronne de 8 m', creer: () => creerArbre() };
