// Bétonnière (bloc « Bétonnière », 1,92 × 1,24 m, couché : cuve vers +x, timon vers −x). D'après une bétonnière
// tractable de 350 l à moteur thermique (type Altrad / Lescha) : cuve en forme de poire inclinée avec sa couronne
// dentée, étrier de basculement et grand volant, capot du moteur, châssis en tube sur 2 roues, timon et béquille.
// Couleurs du bloc (cuve orange, capot bleu). Dimensions de ton bloc, À VALIDER.
import * as THREE from 'three';
import { MAT, peinture, nuancer, grilleFentes } from '../matieres.js';
import { groupe, boite, cylindre, barre, revolution, tube, patiner } from '../formes.js';
import { roue } from '../pieces.js';

function creer({ couleur = '#d9531e' } = {}) {
  const g = new THREE.Group();
  const O = peinture(couleur, { rugosite: 0.5, vernis: 0.25, salete: 0.15 }), OF = peinture(nuancer(couleur, 0.8), { rugosite: 0.6, vernis: 0.1, salete: 0.2 });
  const B = peinture('#2f6fb0', { rugosite: 0.45, vernis: 0.3 }), N = MAT.chassis;
  const R = 0.2;
  // ---------------------------------------------------------------- châssis en tube, roues, timon, béquille
  const ch = groupe(g, 0, 0, 0, 'chassis');
  const rr = groupe(ch, 0, 0, 0); rr.rotation.y = Math.PI / 2; // roues d'axe z (l'engin se tire le long de x)
  for (const s of [-1, 1]) roue(rr, R, 0.12, s * 0.54, 0.45, { cote: s, sculpture: 'route', jante: 'tole' });
  cylindre(ch, 0.025, 1.0, N, 'z', 0.45, R, 0, { seg: 10 });
  for (const s of [-1, 1]) { barre(ch, [0.45, R, s * 0.4], [0.1, 0.62, s * 0.4], 0.05, N, { section: [0.05, 0.05] }); barre(ch, [0.1, 0.62, s * 0.4], [-0.45, 0.62, s * 0.3], 0.05, N, { section: [0.05, 0.05] }); barre(ch, [0.45, R, s * 0.4], [0.5, 0.95, s * 0.5], 0.05, N, { section: [0.05, 0.05] }); }
  barre(ch, [-0.45, 0.62, -0.3], [-0.45, 0.62, 0.3], 0.05, N, { section: [0.05, 0.05] });
  barre(ch, [-0.45, 0.6, 0], [-0.95, 0.42, 0], 0.045, N, { section: [0.045, 0.045] }); // timon
  tube(ch, [[-0.93, 0.42, 0], [-0.97, 0.42, 0.05], [-1.01, 0.42, 0], [-0.97, 0.42, -0.05], [-0.93, 0.42, 0]], 0.012, MAT.acier, { lisse: 0.3, ferme: true });
  barre(ch, [-0.4, 0.6, 0], [-0.42, 0.02, 0], 0.04, N, { rond: true }); boite(ch, 0.12, 0.02, 0.12, N, -0.42, 0.01, 0, 0.004); // béquille
  // ---------------------------------------------------------------- capot du moteur (bleu), avec ses ouïes
  const mo = groupe(g, -0.2, 0, 0, 'moteur');
  boite(mo, 0.5, 0.46, 0.6, B, 0, 0.88, 0, 0.06);
  for (const s of [-1, 1]) boite(mo, 0.3, 0.2, 0.012, grilleFentes('#2f6fb0', 5), 0, 0.9, s * 0.303, 0.003);
  cylindre(mo, 0.02, 0.12, MAT.acierSombre, 'y', -0.15, 1.16, 0.15, { seg: 8 }); // échappement
  cylindre(mo, 0.05, 0.03, N, 'y', 0.1, 1.12, -0.12, { seg: 12 }); // bouchon du réservoir
  // ---------------------------------------------------------------- étrier, cuve inclinée, couronne, volant
  const et = groupe(g, 0.5, 0.95, 0, 'etrier');
  for (const s of [-1, 1]) { boite(et, 0.07, 0.07, 0.06, N, 0, 0, s * 0.5, 0.01); cylindre(et, 0.028, 0.1, MAT.acier, 'z', 0, 0, s * 0.56, { seg: 10 }); }
  const cuve = groupe(et, 0, 0, 0, 'cuve'); cuve.rotation.z = -0.62; // l'ouverture regarde vers le haut et vers +x
  revolution(cuve, [[0, -0.36], [0.2, -0.36], [0.36, -0.26], [0.44, -0.05], [0.44, 0.1], [0.36, 0.36], [0.25, 0.56], [0.245, 0.58], [0.225, 0.56], [0.33, 0.35], [0.4, 0.1], [0.4, -0.04], [0.33, -0.22], [0, -0.3]], O, 'y', 0, 0, 0, 40);
  revolution(cuve, [[0.44, 0.0], [0.5, 0.0], [0.5, 0.05], [0.44, 0.05]], MAT.acierSombre, 'y', 0, 0, 0, 40); // couronne dentée
  for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2; boite(cuve, 0.03, 0.05, 0.03, MAT.acierSombre, Math.cos(a) * 0.51, 0.025, Math.sin(a) * 0.51, 0).rotation.y = -a; } // dents
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; const p = boite(cuve, 0.02, 0.5, 0.16, OF, Math.cos(a) * 0.3, 0.1, Math.sin(a) * 0.3, 0.004); p.rotation.y = -a; p.userData.plan = false; } // pales de malaxage
  cylindre(cuve, 0.06, 0.2, N, 'y', 0, -0.45, 0, { seg: 14 }); // palier de la cuve
  tube(et, [[0, 0, -0.5], [0, -0.42, -0.4], [-0.25, -0.5, 0], [0, -0.42, 0.4], [0, 0, 0.5]], 0.03, N, { lisse: 0.4 }); // étrier sous la cuve
  const vo = groupe(et, 0, 0, 0.6, 'volant'); // grand volant de basculement
  revolution(vo, [[0.27, -0.015], [0.3, -0.015], [0.3, 0.015], [0.27, 0.015]], N, 'z', 0, 0, 0, 32);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4; barre(vo, [0, 0, 0], [Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0], 0.02, N, { rond: true }); }
  return patiner(g, { hauteur: 0.6, force: 0.5 });
}

export default { plan2D: 'bloc', cle: 'base:Bétonnière', machine: 'Bétonnière tractable de 350 l à moteur thermique (type Altrad / Lescha), aux dimensions de ton bloc', creer };
