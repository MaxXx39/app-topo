// Nacelles articulées (blocs « Nacelle articulée (repliée) », 2,90 × 7,30 m, et « (déployée) », 6,31 × 14,72 m).
// D'après une nacelle articulée automotrice de 16 à 20 m (type JLG 450 AJ / Genie Z-60) : châssis à 4 grosses roues,
// tourelle avec contrepoids et capots galbés, bras inférieur, bras supérieur télescopique, pendulaire, panier avec
// garde-corps et pupitre. Repliée : bras couchés, panier devant (+z). Déployée : bras levés, panier loin derrière et un
// peu de côté, comme sur ton bloc. Couleur du bloc (orange). Dimensions de tes blocs, À VALIDER.
import * as THREE from 'three';
import { MAT, peinture, nuancer, grilleFentes, toleLarmee } from '../matieres.js';
import { groupe, boite, cylindre, barre, coque, sectionZ, patiner } from '../formes.js';
import { roue, verin, gyrophare, mainCourante } from '../pieces.js';

const ORANGE = '#f08c00';

/** Panier : plancher, garde-corps à lisse et sous-lisse, plinthe, pupitre. Origine : milieu du plancher. */
function panier(parent, pos, cap, O) {
  const p = groupe(parent, ...pos, 'panier'); p.rotation.y = cap;
  const N = MAT.chassis, l = 0.6, d = 0.42;
  boite(p, 2 * l, 0.04, 2 * d, toleLarmee('#3a3f45'), 0, 0.02, 0, 0.008);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) barre(p, [sx * l, 0, sz * d], [sx * l, 1.1, sz * d], 0.035, O, { section: [0.035, 0.035] });
  for (const y of [0.55, 1.1]) { mainCourante(p, [[-l, y, -d], [l, y, -d], [l, y, d], [-l, y, d], [-l, y, -d]], { mat: O, rayon: 0.016 }); }
  for (const sz of [-1, 1]) boite(p, 2 * l, 0.14, 0.012, O, 0, 0.09, sz * d, 0.003);
  for (const sx of [-1, 1]) boite(p, 0.012, 0.14, 2 * d, O, sx * l, 0.09, 0, 0.003);
  boite(p, 0.5, 0.26, 0.16, MAT.grisEngin, 0, 1.0, d - 0.1, 0.03); // pupitre de commande
  boite(p, 0.3, 0.3, 0.14, N, 0, 0.3, -d - 0.08, 0.02).userData.plan = false; // attache du panier
  return p;
}

function creerNacelle({ couleur = ORANGE, deployee = false } = {}) {
  const g = new THREE.Group();
  const O = peinture(couleur), OF = peinture(nuancer(couleur, 0.85)), N = MAT.chassis, G = MAT.grisEngin;
  const zc = deployee ? 0 : -1.35; // centre du châssis (le bloc replié a le châssis derrière et le panier devant)
  const R = 0.46, E = 1.35;

  // ---------------------------------------------------------------- châssis : caisson, essieux, 4 roues
  const ch = groupe(g, 0, 0, zc, 'chassis');
  boite(ch, 1.5, 0.5, 3.9, N, 0, 0.62, 0, 0.08);
  for (const sz of [-1, 1]) {
    boite(ch, 2.0, 0.22, 0.3, N, 0, R, sz * E, 0.05).userData.plan = false;
    for (const s of [-1, 1]) roue(ch, R, 0.42, s * 1.22, sz * E, { cote: s, sculpture: 'chantier', jante: 'creuse', couleurJante: OF });
  }
  for (const s of [-1, 1]) boite(ch, 0.04, 0.3, 1.5, O, s * 0.76, 0.66, 0, 0.01);
  cylindre(ch, 0.55, 0.12, MAT.acierSombre, 'y', 0, 0.93, 0, { seg: 36 }); // couronne d'orientation

  // ---------------------------------------------------------------- tourelle : platine, contrepoids, capots galbés
  const t = groupe(g, 0, 1.0, zc, 'tourelle');
  if (deployee) t.rotation.y = Math.PI - 0.225; // ton bloc déployé : bras vers l'arrière du châssis et un peu de côté
  boite(t, 2.0, 0.12, 3.1, N, 0, 0.06, -0.3, 0.04);
  coque(t, [sectionZ(-1.3, 0, 0.5, 2.1, 0.8, 0.12), sectionZ(-1.7, 0, 0.5, 2.1, 0.8, 0.16), sectionZ(-2.05, 0, 0.46, 1.9, 0.66, 0.2), sectionZ(-2.2, 0, 0.42, 1.5, 0.5, 0.2)], MAT.grisEngin).userData.piece = 'contrepoids';
  for (const s of [-1, 1]) { // capots latéraux (moteur d'un côté, hydraulique et réservoir de l'autre)
    coque(t, [sectionZ(1.2, s * 0.74, 0.52, 0.54, 0.74, 0.1), sectionZ(0.9, s * 0.74, 0.6, 0.58, 0.92, 0.1), sectionZ(-0.9, s * 0.74, 0.6, 0.58, 0.92, 0.1), sectionZ(-1.3, s * 0.74, 0.56, 0.56, 0.84, 0.1)], O);
    boite(t, 0.014, 0.4, 0.9, grilleFentes(couleur, 7), s * 1.035, 0.62, -0.2, 0.004);
  }
  gyrophare(t, 0.74, 1.08, -0.9);

  // ---------------------------------------------------------------- bras : points d'articulation dans le plan du bras (cap = angle de la tourelle)
  const b = groupe(t, 0, 0, 0, 'bras');
  // en local : z = portée, y = hauteur au-dessus de la tourelle
  const A = [0, 0.3, -0.9]; // pivot du bras inférieur (à l'arrière de la tourelle)
  const B = deployee ? [0, 3.9, -1.9] : [0, 1.0, 1.9]; // coude : bout du bras inférieur
  const C = deployee ? [0, 6.9, 5.6] : [0, 1.55, -1.4]; // … replié : le bras supérieur repart vers l'arrière puis revient
  const D = deployee ? [0, 6.2, 10.6] : [0, 1.55, 2.2]; // bout du télescope
  const seg = (p, q2, e, mat, sec) => barre(b, p, q2, e, mat, { section: sec });
  boite(b, 0.5, 0.6, 0.5, O, 0, 0.3, A[2], 0.05); // chape du pivot
  if (deployee) {
    seg(A, B, 0.3, O, [0.26, 0.34]); // bras inférieur levé
    verin(b, [0, 0.2, -0.2], [0, 2.0, -1.36], 0.08, N, { part: 0.55 });
    boite(b, 0.4, 0.5, 0.5, O, 0, B[1], B[2], 0.06); // coude
    seg(B, C, 0.28, O, [0.24, 0.32]); // bras supérieur
    seg(C, D, 0.2, OF, [0.18, 0.24]); // télescope sorti
    verin(b, [0, 3.75, -1.55], [0, 5.12, 1.6], 0.07, N, { part: 0.55 });
  } else {
    seg(A, B, 0.3, O, [0.26, 0.34]); // bras inférieur couché vers l'avant
    boite(b, 0.4, 0.7, 0.5, O, 0, 1.25, 1.95, 0.06); // coude
    seg([0, 1.55, 2.0], C, 0.28, O, [0.24, 0.32]); // bras supérieur replié au-dessus (vers l'arrière)
    seg([0, 1.95, -1.4], [0, 1.95, 2.2], 0.2, OF, [0.18, 0.24]); // télescope rentré, posé au-dessus
    boite(b, 0.36, 0.7, 0.4, O, 0, 1.75, -1.45, 0.06);
    verin(b, [0, 0.4, 0.0], [0, 0.9, 1.3], 0.07, N, { part: 0.6 });
  }
  // pendulaire et panier
  const bout = deployee ? D : [0, 1.95, 2.2];
  const P = deployee ? [0, bout[1] - 1.2, bout[2] + 1.0] : [0, 0.95, bout[2] + 0.45];
  seg(bout, P, 0.14, O, [0.12, 0.16]);
  verin(b, [0, bout[1] - 0.25, bout[2] - 0.5], [0, (bout[1] + P[1]) / 2 - 0.2, (bout[2] + P[2]) / 2], 0.04, N, { part: 0.6 });
  panier(b, [0, P[1] - 0.2, P[2] + 0.55], 0, O);
  return patiner(g, { hauteur: 1.0, force: 0.45 });
}

export default { plan2D: 'bloc', cle: 'base:Nacelle articulée (repliée)', machine: 'Nacelle articulée automotrice de 16 à 20 m (type JLG 450 AJ / Genie Z-60), repliée', creer: (o = {}) => creerNacelle({ ...o, deployee: false }) };
export const variantes = [{ plan2D: 'bloc', cle: 'base:Nacelle articulée (déployée)', machine: 'Nacelle articulée automotrice de 16 à 20 m (type JLG 450 AJ / Genie Z-60), bras levés', creer: (o = {}) => creerNacelle({ ...o, deployee: true }) }];
