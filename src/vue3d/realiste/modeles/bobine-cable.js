// Bobine de câble (bloc « Bobine de câble », 1,24 × 1,70 m vu de dessus : l'axe est le long de x). Modèle réaliste d'un
// touret en bois de Ø 1,70 m : deux flasques en planches croisées (2 plis), boulons des tirants, plaque de moyeu en acier
// percée pour l'axe de déroulage, fût, câble noir enroulé en spires jointives (couche du dessus incomplète, bout libre avec
// son capuchon rouge), étiquette, cales en bois sous les flasques. Dimensions d'un touret courant, À VALIDER.
import * as THREE from 'three';
import { MAT, peinture, plaqueTexte, suite } from '../matieres.js';
import { groupe, boite, cylindre, tube, profil, revolution, plaque, copies, patiner } from '../formes.js';
import { texBoisBrut } from './commun-lot-f.js';

const R = 0.85; // rayon des flasques
const X_FLASQUE = 0.59, EP = 0.06; // milieu et épaisseur d'une flasque
const R_FUT = 0.42, R_CABLE = 0.025;

/** Un pli de planches découpé en rond (rayon R, centre à la hauteur R), à l'abscisse x. vertical : planches debout. */
function pliDePlanches(parent, x, ep, vertical, mats, r) {
  const n = 12, w = (2 * R) / n, jeu = 0.004;
  for (let i = 0; i < n; i++) {
    const u0 = -R + i * w + jeu / 2, u1 = u0 + w - jeu;
    const haut = [], bas = [];
    for (let k = 0; k <= 4; k++) { const u = u0 + ((u1 - u0) * k) / 4, v = Math.sqrt(Math.max(0, R * R - u * u)); haut.push([u, v]); bas.unshift([u, -v]); }
    const pts = [...haut, ...bas].map(([u, v]) => (vertical ? [u, R + v] : [v, R + u]));
    profil(parent, pts, ep, mats[Math.floor(r() * mats.length)], { x, arrondi: 0.003 });
  }
}

function creer() {
  const g = new THREE.Group();
  const r = suite(21);
  const bois = (k, graine, tourne) => peinture(k, { rugosite: 0.88, vernis: 0, genre2D: 'gravats', carte: texBoisBrut(graine, tourne) });
  const BH = [bois('#c6a26c', 1, false), bois('#b8935c', 2, false), bois('#cfae7c', 3, false)]; // fil à l'horizontale
  const BV = [bois('#c6a26c', 1, true), bois('#b8935c', 2, true), bois('#cfae7c', 3, true)]; // fil debout
  const CABLE = peinture('#1a1b1d', { rugosite: 0.5, vernis: 0.2, genre2D: 'caoutchouc' });
  const ROUGE = peinture('#c8201c', { rugosite: 0.5, vernis: 0.2 });

  // ---------------------------------------------------------------- les deux flasques (2 plis de planches croisés)
  for (const s of [-1, 1]) {
    const f = groupe(g, s * X_FLASQUE, 0, 0, 'flasque');
    f.rotation.y = s > 0 ? 0 : Math.PI; // la même flasque retournée : x local = vers l'extérieur
    pliDePlanches(f, EP / 4, EP / 2 - 0.001, true, BV, r); // pli extérieur : planches debout
    pliDePlanches(f, -EP / 4, EP / 2 - 0.001, false, BH, r); // pli intérieur : planches couchées
    const q = groupe(f, EP / 2, R, 0); // quincaillerie de la face extérieure
    revolution(q, [[0.05, 0], [0.05, 0.008], [0.17, 0.008], [0.17, 0]], MAT.acierSombre, 'x', 0, 0, 0, 28).userData.plan = false; // plaque de moyeu
    cylindre(q, 0.05, 0.004, MAT.ombre, 'x', 0.001, 0, 0, { seg: 20 }).userData.plan = false; // trou de l'axe
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.6; cylindre(q, 0.011, 0.012, MAT.galva, 'x', 0.01, Math.sin(a) * 0.125, Math.cos(a) * 0.125, { seg: 6 }).userData.plan = false; }
    for (let i = 0; i < 6; i++) { // tirants : rondelle, écrou, bout de tige filetée
      const a = (i / 6) * Math.PI * 2 + 0.26, y = Math.sin(a) * 0.5, z = Math.cos(a) * 0.5;
      cylindre(q, 0.03, 0.005, MAT.galva, 'x', 0.0025, y, z, { seg: 14 }).userData.plan = false;
      cylindre(q, 0.017, 0.016, MAT.acier, 'x', 0.012, y, z, { seg: 6 }).userData.plan = false;
      cylindre(q, 0.008, 0.012, MAT.acier, 'x', 0.024, y, z, { seg: 8 }).userData.plan = false;
    }
    if (s > 0) plaque(q, 0.26, 0.17, plaqueTexte('500 m', { fond: '#f2f1ea', encre: '#1b1d20', l: 256, h: 168, taille: 0.5 }), 0.002, 0.3, -0.34, Math.PI / 2).userData.plan = false; // étiquette
    // cales en bois devant et derrière
    for (const c of [-1, 1]) profil(f, [[0.2, 0], [0.56, 0], [0.56, 0.185]].map(([z, y]) => [c * z, y]), 0.15, BH[1], { x: 0, arrondi: 0.004 }).userData.piece = 'cale';
  }

  // ---------------------------------------------------------------- fût et câble
  const L = 2 * X_FLASQUE - EP; // place entre les flasques
  cylindre(g, R_FUT, L, BH[0], 'x', 0, R, 0, { seg: 32 }).userData.plan = false;
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.26; cylindre(g, 0.007, L, MAT.acier, 'x', 0, R + Math.sin(a) * 0.5, Math.cos(a) * 0.5, { seg: 6 }).userData.plan = false; } // tirants
  const cab = groupe(g, 0, R, 0, 'cable');
  const pas = 2 * R_CABLE + 0.002, n = Math.floor(L / pas), x0 = -((n - 1) * pas) / 2;
  const R1 = 0.66, R2 = R1 + 2 * R_CABLE * 0.9; // couche complète du dessus, puis couche commencée
  cylindre(cab, R1 - R_CABLE * 0.5, L - 0.004, CABLE, 'x', 0, 0, 0, { seg: 40 }).userData.plan = false; // couches du dessous (pleines)
  const spire = (rayon) => new THREE.TorusGeometry(rayon, R_CABLE, 7, 44);
  copies(cab, spire(R1), CABLE, Array.from({ length: n }, (_, i) => ({ p: [x0 + i * pas, 0, 0], r: [0, Math.PI / 2, 0] })));
  const n2 = 8;
  copies(cab, spire(R2), CABLE, Array.from({ length: n2 }, (_, i) => ({ p: [x0 + (i + 0.5) * pas, 0, 0], r: [0, Math.PI / 2, 0] })));
  // dernière spire, incomplète : le câble passe par-dessus et son bout se décolle devant
  const xb = x0 + (n2 + 0.5) * pas, bout = [];
  for (let a = 215; a >= 30; a -= 15) bout.push([a, R2, 0]);
  bout.push([18, R2 + 0.012, 0.01], [8, R2 + 0.04, 0.025], [0, R2 + 0.075, 0.04]);
  const pt = ([a, ray, dx]) => [xb + dx, Math.sin((a * Math.PI) / 180) * ray, Math.cos((a * Math.PI) / 180) * ray];
  tube(cab, bout.map(pt), R_CABLE, CABLE, { lisse: 0.5, seg: 8, pas: 0.04 });
  const fin = pt(bout[bout.length - 1]), av = pt(bout[bout.length - 2]);
  const cap = cylindre(cab, R_CABLE + 0.004, 0.07, ROUGE, 'y', ...fin, { seg: 12 }); // capuchon thermo-rétractable
  cap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(fin[0] - av[0], fin[1] - av[1], fin[2] - av[2]).normalize());
  cap.userData.plan = false;
  // bout intérieur du câble, sorti par un trou de la flasque de droite et agrafé
  const q = groupe(g, X_FLASQUE + EP / 2, R, 0, 'cable');
  tube(q, [[-0.03, 0.02, 0.46], [0.02, 0.03, 0.47], [0.03, 0.1, 0.5], [0.028, 0.2, 0.52]], R_CABLE * 0.9, CABLE, { lisse: 0.5, seg: 8 }).userData.plan = false;
  cylindre(q, R_CABLE + 0.002, 0.05, ROUGE, 'y', 0.028, 0.215, 0.522, { seg: 10 }).userData.plan = false;
  boite(q, 0.012, 0.02, 0.08, MAT.galva, 0.05, 0.13, 0.508, 0.003).userData.plan = false; // agrafe
  return patiner(g, { hauteur: 0.6, force: 0.6 });
}

export default {
  plan2D: 'nouveau', 
  cle: 'base:Bobine de câble',
  machine: 'Touret de câble en bois Ø 1,70 m, câble électrique noir, calé par des coins en bois',
  creer,
};
