// Benne à béton de grue (bloc « Benne à béton (grue) », 1,82 × 1,43 m). Benne debout courante de 1 m³ : cuve ronde qui
// finit en cône, trappe en bas, goulotte sur le côté, cadre en tubes avec l'anse pour le crochet. Détail « moyen ». À VALIDER.
import * as THREE from 'three';
import { MAT, peinture } from '../matieres.js';
import { boite, cylindre, revolution, tube, barre, patiner } from '../formes.js';

function creer({ couleur = '#e2e2dc' } = {}) {
  const g = new THREE.Group();
  const C = peinture(couleur, { rugosite: 0.5, salete: 0.3 }), N = MAT.chassis, X = -0.21;
  revolution(g, [[0.62, 1.75], [0.64, 1.72], [0.64, 1.0], [0.2, 0.4], [0.2, 0.3], [0.17, 0.3], [0.17, 0.42], [0.6, 1.0], [0.6, 1.75]], C, 'y', X, 0, 0, 36).userData.piece = 'cuve';
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a); // 4 pieds
    tube(g, [[X + c * 0.62, 1.7, s * 0.62], [X + c * 0.66, 0.9, s * 0.66], [X + c * 0.68, 0.02, s * 0.68]], 0.03, N);
    cylindre(g, 0.08, 0.02, N, 'y', X + c * 0.68, 0.01, s * 0.68, { seg: 10 }); }
  revolution(g, [[0.69, 0.3], [0.72, 0.3], [0.72, 0.36], [0.69, 0.36]], N, 'y', X, 0, 0, 36); // cerceau bas
  tube(g, [[X - 0.6, 1.75, 0], [X - 0.45, 2.15, 0], [X, 2.3, 0], [X + 0.45, 2.15, 0], [X + 0.6, 1.75, 0]], 0.035, N, { lisse: true }); // anse
  barre(g, [X + 0.2, 0.36, 0], [0.95, 0.3, 0], 0.3, C, { section: [0.36, 0.05] }).userData.piece = 'goulotte'; // goulotte
  for (const s of [-1, 1]) barre(g, [X + 0.2, 0.42, s * 0.18], [0.95, 0.36, s * 0.18], 0.1, C, { section: [0.03, 0.14] });
  barre(g, [X + 0.2, 0.5, 0.3], [X + 0.75, 1.2, 0.5], 0.03, N, { rond: true }); // levier de la trappe
  boite(g, 0.1, 0.04, 0.16, peinture('#d22'), X + 0.78, 1.22, 0.5, 0.01);
  return patiner(g, { hauteur: 1.6, force: 0.7 });
}

export default { plan2D: 'bloc', cle: 'base:Benne à béton (grue)', machine: 'Benne à béton de grue de 1 m³, debout, avec goulotte', creer };
