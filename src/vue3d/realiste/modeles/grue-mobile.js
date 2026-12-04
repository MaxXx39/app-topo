// Grue mobile (camion grue) de 100 t, bloc « Grue mobile (camion grue) » : porteur de 13,20 m à 4 essieux, appuis sortis
// à 8,00 m, tourelle avec cabine de grutier et contrepoids, flèche télescopique de 25 m à 4 éléments, levée de 28°
// (c'est l'angle du bloc 2D : 25 m de flèche pour 22 m en plan), moufle et crochet. Avant du porteur vers +z.
// Comme sur le bloc 2D la flèche part vers l'arrière du porteur ; la tourelle est donc tournée vers l'arrière, avec le
// contrepoids du côté opposé à la flèche (sur le 2D il est dessiné sous la flèche : impossible en vrai).
// Hauteurs ESTIMÉES d'après une grue de 100 t courante (pont à 1,75 m, cabine du porteur 2,65 m) : À VALIDER.
import * as THREE from 'three';
import { COULEUR_PERRIN } from '../../../topo/couleur-perrin.js';
import { MAT, peinture, nuancer } from '../matieres.js';
import { groupe, boite, cylindre, barre, profil, patiner } from '../formes.js';
import { roue, verin, gyrophare, feuArriere, retroviseur } from '../pieces.js';
import { echelle } from './commun-lot-a.js';
import { stabilisateur, moufle } from './commun-grue.js';

function creer({ couleur = COULEUR_PERRIN, tourelle = 0, pose = null } = {}) {
  tourelle = Number(tourelle) || Number(pose?.tourelle) || 0;
  const g = new THREE.Group();
  const L = 13.2, W = 2.55, zAv = L / 2, zAr = -L / 2, R = 0.7, yPont = 1.75;
  const J = peinture(couleur, { rugosite: 0.42, vernis: 0.35 });
  const JF = peinture(nuancer(couleur, 0.8), { rugosite: 0.5, vernis: 0.2 });
  const BL = peinture('#eef0f1', { rugosite: 0.35, vernis: 0.5, genre2D: 'blanc' });
  const N = MAT.chassis;

  // ---- porteur : châssis caisson, ailes, 4 essieux, cabine basse blanche
  const po = groupe(g, 0, 0, 0, 'porteur');
  boite(po, 1.5, 0.75, L - 0.5, N, 0, 1.15, -0.25, 0.04);
  boite(po, W - 0.1, 0.22, L - 2.3, J, 0, yPont - 0.11, zAr + (L - 2.3) / 2, 0.03); // pont
  const essieux = [zAv - 1.2, zAv - 2.7, zAr + 2.8, zAr + 1.3];
  for (const z of essieux) {
    boite(po, 1.7, 0.2, 0.22, N, 0, R, z, 0.04);
    for (const s of [-1, 1]) { roue(po, R, 0.5, s * (W / 2 - 0.27), z, { cote: s }); boite(po, 0.56, 0.06, 1.75, J, s * (W / 2 - 0.28), yPont - 0.25, z, 0.02); }
  }
  for (const s of [-1, 1]) { // coffres entre les essieux, échelles d'accès au pont
    boite(po, 0.5, 0.7, 2.2, J, s * (W / 2 - 0.27), 1.2, 0.6, 0.04);
    echelle(po, s * (W / 2 + 0.02), 0.5, -1.4, 1.2, { l: 0.4, n: 4, axe: 'x', mat: MAT.galva });
  }
  // cabine du porteur : pleine largeur, basse, à l'avant
  const ca = groupe(g, 0, 0, zAv - 1.1, 'cabine');
  boite(ca, W, 0.95, 2.2, BL, 0, 1.25, 0, 0.12);
  boite(ca, W - 0.1, 0.75, 2.0, MAT.verre, 0, 2.05, 0, 0.1);
  boite(ca, W - 0.04, 0.12, 2.1, BL, 0, 2.5, 0, 0.05);
  for (const sx of [-1, 1]) for (const z of [1.0, 0.1, -1.0]) boite(ca, 0.08, 0.8, 0.09, BL, sx * (W / 2 - 0.06), 2.05, z, 0.02);
  boite(ca, 0.08, 0.8, 0.08, BL, 0, 2.05, 1.02, 0.02);
  boite(ca, W, 0.3, 0.2, N, 0, 0.75, 1.05, 0.05); // pare-chocs
  for (const s of [-1, 1]) {
    boite(ca, 0.34, 0.14, 0.05, MAT.phare, s * 0.9, 0.98, 1.1, 0.02);
    retroviseur(ca, s * (W / 2 + 0.02), 2.3, 0.95, s, { grand: true });
    echelle(ca, s * (W / 2 + 0.01), 0.45, 0.2, 0.6, { l: 0.4, n: 2, axe: 'x', mat: N });
  }
  gyrophare(ca, -0.8, 2.56, 0.3); gyrophare(ca, 0.8, 2.56, 0.3);
  for (const s of [-1, 1]) feuArriere(po, s * 0.95, 1.3, zAr - 0.02);
  boite(po, W - 0.2, 0.14, 0.1, N, 0, 0.7, zAr + 0.02, 0.02);

  // ---- 4 appuis sortis à 8,00 m, patins et calages en bois de 1,30 m (comme le bloc 2D)
  for (const z of [zAv - 3.5, zAr + 1.0]) for (const s of [-1, 1]) stabilisateur(g, s * 0.7, s * 4.0, 1.12, z, { mat: J, poutre: 0.36, calage: 1.3, patin: 0.34 });

  // ---- tourelle (tournée vers l'arrière : la flèche part vers −z)
  const zP = zAv - L * 0.6;
  cylindre(g, 1.2, 0.24, MAT.acierSombre, 'y', 0, yPont + 0.12, zP, { seg: 40 });
  const t = groupe(g, 0, yPont + 0.24, zP, 'tourelle');
  t.rotation.y = Math.PI + (Number(tourelle) || 0) * Math.PI / 180; // dans la tourelle : flèche vers +z, cabine du grutier à +x (= à gauche de la flèche)
  boite(t, 2.6, 0.5, 2.4, J, 0, 0.25, -0.05, 0.08);
  for (const s of [-1, 1]) profil(t, [[-1.2, 0.45], [0.9, 0.45], [0.5, 0.95], [-0.55, 1.6], [-1.2, 1.6]], 0.08, J, { x: s * 0.66 }); // flasques du pied de flèche
  for (let i = 0; i < 5; i++) boite(t, 2.5, 0.25, 0.95, MAT.grisEngin, 0, 0.2 + i * 0.262, -1.55, 0.04); // contrepoids en plaques
  cylindre(t, 0.3, 0.8, MAT.acierSombre, 'x', 0, 1.05, -0.7, { seg: 24 }); // treuil
  for (const s of [-1, 1]) cylindre(t, 0.4, 0.04, JF, 'x', s * 0.42, 1.05, -0.7, { seg: 24 });
  // cabine du grutier
  const cg = groupe(t, 0.85, 0.5, 0.75, 'cabine-grutier');
  boite(cg, 1.0, 0.6, 1.3, J, 0, 0.3, 0, 0.08);
  boite(cg, 0.92, 1.0, 1.22, MAT.verre, 0, 1.08, 0, 0.08);
  boite(cg, 1.0, 0.1, 1.34, J, 0, 1.63, 0, 0.04);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) boite(cg, 0.06, 1.05, 0.06, J, sx * 0.47, 1.08, sz * 0.62, 0.01);
  // flèche télescopique : 4 éléments emboîtés, pied en F, levée de 28° (cos = 0,88 comme le bloc 2D)
  const a = Math.acos(0.88), d = [0, Math.sin(a), Math.cos(a)], F = [0, 1.35, -0.9], LF = 25;
  const pt = (s, bas = 0) => [0, F[1] + d[1] * s - d[2] * bas, F[2] + d[2] * s + d[1] * bas];
  const parts = [[1.15, 0.32], [0.95, 0.27], [0.76, 0.23], [0.58, 0.18]];
  let s0 = 0;
  parts.forEach(([w, f], i) => {
    const l = LF * f;
    barre(t, pt(Math.max(0, s0 - 1.5)), pt(s0 + l), w, i % 2 ? JF : J, { section: [w * 0.82, w] });
    barre(t, pt(s0 + l - 0.22), pt(s0 + l), w, JF, { section: [w * 0.82 + 0.06, w + 0.06] }); // collier au bout de l'élément
    s0 += l;
  });
  cylindre(t, 0.2, 1.25, MAT.acier, 'x', ...F, { seg: 16 }); // axe du pied
  const tete = pt(LF + 0.25, 0.1);
  boite(t, 0.5, 0.6, 0.7, JF, tete[0], tete[1], tete[2] - 0.1, 0.05);
  cylindre(t, 0.3, 0.42, MAT.acier, 'x', ...tete, { seg: 24 });
  verin(t, [0, 0.55, 0.75], pt(8.2, 0.55), 0.17, J, { part: 0.6 }); // vérin de relevage
  barre(t, [0, 1.3, -0.7], pt(LF + 0.2, -0.6), 0.02, MAT.acierSombre, { rond: true, seg: 6 }); // câble de levage sur la flèche
  moufle(t, tete[0], tete[1] - 0.25, tete[2] + 0.28, 4.0 - (yPont + 0.24), { taille: 0.6, brins: 4 });

  return patiner(g, { hauteur: 2.0, force: 0.4 });
}

export default {
  plan2D: 'bloc',
  cle: 'grue:mobile',
  machine: 'Grue mobile de 100 t sur porteur 4 essieux (13,20 × 2,55 m), appuis à 8,00 m, flèche télescopique de 25 m levée à 28°',
  creer,
};
