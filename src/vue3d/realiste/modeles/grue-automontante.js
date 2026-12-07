// Grue à montage rapide (automontante, qui tourne par le bas) : blocs « Grue automontante (générique) », « Grue Condecta
// EURO 4513 » et « Grue Liebherr 81 K.1 ». Châssis à 4 appuis, couronne en bas, plate-forme tournante avec le lest en
// béton, mât en treillis, flèche horizontale en treillis triangulaire tenue par des tirants, chariot et crochet.
// Même place que le symbole 2D : axe de rotation à l'origine, flèche vers +x.
// Cotes des fiches déjà dans l'appli (flèche, mât, appuis, rayon arrière, hauteur sous crochet, hauteur de la tête).
// ESTIMÉ, À VALIDER : forme du châssis et de la plate-forme, taille des blocs de lest, sections des profilés, tirants ;
// pour la grue générique : hauteur sous crochet de 22 m, mât de 1,20 m.
import * as THREE from 'three';
import { couleurEngins } from '../couleurs-engins.js';
import { reglagesGrue, boutDeFleche, niveauxGrue } from '../../../topo/grue-fiche.js';
import { MAT, peinture, nuancer } from '../matieres.js';
import { groupe, boite, cylindre, barre, patiner } from '../formes.js';
import { echelle } from './commun-lot-a.js';
import { lot, matTreillis, flecheTreillis, moufle } from './commun-grue.js';

/**
 * Grue automontante. o : fleche (m, bout de flèche), yFb / yFh (dessous / dessus de la flèche), yHaut (haut de la tête),
 * hsc (hauteur sous crochet), mat (côté du mât), c (écartement des appuis), arriere (rayon arrière), lArr (largeur du lest),
 * lFl (largeur de la flèche), cabine ({ l, b } ou null), couleur.
 */
function creerAutomontante(o) {
  const g = new THREE.Group();
  const { fleche, yFb, yFh, yHaut, hsc, mat, c, arriere, lFl, cabine = null, couleur = couleurEngins() } = o;
  const lArr = Math.min(o.lArr, 2.5);
  const J = peinture(couleur, { rugosite: 0.42, vernis: 0.35 });
  const JF = peinture(nuancer(couleur, 0.8), { rugosite: 0.5, vernis: 0.2 });
  const N = MAT.chassis, G = MAT.galva, CABLE = MAT.acierSombre;
  const BOIS = peinture('#b98f5a', { rugosite: 0.9, vernis: 0, genre2D: 'bois' });

  // ---- châssis fixe : cadre central, 4 bras en diagonale, vérins à vis, patins et calages en bois
  const ch = groupe(g, 0, 0, 0, 'chassis');
  boite(ch, 2.3, 0.45, 2.3, N, 0, 0.72, 0, 0.04);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = (sx * c) / 2, z = (sz * c) / 2;
    barre(ch, [sx * 0.95, 0.72, sz * 0.95], [x, 0.72, z], 0.3, N, { section: [0.26, 0.34] });
    cylindre(ch, 0.11, 0.5, N, 'y', x, 0.72, z, { seg: 14 });
    cylindre(ch, 0.045, 0.62, MAT.chrome, 'y', x, 0.44, z, { seg: 10 });
    cylindre(ch, 0.035, 0.34, N, 'x', x, 1.0, z, { seg: 8 }); // manivelle du vérin
    cylindre(ch, 0.24, 0.06, N, 'y', x, 0.15, z, { seg: 20 });
    for (let i = 0; i < 4; i++) boite(ch, 0.215, 0.12, 0.9, BOIS, x - 0.34 + i * 0.226, 0.06, z, 0.008);
  }
  cylindre(ch, 0.8, 0.26, MAT.acierSombre, 'y', 0, 1.07, 0, { seg: 40 }); // couronne d'orientation
  for (let i = 0; i < 28; i++) { const a = (i * Math.PI) / 14; cylindre(ch, 0.02, 0.03, G, 'y', Math.cos(a) * 0.74, 1.21, Math.sin(a) * 0.74, { seg: 6 }); }

  // ---- plate-forme tournante : châssis, lest en béton à l'arrière, treuil, armoire électrique
  const pf = groupe(g, 0, 0, 0, 'plateforme');
  const yP = 1.2, xAr = -arriere, hP = 0.4;
  boite(pf, arriere + 1.1, hP, Math.min(lArr, 2.0), J, (xAr + 1.1) / 2, yP + hP / 2, 0, 0.04);
  for (const s of [-1, 1]) boite(pf, arriere + 1.1, 0.5, 0.1, JF, (xAr + 1.1) / 2, yP + 0.25, s * (Math.min(lArr, 2.0) / 2), 0.02);
  const yL = yP + hP, lLest = Math.min(1.25, arriere - mat / 2 - 0.75), nLest = 8, hLest = 0.3;
  for (let i = 0; i < nLest; i++) {
    boite(pf, lLest, hLest - 0.015, lArr, MAT.beton, xAr + lLest / 2, yL + (i + 0.5) * hLest, 0, 0.03);
    for (const s of [-1, 1]) cylindre(pf, 0.02, 0.1, G, 'x', xAr - 0.02, yL + (i + 0.5) * hLest, s * (lArr / 2 - 0.3), { seg: 8 }); // ancres de levage
  }
  for (const s of [-1, 1]) boite(pf, 0.1, nLest * hLest + 0.25, 0.1, J, xAr + lLest + 0.06, yL + (nLest * hLest) / 2 + 0.1, s * (lArr / 2 - 0.25), 0.01); // montants qui tiennent le lest
  const xT = (xAr + lLest - mat / 2) / 2 - 0.05; // treuil entre le lest et le mât
  cylindre(pf, 0.24, 0.7, MAT.acierSombre, 'z', xT, yL + 0.38, 0.1, { seg: 24 });
  for (const s of [-1, 1]) { cylindre(pf, 0.33, 0.03, J, 'z', xT, yL + 0.38, 0.1 + s * 0.36, { seg: 24 }); boite(pf, 0.5, 0.5, 0.04, JF, xT, yL + 0.25, 0.1 + s * 0.42, 0.01); }
  cylindre(pf, 0.14, 0.36, MAT.grisEngin, 'z', xT, yL + 0.38, -0.5, { seg: 16 }); // moteur du treuil
  boite(pf, 0.7, 1.5, 0.45, peinture('#d5d8da', { rugosite: 0.45, vernis: 0.3, genre2D: 'metal' }), 0.55 + mat / 2, yL + 0.75, Math.min(lArr, 2.0) / 2 - 0.3, 0.03); // armoire électrique
  boite(pf, 0.02, 0.2, 0.012, MAT.plastique, 0.9 + mat / 2 + 0.005, yL + 0.9, Math.min(lArr, 2.0) / 2 - 0.3, 0.004);

  // ---- mât en treillis, de la plate-forme au dessous de la flèche, avec son échelle
  const ma = groupe(g, 0, 0, 0, 'mat');
  const lm = lot(ma, J);
  matTreillis(lm, 0, 0, mat, yL, yFb, { pas: mat * 1.15 });
  // tête (poinçon) : 2 jambes inclinées vers l'arrière au-dessus du mât, entretoises
  const xTete = -mat * 0.35;
  for (const s of [-1, 1]) {
    lm.carre([-mat / 2, yFb, s * (mat / 2 - 0.06)], [xTete, yHaut, s * 0.12], 0.1);
    lm.carre([mat / 2, yFb, s * (mat / 2 - 0.06)], [xTete, yHaut, s * 0.12], 0.08);
  }
  for (const k of [0.35, 0.7]) lm.rond([-mat / 2 + (xTete + mat / 2) * k, yFb + (yHaut - yFb) * k, -(mat / 2 - 0.06) * (1 - k) - 0.12 * k], [-mat / 2 + (xTete + mat / 2) * k, yFb + (yHaut - yFb) * k, (mat / 2 - 0.06) * (1 - k) + 0.12 * k], 0.05);
  lm.fin();
  cylindre(ma, 0.16, 0.34, MAT.acier, 'z', xTete, yHaut, 0, { seg: 20 }); // poulies de tête
  cylindre(ma, 0.012, 1.2, G, 'y', xTete, yHaut + 0.7, 0.2, { seg: 6 }); // paratonnerre / anémomètre
  cylindre(ma, 0.05, 0.08, MAT.plastique, 'y', xTete, yHaut + 1.3, 0.2, { seg: 10 });
  echelle(ma, mat / 2 - 0.22, yL + 0.2, 0, yFb - yL - 0.4, { l: 0.4, n: Math.round((yFb - yL) / 0.3), axe: 'z', mat: G });

  // ---- flèche horizontale en treillis, tirants, haubans arrière
  const fl = groupe(g, 0, 0, 0, 'fleche');
  const lf = lot(fl, J);
  flecheTreillis(lf, -mat / 2, fleche, yFb, lFl, yFh - yFb, { pas: 1.3 });
  lf.fin();
  const lc = lot(fl, CABLE);
  for (const k of [0.38, 0.78]) lc.rond([xTete, yHaut, 0], [fleche * k, yFh + 0.05, 0], 0.04);
  for (const s of [-1, 1]) lc.rond([xTete, yHaut, s * 0.1], [xAr + lLest + 0.06, yL + nLest * hLest + 0.22, s * (lArr / 2 - 0.25)], 0.035);
  lc.rond([xT, yL + 0.6, 0.1], [xTete, yHaut - 0.1, 0.05], 0.014); // câble de levage du treuil à la tête
  lc.fin();
  boite(fl, 0.5, 0.5, 0.06, peinture('#d91f26', { rugosite: 0.5 }), fleche - 0.1, yFb + 0.3, 0, 0.01); // voyant de bout de flèche

  // ---- chariot, câble de levage et crochet
  const xC = Math.max(2.6, Math.min(fleche - 0.8, Number(o.rayon) || fleche * 0.6)); // chariot au rayon du crochet du plan
  const chr = groupe(g, xC, 0, 0, 'chariot');
  boite(chr, 1.1, 0.12, lFl + 0.16, JF, 0, yFb - 0.2, 0, 0.02);
  for (const sx of [-1, 1]) for (const s of [-1, 1]) { boite(chr, 0.08, 0.34, 0.05, JF, sx * 0.42, yFb - 0.05, s * (lFl / 2 + 0.07), 0.01); cylindre(chr, 0.07, 0.06, MAT.acier, 'z', sx * 0.42, yFb + 0.1, s * (lFl / 2 + 0.02), { seg: 12 }); }
  cylindre(chr, 0.13, 0.3, MAT.acier, 'z', 0, yFb - 0.33, 0, { seg: 16 });
  moufle(g, xC, yFb - 0.4, 0, hsc, { taille: 0.42, brins: 2 });
  barre(fl, [xTete, yHaut - 0.15, 0], [xC, yFb - 0.3, 0], 0.014, CABLE, { rond: true, seg: 6 });
  barre(fl, [xC, yFb - 0.3, 0], [fleche - 0.4, yFb - 0.05, 0], 0.014, CABLE, { rond: true, seg: 6 });

  // ---- cabine du grutier (si la fiche en a une) : accrochée au mât, sous la flèche, du côté −z
  if (cabine) {
    const cb = groupe(g, 0, 0, 0, 'cabine');
    const l = Math.min(cabine.l, 1.9), b = Math.min(cabine.b, 1.3), h = 2.1, zc = -(mat / 2 + b / 2 + 0.12), yc = yFb - 1.0 - h;
    const BL = peinture('#eef0f1', { rugosite: 0.35, vernis: 0.5, genre2D: 'blanc' });
    boite(cb, l, 0.12, b, BL, 0, yc + 0.06, zc, 0.03); boite(cb, l + 0.1, 0.1, b + 0.1, BL, 0, yc + h, zc, 0.04);
    boite(cb, l, 0.7, b, BL, 0, yc + 0.45, zc, 0.03);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) boite(cb, 0.07, h, 0.07, BL, sx * (l / 2 - 0.035), yc + h / 2, zc + sz * (b / 2 - 0.035), 0.01);
    boite(cb, l - 0.1, h - 0.9, b - 0.1, MAT.verre, 0, yc + 0.8 + (h - 0.9) / 2, zc, 0.01);
    boite(cb, l * 0.8, 0.06, 0.5, G, 0, yc - 0.03, -(mat / 2) + 0.0, 0.01); // passerelle d'accès
    for (const sx of [-1, 1]) barre(cb, [sx * l * 0.3, yc, -mat / 2], [sx * l * 0.3, yc + h, -mat / 2], 0.06, J);
  }
  // 0.443.0 (n° 121) : « Rotation flèche » du plan = tout tourne sauf le châssis (plate-forme, mât, flèche, cabine).
  const rf = Number(o.rotationFleche) || 0;
  if (rf) {
    const tourne = groupe(g, 0, 0, 0, 'partie-tournante');
    for (const enfant of [...g.children]) if (enfant !== tourne && enfant.userData.piece !== 'chassis') tourne.add(enfant);
    tourne.rotation.y = (rf * Math.PI) / 180;
  }
  return patiner(g, { hauteur: 2.2, force: 0.4 });
}

/** Réglages 3D d'une grue de fiche (Condecta, Liebherr 81 K.1) : lus dans les données de l'appli. */
function deLaFiche(modeleGrue, pose) {
  const R = reglagesGrue({ hauteur: 30, ...(pose ?? {}), modele: 'fiche', modeleGrue });
  const D = R.modele.dim, nv = niveauxGrue({ ...R, zPied: 0 });
  return { rayon: R.r, fleche: boutDeFleche(R.modele, R.fleche), yFb: nv.flecheBas, yFh: nv.flecheHaut, yHaut: nv.haut, hsc: nv.crochet, mat: R.tour.mat, c: R.tour.pied?.c ?? 4.5, arriere: D.contreFlecheArriere, lArr: Math.max(D.contreFlecheLargeur, 1.8), lFl: D.flecheLargeur, cabine: D.cabine, rotationFleche: Number(pose?.rotationFleche) || 0 };
}

const GENERIQUE = { fleche: 35, yFb: 24, yFh: 24.8, yHaut: 27.6, hsc: 22, mat: 1.2, c: 4.2, arriere: 2.5, lArr: 2.2, lFl: 0.9, cabine: null };

/** Grue générique réglée comme sur le plan : longueur de flèche, hauteur sous crochet et rayon du crochet (sinon 35 m / 22 m). */
function generique(pose) {
  const fleche = Number(pose?.fleche) || GENERIQUE.fleche, hsc = Number(pose?.hauteur) || GENERIQUE.hsc, d = hsc - GENERIQUE.hsc;
  return { ...GENERIQUE, fleche, hsc, yFb: GENERIQUE.yFb + d, yFh: GENERIQUE.yFh + d, yHaut: GENERIQUE.yHaut + d, rayon: Number(pose?.rayonCrochet) || null, rotationFleche: Number(pose?.rotationFleche) || 0 };
}

export default {
  plan2D: 'les-deux',
  cle: 'grue:auto',
  machine: 'Grue automontante générique : flèche de 35 m, appuis 4,20 × 4,20 m, rayon arrière 2,50 m ; hauteur sous crochet 22 m (À VALIDER)',
  creer: ({ couleur, pose } = {}) => creerAutomontante({ ...generique(pose), couleur: couleur ?? couleurEngins() }),
};

export const variantes = [
  { plan2D: 'les-deux', cle: 'grue:fiche:condecta-euro-4513', machine: 'Grue automontante type Condecta EURO 4513 : flèche 40 m, mât 1,40 m, appuis 4,50 m, rayon arrière 2,75 m, hauteur sous crochet 30 m (cotes de la fiche)', creer: ({ couleur, pose } = {}) => creerAutomontante({ ...deLaFiche('condecta-euro-4513', pose), couleur: couleur ?? couleurEngins() }) },
  { plan2D: 'les-deux', cle: 'grue:fiche:liebherr-81k1', machine: 'Grue automontante type Liebherr 81 K.1 : flèche 42 m, mât 1,10 m, châssis 4,50 m, rayon arrière 3,50 m, hauteur sous crochet 30,8 m (cotes de la fiche)', creer: ({ couleur, pose } = {}) => creerAutomontante({ ...deLaFiche('liebherr-81k1', pose), couleur: couleur ?? couleurEngins() }) },
];
