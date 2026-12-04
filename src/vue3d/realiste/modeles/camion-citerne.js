// Camions à citerne et camion balai (blocs « Camion citerne », 3,14 × 9,00 m ; « Camion carburant », 3,14 × 9,10 m ;
// « Camion bitume », 3,40 × 9,22 m ; « Camion balai », 3,10 × 6,45 m ; avant vers +z). Même cabine et même châssis que
// le camion benne (d'après le Scania série P), en 6×4 (un essieu avant, deux ponts) ou en 4×2 pour la balayeuse.
//  - citerne à eau (arroseuse) : cuve elliptique en alu, 3 trous d'homme, passerelle, échelle, rampe d'arrosage ;
//  - carburant : cuve orange, plaques de danger, coffres des flexibles, compteur ;
//  - bitume (épandeuse) : cuve calorifugée noire, cheminées des brûleurs, rampe d'épandage large derrière ;
//  - balai (balayeuse aspiratrice) : caisson à déchets, cuve à eau, 2 balais latéraux, bouche d'aspiration, balai central.
// Couleurs des blocs 2D. Dimensions de tes blocs, À VALIDER.
import * as THREE from 'three';
import { MAT, peinture, nuancer, grilleFentes, toleLarmee, plaqueTexte } from '../matieres.js';
import { groupe, boite, cylindre, barre, coque, sectionZ, tube, plaque, patiner } from '../formes.js';
import { verin, mainCourante, gyrophare } from '../pieces.js';
import { cabineCamion, chassis8x4, echappementVertical } from './commun-camion.js';
import { echelle } from './commun-lot-a.js';

/** Cuve à section elliptique, fonds bombés, sur ses berces. z0 (avant) > z1 (arrière). Renvoie la hauteur du dessus. */
function cuve(parent, z0, z1, H, l, h, mat, { trous = 3, bande = null } = {}) {
  const c = groupe(parent, 0, 0, 0, 'cuve'), yc = H + 0.16 + h / 2, r = h / 2 - 0.02;
  coque(c, [sectionZ(z0, 0, yc, l * 0.5, h * 0.5, h * 0.24), sectionZ(z0 - 0.1, 0, yc, l * 0.86, h * 0.86, r * 0.84), sectionZ(z0 - 0.28, 0, yc, l, h, r), sectionZ(z1 + 0.28, 0, yc, l, h, r), sectionZ(z1 + 0.1, 0, yc, l * 0.86, h * 0.86, r * 0.84), sectionZ(z1, 0, yc, l * 0.5, h * 0.5, h * 0.24)], mat);
  for (let z = z0 - 0.7; z > z1 + 0.5; z -= 1.3) { boite(c, 1.3, 0.3, 0.14, MAT.chassis, 0, H + 0.12, z, 0.02); boite(c, l * 0.98, 0.03, 0.08, MAT.acier, 0, yc + h / 2 - 0.005, z, 0.01).userData.plan = false; } // berces et cerclages
  for (let i = 0; i < trous; i++) { const z = z0 - 0.9 - (i * (z0 - z1 - 1.8)) / Math.max(1, trous - 1); cylindre(c, 0.28, 0.1, MAT.alu, 'y', 0, yc + h / 2 + 0.03, z, { seg: 24 }); cylindre(c, 0.3, 0.03, MAT.acier, 'y', 0, yc + h / 2 + 0.09, z, { seg: 24 }); boite(c, 0.08, 0.03, 0.66, MAT.acierSombre, 0, yc + h / 2 + 0.11, z, 0.008); } // trous d'homme
  boite(c, 0.5, 0.03, z0 - z1 - 1.0, toleLarmee('#8f969c'), -0.5, yc + h / 2 - 0.03, (z0 + z1) / 2, 0.006); // passerelle
  mainCourante(c, [[-0.78, yc + h / 2 - 0.1, z0 - 0.6], [-0.78, yc + h / 2 + 0.5, z0 - 0.6], [-0.78, yc + h / 2 + 0.5, z1 + 0.6], [-0.78, yc + h / 2 - 0.1, z1 + 0.6]], { mat: MAT.galva });
  if (bande) for (const s of [-1, 1]) boite(c, 0.012, 0.16, z0 - z1 - 1.2, bande, s * (l / 2 + 0.002), yc, (z0 + z1) / 2, 0.003).userData.plan = false;
  return yc + h / 2;
}

function creerCamion({ couleur, genre = 'citerne', L = 9.0 } = {}) {
  const g = new THREE.Group();
  const ZA = L / 2, ZR = -L / 2, N = MAT.chassis;
  const K = { citerne: ['#eef1f4', '#c3c8cd'], carburant: ['#f5c518', '#f2a20c'], bitume: ['#f2a20c', '#3a3f45'], balai: ['#eef1f4', '#f08c00'] }[genre];
  cabineCamion(g, ZA, couleur ?? K[0]);
  const balai = genre === 'balai';
  const { haut: H } = chassis8x4(g, ZA, ZR + 0.12, { essieu2: false, ponts: balai ? [4.9] : [6.1, 7.4] });
  echappementVertical(g, ZA - 2.05, 2.9);
  const z0 = ZA - 2.3, z1 = ZR + (genre === 'bitume' ? 0.5 : 0.25);

  if (genre === 'citerne') {
    const haut = cuve(g, z0, z1, H, 2.4, 1.62, MAT.alu);
    echelle(g, 0.5, H + 0.1, z1 - 0.06, haut - H - 0.1, { l: 0.4, n: 5, axe: 'x', mat: MAT.galva });
    tube(g, [[-1.2, 0.55, z1 - 0.05], [1.2, 0.55, z1 - 0.05]], 0.03, MAT.galva); // rampe d'arrosage arrière
    for (let i = 0; i < 7; i++) cylindre(g, 0.025, 0.06, MAT.plastique, 'y', -1.05 + i * 0.35, 0.5, z1 - 0.05, { seg: 8 }).userData.plan = false;
    tube(g, [[0, 0.55, z1 - 0.05], [0, 0.9, z1 + 0.1], [0, H + 0.4, z1 + 0.2]], 0.035, MAT.galva, { lisse: 0.2 });
    boite(g, 0.5, 0.4, 0.4, N, 0, H + 0.36, z0 + 0.14, 0.04); // pompe derrière la cabine
    tube(g, [[1.1, H + 0.2, z0 - 0.5], [1.22, H + 0.1, z0 - 1.0], [1.22, H + 0.1, z1 + 1.5], [1.1, H + 0.2, z1 + 1.0]], 0.05, peinture('#2f6fb0', { rugosite: 0.6, vernis: 0.1 }), { lisse: 0.2 }); // tuyau d'aspiration rangé
  }
  if (genre === 'carburant') {
    const O = peinture(couleur ?? K[1]);
    const haut = cuve(g, z0, z1 + 0.5, H, 2.4, 1.6, O, { bande: peinture('#334155') });
    echelle(g, 0.5, H + 0.1, z1 + 0.44, haut - H - 0.1, { l: 0.4, n: 5, axe: 'x', mat: MAT.galva });
    const co = groupe(g, 0, 0, z1 + 0.26, 'coffre'); // coffre arrière : compteur et enrouleur de flexible
    boite(co, 2.3, 1.3, 0.5, peinture('#f8fafc'), 0, H + 0.75, 0, 0.04);
    for (const s of [-1, 1]) boite(co, 0.9, 1.0, 0.012, peinture('#dfe3e7'), s * 0.55, H + 0.75, -0.256, 0.004);
    cylindre(co, 0.2, 0.3, N, 'x', 0, 0.75, -0.1, { seg: 18 }); // enrouleur sous le coffre
    for (const [x, z, a] of [[-1.21, z0 - 2.5, -Math.PI / 2], [1.21, z0 - 2.5, Math.PI / 2], [0, z1 - 0.01, Math.PI]]) plaque(g, 0.4, 0.3, plaqueTexte('30 · 1202', { fond: '#f08c00', encre: '#111111', l: 256, h: 192, bord: '#111111' }), x, H + 1.0, z, a); // plaques de danger (gazole)
    for (const s of [-1, 1]) boite(g, 0.3, 0.4, 2.2, peinture('#dfe3e7'), s * 1.0, H - 0.3, z0 - 3.4, 0.03); // coffres latéraux des flexibles
    cylindre(g, 0.07, 0.4, peinture('#d31818'), 'y', 1.12, H + 0.4, z0 + 0.1, { seg: 12 }); // extincteur
  }
  if (genre === 'bitume') {
    const Nr = peinture(K[1], { rugosite: 0.55, vernis: 0.15, salete: 0.2 });
    const haut = cuve(g, z0, z1, H, 2.4, 1.6, Nr, { trous: 2 });
    for (const s of [-1, 1]) { cylindre(g, 0.07, 0.7, MAT.acierSombre, 'y', s * 0.5, haut + 0.25, z1 + 0.5, { seg: 12 }); cylindre(g, 0.11, 0.05, MAT.acierSombre, 'y', s * 0.5, haut + 0.62, z1 + 0.5, { seg: 12 }); } // cheminées des brûleurs
    echelle(g, 0, H + 0.1, z1 - 0.06, haut - H - 0.1, { l: 0.4, n: 5, axe: 'x', mat: MAT.galva });
    const ra = groupe(g, 0, 0, ZR + 0.14, 'rampe'); // rampe d'épandage (3 éléments, large de 3,40 m), jets, poste de réglage
    boite(ra, 3.4, 0.1, 0.1, MAT.acier, 0, 0.36, 0, 0.02);
    for (let i = 0; i < 24; i++) cylindre(ra, 0.018, 0.08, MAT.acierSombre, 'y', -1.62 + i * 0.141, 0.28, 0, { seg: 6 }).userData.plan = false;
    for (const s of [-1, 1]) { barre(ra, [s * 0.5, 0.4, 0], [s * 0.5, H, 0.3], 0.06, N, { section: [0.06, 0.06] }); verin(ra, [s * 0.9, 0.42, 0.02], [s * 0.4, 0.9, 0.3], 0.03, N, { part: 0.6 }); }
    boite(ra, 1.6, 0.04, 0.5, toleLarmee('#3a3f45'), 0, H - 0.05, 0.3, 0.01); // plate-forme de l'opérateur
    boite(ra, 0.5, 0.4, 0.2, MAT.grisEngin, -0.4, H + 0.75, 0.42, 0.03); // pupitre
    mainCourante(ra, [[-0.8, H, 0.08], [-0.8, H + 1.0, 0.08], [0.8, H + 1.0, 0.08], [0.8, H, 0.08]], { mat: MAT.galva });
    for (const s of [-1, 1]) plaque(g, 0.4, 0.3, plaqueTexte('99 · 3257', { fond: '#f08c00', encre: '#111111', l: 256, h: 192, bord: '#111111' }), s * 1.21, H + 1.0, z0 - 2.0, (s * Math.PI) / 2);
  }
  if (balai) {
    const O = peinture(couleur ?? K[1]), OF = peinture(nuancer(couleur ?? K[1], 0.85)), W = peinture('#f8fafc');
    const b = groupe(g, 0, 0, 0, 'caisson');
    coque(b, [sectionZ(z0, 0, H + 1.05, 2.1, 1.7, 0.16), sectionZ(z0 - 0.3, 0, H + 1.12, 2.1, 1.84, 0.16), sectionZ(z1 + 0.5, 0, H + 1.12, 2.1, 1.84, 0.16), sectionZ(z1 + 0.06, 0, H + 1.0, 2.0, 1.56, 0.2)], O); // caisson à déchets (bascule vers l'arrière)
    for (const z of [z0 - 0.9, z1 + 1.0]) for (const s of [-1, 1]) boite(b, 0.012, 1.84, 0.25, W, s * 1.052, H + 1.12, z, 0.003).userData.plan = false; // bandes blanches
    boite(b, 1.9, 1.5, 0.03, OF, 0, H + 1.0, z1 + 0.05, 0.08); // porte arrière
    for (const s of [-1, 1]) verin(b, [s * 1.07, H + 0.5, z1 + 0.6], [s * 1.07, H + 1.6, z1 + 0.12], 0.035, N, { part: 0.6 });
    boite(b, 1.2, 0.4, 0.6, grilleFentes('#5f666d', 6), 0, H + 2.2, z0 - 0.5, 0.05); // turbine d'aspiration
    gyrophare(b, 0.7, H + 2.06, z1 + 0.3); gyrophare(b, -0.7, H + 2.06, z1 + 0.3);
    const zb = ZA - 3.3; // équipement de balayage, entre les essieux
    for (const s of [-1, 1]) { // balais latéraux sur bras, inclinés
      barre(b, [s * 0.5, 0.8, zb], [s * 1.0, 0.3, zb + 0.3], 0.06, N, { section: [0.06, 0.08] });
      const d = cylindre(b, 0.36, 0.06, MAT.acierSombre, 'y', s * 1.05, 0.2, zb + 0.35, { seg: 24 }); d.rotation.z = s * 0.12;
      for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; barre(b, [s * 1.05 + Math.cos(a) * 0.34, 0.18, zb + 0.35 + Math.sin(a) * 0.34], [s * 1.05 + Math.cos(a) * 0.46, 0.01, zb + 0.35 + Math.sin(a) * 0.46], 0.018, peinture('#2f6fb0', { rugosite: 0.8, vernis: 0 }), { rond: true, seg: 5 }).userData.plan = false; }
      boite(b, 0.5, 0.26, 0.5, N, s * 0.8, 0.2, zb - 0.9, 0.05); tube(b, [[s * 0.8, 0.33, zb - 0.9], [s * 0.7, 0.8, zb - 1.1], [s * 0.5, H + 0.3, zb - 1.3]], 0.11, MAT.caoutchouc, { lisse: 0.3, seg: 12 }); // bouche et manche d'aspiration
    }
    cylindre(b, 0.2, 1.9, peinture('#2f6fb0', { rugosite: 0.9, vernis: 0 }), 'x', 0, 0.21, zb - 1.7, { seg: 18 }); // balai central (rouleau)
    boite(b, 0.5, 0.9, 1.3, MAT.plastiqueGris, -0.86, H + 0.0, zb - 0.2, 0.08).userData.plan = false; // cuve à eau
  }
  return patiner(g, { hauteur: 1.5, force: 0.4 });
}

const modele = (nom, machine, genre, L) => ({ plan2D: 'bloc', cle: `base:${nom}`, machine, creer: (o = {}) => creerCamion({ ...o, genre, L }) });
export default modele('Camion citerne', 'Camion citerne à eau 6×4 (arroseuse), cuve en alu d\'environ 14 m³, cabine d\'après le Scania série P', 'citerne', 9.0);
export const variantes = [
  modele('Camion carburant', 'Camion citerne à carburant 6×4 (ravitailleur de chantier), cabine d\'après le Scania série P', 'carburant', 9.1),
  modele('Camion bitume', 'Épandeuse à bitume 6×4 : cuve calorifugée, rampe d\'épandage de 3,40 m, cabine d\'après le Scania série P', 'bitume', 9.22),
  modele('Camion balai', 'Balayeuse aspiratrice sur camion 4×2 (type Scarab / Johnston) : 2 balais latéraux, balai central, caisson', 'balai', 6.45),
];
