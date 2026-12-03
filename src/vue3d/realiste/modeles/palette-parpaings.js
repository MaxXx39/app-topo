// Palette de parpaings (bloc « Palette de parpaings », 1,20 × 1,00 m). Palette en bois et 5 rangs de blocs de béton
// creux de 50 × 20 × 20 cm, croisés d'un rang à l'autre, cerclés. Détail « moyen ».
import * as THREE from 'three';
import { MAT, peinture } from '../matieres.js';
import { boite, patiner } from '../formes.js';

function creer({ couleur = '#a9a8a2' } = {}) {
  const g = new THREE.Group();
  const B = peinture(couleur, { rugosite: 0.95, vernis: 0, genre2D: 'beton' }), T = peinture('#55544f', { rugosite: 1, vernis: 0 });
  for (const z of [-0.45, 0, 0.45]) boite(g, 1.2, 0.022, 0.1, MAT.bois, 0, 0.011, z, 0.003); // palette
  for (const x of [-0.55, 0, 0.55]) boite(g, 0.1, 0.1, 1.0, MAT.bois, x, 0.072, 0, 0.004);
  for (let i = 0; i < 7; i++) boite(g, 1.2, 0.022, 0.12, MAT.bois, 0, 0.133, -0.44 + i * 0.1467, 0.003);
  for (let r = 0; r < 5; r++) { // rangs croisés : 2 × 5 blocs en long, puis 5 × 2 en travers… simplifié en 12 blocs par rang
    const y = 0.144 + 0.1 + r * 0.2, long = r % 2 === 0;
    for (let i = 0; i < (long ? 2 : 6); i++) for (let j = 0; j < (long ? 5 : 2); j++) {
      const l = long ? 0.5 : 0.2, p = long ? 0.2 : 0.5, x = (i - (long ? 0.5 : 2.5)) * (l + 0.002) + (long ? 0 : 0), z = (j - (long ? 2 : 0.5)) * (p + 0.002);
      const b = boite(g, l - 0.006, 0.196, p - 0.006, B, x * (long ? 1.2 : 1) , y, z, 0.006); b.userData.piece = 'blocs';
      if (r === 4) for (const k of [-1, 1]) boite(g, long ? 0.16 : 0.12, 0.004, long ? 0.12 : 0.16, T, x * (long ? 1.2 : 1) + (long ? k * 0.12 : 0), y + 0.098, z + (long ? 0 : k * 0.12), 0.002); // alvéoles du dessus
    }
  }
  for (const x of [-0.3, 0.3]) { boite(g, 0.016, 1.004, 1.004, MAT.plastique, x, 0.144 + 0.5, 0, 0.001).userData.plan = false; } // cerclage
  return patiner(g, { hauteur: 0.4, force: 0.5 });
}

export default { plan2D: 'nouveau', cle: 'base:Palette de parpaings', machine: 'Palette de blocs de béton creux 50 × 20 × 20 cm', creer };
