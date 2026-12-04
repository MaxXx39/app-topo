// Fourgon benne (bloc « Fourgon benne », 2,69 × 5,63 m rétroviseurs compris, avant vers +z). Type Iveco Daily à benne
// basculante : cabine simple galbée, capot court plongeant, calandre et phares, benne en alu à ridelles nervurées et
// porte-échelle, faux châssis, roues jumelées à l'arrière. Refait le 03.12 au niveau des premiers modèles. À VALIDER.
import * as THREE from 'three';
import { MAT, peinture, grilleFentes } from '../matieres.js';
import { groupe, boite, profil, cylindre, coque, sectionZ, tube, patiner } from '../formes.js';
import { roue, retroviseur, feuArriere, gyrophare, verin } from '../pieces.js';
import { gardeBoue, arcProfil, toleProfil } from './commun-lot-a.js';
import { peau } from './voiture.js';
import { ANGLE_BENNE, pivoter, pointPivote, verinSorti } from './commun-pose.js';

function creer({ couleur = '#f2f2ee', benneLevee = false } = {}) {
  const g = new THREE.Group();
  const C = peinture(couleur), N = MAT.chassis, P = MAT.plastique, A = MAT.alu, R = 0.36;
  const V = peinture('#1f2c35', { rugosite: 0.06, vernis: 1, genre2D: 'verre' }); // vitres teintées
  const ZAV = 1.8, ZAR = -1.5;
  for (const s of [-1, 1]) {
    roue(g, R, 0.22, s * 0.9, ZAV, { cote: s, sculpture: 'route', jante: 'tole' });
    roue(g, R, 0.2, s * 0.78, ZAR, { cote: s, sculpture: 'route', jante: 'tole', jumelee: true });
  }
  cylindre(g, 0.06, 1.5, N, 'x', 0, R, ZAR, { seg: 10 }); cylindre(g, 0.16, 0.3, N, 'x', 0, R, ZAR, { seg: 14 }); // pont arrière
  for (const s of [-1, 1]) boite(g, 0.09, 0.2, 5.0, N, s * 0.42, 0.62, -0.2, 0.02).userData.piece = 'longerons';
  cylindre(g, 0.19, 0.6, P, 'x', -0.72, 0.56, 0.2, { seg: 16 }); boite(g, 0.5, 0.36, 0.5, N, 0.74, 0.56, 0.2, 0.04); // réservoir, coffre à outils
  cylindre(g, 0.04, 2.0, MAT.acierSombre, 'z', 0.3, 0.42, -1.3, { seg: 10 }); // échappement

  // ---------------------------------------------------------------- cabine : bas de caisse + capot (galbés), pavillon vitré
  const cab = groupe(g, 0, 0, 0, 'cabine');
  // bas de caisse troué autour des roues avant (on voit toute la roue), lèvre noire autour du trou
  peau(cab, [sectionZ(2.8, 0, 0.78, 1.7, 0.5, 0.12), sectionZ(2.7, 0, 0.84, 1.92, 0.72, 0.14), sectionZ(2.3, 0, 0.9, 2.0, 0.92, 0.12), sectionZ(2.05, 0, 0.92, 2.0, 1.0, 0.08), sectionZ(1.3, 0, 0.92, 2.0, 1.0, 0.07), sectionZ(0.72, 0, 0.92, 2.0, 1.0, 0.06)], () => C, 110, 64, [{ z: ZAV, y: R, r: R + 0.08, de: 0, a: 99 }]);
  coque(cab, [sectionZ(2.1, 0, 1.44, 1.9, 0.06, 0.03), sectionZ(1.86, 0, 1.64, 1.88, 0.46, 0.12), sectionZ(1.62, 0, 1.84, 1.84, 0.86, 0.16), sectionZ(1.2, 0, 1.86, 1.84, 0.9, 0.16), sectionZ(0.72, 0, 1.85, 1.84, 0.88, 0.14)], C).userData.piece = 'pavillon';
  profil(cab, [[2.16, 1.5], [1.75, 2.16], [1.71, 2.14], [2.12, 1.48]], 1.62, V, { arrondi: 0.01 }).userData.piece = 'pare-brise';
  for (const s of [-1, 1]) {
    profil(cab, [[1.98, 1.47], [1.64, 2.1], [1.1, 2.12], [1.1, 1.47]], 0.02, V, { x: s * 0.925, arrondi: 0.03 }).userData.piece = 'vitres';
    boite(cab, 0.02, 0.6, 0.2, V, s * 0.925, 1.8, 0.92, 0.03); // petite vitre arrière de côté
    boite(cab, 0.012, 0.92, 0.012, MAT.ombre, s * 1.002, 0.94, 1.02, 0.002).userData.plan = false; boite(cab, 0.012, 0.92, 0.012, MAT.ombre, s * 1.002, 0.94, 2.02, 0.002).userData.plan = false; // joints de porte
    boite(cab, 0.03, 0.03, 0.14, P, s * 1.005, 1.25, 1.14, 0.008).userData.plan = false; // poignée
    profil(cab, toleProfil(arcProfil(ZAV, R, R + 0.082, 0, 180, 24), 0.02), 0.4, MAT.ombre, { x: s * 0.78, arrondi: 0.002 }).userData.plan = false; // coquille du passage de roue
    boite(cab, 0.04, 0.14, 0.6, P, s * 0.99, 0.5, 1.03, 0.02).userData.plan = false; // bas de caisse + marchepied
    const ph = boite(cab, 0.34, 0.2, 0.1, MAT.phare, s * 0.72, 0.98, 2.76, 0.04); ph.rotation.y = s * 0.3; // phare
    boite(cab, 0.1, 0.07, 0.04, MAT.clignotant, s * 0.93, 0.98, 2.56, 0.01).userData.plan = false;
    boite(cab, 0.16, 0.08, 0.04, MAT.phare, s * 0.7, 0.5, 2.86, 0.02).userData.plan = false; // antibrouillard
    retroviseur(cab, s * 0.98, 1.6, 2.0, s, { grand: true, portee: 0.3 });
    tube(cab, [[s * 0.15, 1.56, 2.15], [s * 0.6, 1.58, 2.14]], 0.008, N).userData.plan = false; // essuie-glace
  }
  boite(cab, 1.1, 0.26, 0.05, grilleFentes('#22262b', 5), 0, 0.98, 2.78, 0.01); // calandre
  boite(cab, 2.0, 0.3, 0.2, P, 0, 0.5, 2.76, 0.07).userData.piece = 'pare-chocs';
  boite(cab, 0.5, 0.11, 0.01, peinture('#f4f4f0', { rugosite: 0.4 }), 0, 0.5, 2.865, 0.004).userData.plan = false; // plaque
  gyrophare(cab, 0.5, 2.3, 1.2);

  // ---------------------------------------------------------------- benne basculante en alu
  const b = groupe(g, 0, 0, 0, 'benne');
  for (const s of [-1, 1]) boite(b, 0.1, 0.12, 3.4, N, s * 0.42, 0.8, -1.0, 0.01).userData.plan = false; // faux châssis
  boite(b, 2.1, 0.07, 3.4, A, 0, 0.92, -1.0, 0.008).userData.piece = 'plancher';
  for (let i = 0; i < 7; i++) boite(b, 2.08, 0.07, 0.06, N, 0, 0.86, -2.55 + i * 0.52, 0.006).userData.plan = false; // traverses
  for (const s of [-1, 1]) {
    boite(b, 0.035, 0.4, 3.32, A, s * 1.035, 1.16, -1.0, 0.008).userData.piece = 'ridelles';
    for (const y of [1.04, 1.16, 1.28]) boite(b, 0.012, 0.012, 3.3, MAT.acier, s * 1.056, y, -1.0, 0.002).userData.plan = false; // nervures
    for (const z of [-2.66, -1.0, 0.66]) boite(b, 0.06, 0.46, 0.07, A, s * 1.035, 1.17, z, 0.008); // ranchers
    for (const z of [-1.8, -0.2]) boite(b, 0.03, 0.08, 0.05, MAT.acierSombre, s * 1.065, 1.3, z, 0.004).userData.plan = false; // fermetures
  }
  const hayon = groupe(b, 0, 0, 0, 'ridelle arrière');
  boite(hayon, 2.04, 0.4, 0.035, A, 0, 1.16, -2.68, 0.008);
  for (const y of [1.04, 1.16, 1.28]) boite(hayon, 2.0, 0.012, 0.012, MAT.acier, 0, y, -2.702, 0.002).userData.plan = false;
  // porte-échelle (protège la cabine) : cadre et grillage
  for (const s of [-1, 1]) boite(b, 0.06, 1.5, 0.06, A, s * 1.0, 1.7, 0.66, 0.01);
  boite(b, 2.06, 0.06, 0.06, A, 0, 2.44, 0.66, 0.01); boite(b, 2.0, 0.5, 0.03, A, 0, 1.2, 0.67, 0.006);
  for (let i = -5; i <= 5; i++) boite(b, 0.012, 0.96, 0.012, MAT.acier, i * 0.17, 1.93, 0.66, 0.002).userData.plan = false;
  for (const y of [1.7, 2.05]) boite(b, 2.0, 0.012, 0.012, MAT.acier, 0, y, 0.66, 0.002).userData.plan = false;
  // vérin de bennage ; benne levée : elle tourne autour de l'axe arrière, la ridelle arrière pend
  const charniere = [0, 0.8, -2.55], aB = benneLevee ? (-ANGLE_BENNE * Math.PI) / 180 : 0;
  if (benneLevee) {
    pivoter(b, charniere, 'x', aB); pivoter(hayon, [0, 1.36, -2.68], 'x', -aB);
    verinSorti(g, [0, 0.6, -0.3], pointPivote([0, 0.86, 0.3], charniere, 'x', aB), 0.05, N, 0.5);
  } else verin(b, [0, 0.6, -0.3], [0, 0.86, 0.3], 0.05, N, { part: 0.6 });
  // arrière : barre anti-encastrement, feux, bavettes, plaque
  boite(g, 1.9, 0.1, 0.08, N, 0, 0.5, -2.66, 0.02);
  for (const s of [-1, 1]) { feuArriere(g, s * 0.8, 0.66, -2.7, 0.22, 0.1); boite(g, 0.44, 0.34, 0.012, MAT.caoutchouc, s * 0.78, 0.36, ZAR - 0.5, 0.004).userData.plan = false; gardeBoue(g, s * 0.78, ZAR, R + 0.08, 10, 170, 0.46, P); }
  return patiner(g, { hauteur: 0.9, force: 0.35 });
}

export default { plan2D: 'bloc', cle: 'base:Fourgon benne', machine: 'Fourgon à benne basculante (type Iveco Daily), aux dimensions de ton bloc', creer };
