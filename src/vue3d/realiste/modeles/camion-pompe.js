// Camion pompe à béton, bloc « Pompe à béton » (dyn:pompe) : porteur 8×4 de 11,40 m, caisse blanche avec « Pompe »,
// 4 appuis sortis (7,20 m à l'avant, 5,80 m à l'arrière comme le bloc 2D), trémie à l'arrière, tourelle derrière la
// cabine et mât de distribution de 28 m en 5 éléments, déplié vers l'arrière, tuyau à béton le long du mât et flexible
// au bout. Avant vers +z. Le bloc 2D dessine le mât en zigzag à plat ; ici il est déplié en arc dans un plan vertical
// (comme en vrai), il porte donc un peu moins loin que sur le 2D. Hauteurs ESTIMÉES, À VALIDER.
import * as THREE from 'three';
import { MAT, peinture, plaqueTexte } from '../matieres.js';
import { groupe, boite, cylindre, barre, tube, plaque, patiner } from '../formes.js';
import { verin } from '../pieces.js';
import { cabineCamion, chassis8x4 } from './commun-camion.js';
import { stabilisateur } from './commun-grue.js';
import { pivoter } from './commun-pose.js';

function creer({ tourelle = 0, pose = null } = {}) {
  tourelle = Number(tourelle) || Number(pose?.tourelle) || 0;
  const g = new THREE.Group();
  const L = 11.4, zAv = L / 2, zAr = -L / 2;
  const B1 = peinture('#f4f6f8', { rugosite: 0.4, vernis: 0.4, genre2D: 'blanc' }), B2 = peinture('#c9d1d9', { rugosite: 0.45, vernis: 0.3, genre2D: 'blanc' });
  const TUYAU = peinture('#8d949b', { rugosite: 0.5, metal: 0.5, genre2D: 'metal' });
  cabineCamion(g, zAv, '#f4f6f8');
  const { haut: H } = chassis8x4(g, zAv, zAr + 0.3, { gardeBoue: 'plat', ponts: [7.95, 9.3] });

  // ---- caisse : faux-châssis blanc, coffres, « Pompe » sur les flancs
  const ca = groupe(g, 0, 0, 0, 'caisse');
  boite(ca, 2.4, 0.5, 8.4, B1, 0, H + 0.27, zAv - 2.3 - 4.2, 0.05);
  for (const s of [-1, 1]) {
    boite(ca, 0.45, 0.6, 1.5, B1, s * 0.98, H - 0.3, 0.55, 0.04);
    plaque(ca, 2.6, 0.42, plaqueTexte('Pompe', { fond: '#f4f6f8', encre: '#1e293b', l: 512, h: 96, taille: 0.8 }), s * 1.206, H + 0.27, -1.0, (s * Math.PI) / 2);
  }
  // ---- trémie à l'arrière : cuve sombre, grille, pompe (2 cylindres) devant
  const tr = groupe(g, 0, 0, zAr + 1.1, 'tremie');
  boite(tr, 1.9, 0.75, 1.5, MAT.grisEngin, 0, H + 0.2, 0, 0.06);
  boite(tr, 1.7, 0.04, 1.3, MAT.ombre, 0, H + 0.56, 0, 0.005);
  for (let i = 0; i < 9; i++) cylindre(tr, 0.012, 1.3, MAT.galva, 'z', -0.72 + i * 0.18, H + 0.59, 0, { seg: 6 });
  for (const s of [-1, 1]) cylindre(tr, 0.13, 1.6, MAT.chrome, 'z', s * 0.25, H + 0.75, 1.6, { seg: 16 });
  boite(tr, 1.0, 0.5, 0.4, MAT.acier, 0, H + 0.7, 0.85, 0.04);

  // ---- 4 appuis sortis
  for (const s of [-1, 1]) {
    stabilisateur(g, s * 0.6, s * 3.6, H + 0.1, zAv - 3.0, { mat: B1, poutre: 0.3, calage: 1.0 });
    stabilisateur(g, s * 0.6, s * 2.9, H + 0.1, zAr + 0.9 + 1.0, { mat: B1, poutre: 0.28, calage: 1.0 });
  }

  // ---- tourelle et mât de distribution (5 éléments, dépliés en arc vers l'arrière)
  const zP = zAv - 3.1, yP = H + 1.9;
  const to = groupe(g, 0, 0, 0, 'tourelle');
  boite(to, 1.7, 0.5, 1.7, B2, 0, H + 0.75, zP, 0.06);
  cylindre(to, 0.55, 1.0, B1, 'y', 0, H + 1.4, zP, { seg: 32, rayon2: 0.45 });
  cylindre(to, 0.62, 0.14, MAT.acierSombre, 'y', 0, H + 0.98, zP, { seg: 32 });
  const ma = groupe(g, 0, 0, 0, 'mat');
  const lon = [7.6, 6.6, 5.6, 4.6, 3.6], ang = [40, 12, 0, -8, -20], pts = [[yP, zP]];
  lon.forEach((l, i) => { const a = (ang[i] * Math.PI) / 180; pts.push([pts[i][0] + l * Math.sin(a), pts[i][1] - l * Math.cos(a)]); });
  const cheminTuyau = tourelle ? [[0.55, yP - 0.6, zP - 0.5]] : [[0.5, H + 0.6, zAr + 1.9], [0.55, H + 0.75, zP - 1.2], [0.55, yP - 0.3, zP - 0.6]];
  lon.forEach((l, i) => {
    const [y0, z0] = pts[i], [y1, z1] = pts[i + 1], h = 0.52 - i * 0.065, w = 0.36 - i * 0.04, x = (i % 2 ? -1 : 1) * 0.17;
    const a = (ang[i] * Math.PI) / 180, n = [Math.cos(a), Math.sin(a)]; // normale au-dessus de l'élément (y, z)
    barre(ma, [x, y0, z0], [x, y1, z1], h, i % 2 ? B2 : B1, { section: [w, h] });
    cylindre(ma, h * 0.42, 0.75, MAT.acier, 'x', 0, y0, z0, { seg: 16 }); // articulation
    // vérin de l'articulation : de l'élément d'avant (ou de la tourelle) au dessous de cet élément
    const dz = -Math.cos(a), dy = Math.sin(a), k = Math.min(1.6, l * 0.3);
    const pied = i === 0 ? [0, H + 1.6, zP - 0.55] : [x, pts[i][0] - n[0] * 0.5 - Math.sin((ang[i - 1] * Math.PI) / 180) * 1.1, pts[i][1] - n[1] * 0.5 + Math.cos((ang[i - 1] * Math.PI) / 180) * 1.1];
    verin(ma, pied, [x, y0 + dy * k - n[0] * h * 0.5, z0 + dz * k - n[1] * h * 0.5], 0.09 - i * 0.008, B2, { part: 0.6 });
    // tuyau à béton sur le côté de l'élément
    const xt = x + (i % 2 ? -1 : 1) * (w / 2 + 0.09);
    cheminTuyau.push([xt, y0 + dy * 0.5, z0 + dz * 0.5], [xt, y1 - dy * 0.4, z1 - dz * 0.4]);
    for (const q of [0.25, 0.5, 0.75]) boite(ma, 0.2, 0.05, 0.16, MAT.acier, (x + xt) / 2, y0 + (y1 - y0) * q, z0 + (z1 - z0) * q, 0.01); // colliers
  });
  tube(ma, cheminTuyau, 0.068, TUYAU, { lisse: 0.05, seg: 10 });
  // flexible en caoutchouc au bout du mât : 4 m, pendu
  const [yF, zF] = pts[5], xF = cheminTuyau[cheminTuyau.length - 1][0];
  tube(ma, [[xF, yF, zF + 0.3], [xF, yF - 0.3, zF - 0.25], [xF * 0.5, yF - 1.6, zF - 0.4], [0, yF - 4.0, zF - 0.35]], 0.07, MAT.caoutchouc, { lisse: 0.5, seg: 10 });

  if (tourelle) for (const x of [to, ma]) pivoter(x, [0, 0, zP], 'y', (Number(tourelle) || 0) * Math.PI / 180); // mât tourné comme sur le plan
  return patiner(g, { hauteur: 2.0, force: 0.4 });
}

export default {
  plan2D: 'bloc',
  cle: 'dyn:pompe',
  machine: 'Camion pompe à béton sur porteur 8×4 (11,40 m), mât de distribution de 28 m en 5 éléments déplié vers l\'arrière, appuis sortis',
  emprise: false,
  creer,
};
