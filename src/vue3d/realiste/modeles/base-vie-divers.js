// Petits équipements de base vie et de clôture (9 blocs vus de dessus) : poubelle de tri à roulettes, point d'eau, coffret
// électrique, groupe électrogène capoté, armoire électrique de chantier, abri à vélos (6 vélos), places de parking
// réservées (nombre et couleur de la pose), portail à 2 vantaux / portillon / portail coulissant (largeur de la pose).
// Modèles réalistes aux dimensions des blocs 2D ; hauteurs d'après du matériel courant, À VALIDER.
import * as THREE from 'three';
import { MAT, peinture, plaqueTexte, grilleFentes, bandesDanger } from '../matieres.js';
import { groupe, boite, cylindre, barre, tube, coque as coqueBrute, sectionY, plaque, copies, sphere, patiner } from '../formes.js';
import { roue } from '../pieces.js';
import { matDessin, plaqueSignal, piedCaoutchouc, poteau, collier } from './commun-signal.js';
import { parkingDynamique } from '../../../topo/parking-dynamique.js';
import { reglagesPortail } from '../../../topo/portail-dynamique.js';
import { boitePrimitives } from '../plan-2d.js';
import { texUsure } from './commun-lot-f.js';

/** Coque dont les tranches sont données de bas en haut (retournées pour que la peau regarde vers le dehors). */
const coque = (parent, sections, mat) => coqueBrute(parent, [...sections].reverse(), mat);

const acier = (k, o = {}) => peinture(k, { rugosite: 0.5, vernis: 0.2, metal: 0.45, genre2D: 'metal', ...o });
const eclair = () => plaqueTexte('⚡', { fond: '#facc15', encre: '#1a1a1a', l: 128, h: 128, taille: 0.8, bord: '#1a1a1a' });

// ------------------------------------------------------------------ Poubelle (0,75 × 0,75 m)
function creerPoubelle({ couleur = '#3f9b4b' } = {}) {
  const g = new THREE.Group(), V = peinture(couleur, { rugosite: 0.5, vernis: 0.3, carte: texUsure(5, { griffes: 60, taches: 6 }) });
  const S = (y, l, p, z = 0) => sectionY(y, 0, z, l, p, 0.07, 4);
  coque(g, [S(0.1, 0.5, 0.56, 0.02), S(0.45, 0.56, 0.64), S(0.9, 0.62, 0.72), S(1.0, 0.64, 0.74), S(1.01, 0.68, 0.78), S(1.04, 0.68, 0.78)], V); // cuve de 240 litres
  const cv = groupe(g, 0, 1.045, -0.37, 'couvercle'); cv.rotation.x = -0.04;
  coque(cv, [sectionY(0, 0, 0.385, 0.7, 0.8, 0.08, 4), sectionY(0.035, 0, 0.385, 0.7, 0.8, 0.08, 4), sectionY(0.075, 0, 0.385, 0.6, 0.68, 0.1, 4)], V);
  boite(cv, 0.3, 0.03, 0.04, V, 0, 0.02, 0.8, 0.012); // prise du couvercle
  for (const s of [-1, 1]) { boite(g, 0.05, 0.1, 0.06, V, s * 0.2, 1.0, -0.4, 0.015); roue(g, 0.1, 0.045, s * 0.29, -0.3, { cote: s, sculpture: 'lisse', jante: 'tole', rayonJante: 0.06 }); }
  cylindre(g, 0.014, 0.5, V, 'x', 0, 1.0, -0.44, { seg: 10 }); // poignée
  cylindre(g, 0.012, 0.6, MAT.acier, 'x', 0, 0.1, -0.3, { seg: 8 });
  boite(g, 0.3, 0.1, 0.06, V, 0, 0.05, 0.2, 0.02); // pied avant
  plaque(g, 0.3, 0.14, plaqueTexte('TRI', { fond: '#f4faf4', encre: '#1a1a1a', l: 256, h: 120, bord: '#2f7a3a' }), 0, 0.7, 0.36 + 0.004).userData.plan = false;
  return patiner(g, { hauteur: 0.4, force: 0.4 });
}

// ------------------------------------------------------------------ Point d'eau (1,00 × 1,00 m)
function creerEau() {
  const g = new THREE.Group(), BL = peinture('#2f8fd8', { rugosite: 0.4, vernis: 0.5 }), LAITON = peinture('#c9a14a', { rugosite: 0.3, vernis: 0.5, metal: 0.8 });
  boite(g, 1.0, 0.08, 1.0, MAT.beton, 0, 0.04, 0, 0.01); // dalle
  plaque(g, 0.3, 0.3, grilleFentes('#6d747a', 7), 0, 0.082, 0.25, 0, -Math.PI / 2).userData.plan = false; // grille d'écoulement
  boite(g, 0.14, 1.25, 0.14, BL, 0, 0.7, -0.25, 0.015); // borne
  boite(g, 0.18, 0.05, 0.18, BL, 0, 1.34, -0.25, 0.015);
  for (const s of [-1, 1]) { // 2 robinets en laiton
    cylindre(g, 0.016, 0.1, LAITON, 'z', s * 0.035, 1.0, -0.14, { seg: 8 });
    tube(g, [[s * 0.035, 1.0, -0.1], [s * 0.035, 1.0, -0.06], [s * 0.035, 0.95, -0.05]], 0.013, LAITON, { lisse: 0.3, seg: 6 });
    boite(g, 0.012, 0.012, 0.07, peinture('#c8141b'), s * 0.035, 1.03, -0.12, 0.004).userData.plan = false;
  }
  plaque(g, 0.13, 0.13, plaqueTexte('EAU', { fond: '#2f8fd8', encre: '#ffffff', l: 128, h: 128, taille: 0.4 }), 0, 1.2, -0.178).userData.plan = false;
  // tuyau d'arrosage enroulé sur son support, puis au sol
  const T = peinture('#3f8f4a', { rugosite: 0.6, vernis: 0.2 });
  for (let k = 0; k < 5; k++) { const c = cylindre(g, 0.16 + (k % 2) * 0.012, 0.022, T, 'x', 0.1 + k * 0.022, 0.62, -0.25, { seg: 20, ouvert: false }); c.userData.plan = k > 0 ? false : undefined; }
  cylindre(g, 0.03, 0.16, MAT.galva, 'x', 0.14, 0.62, -0.25, { seg: 8 });
  tube(g, [[-0.035, 0.94, -0.05], [-0.06, 0.5, 0.0], [-0.3, 0.1, 0.15], [-0.35, 0.1, 0.35], [-0.1, 0.1, 0.42], [0.3, 0.1, 0.3], [0.4, 0.1, 0.0]], 0.011, T, { lisse: 0.5, seg: 6 });
  tube(g, [[0, 0.1, -0.33], [0, 0.1, -0.5]], 0.02, BL, { seg: 8 }); // arrivée
  return patiner(g, { hauteur: 0.4, force: 0.4 });
}

/** Prise de chantier à clapet (bleue = 230 V, rouge = 400 V), sur une face tournée vers +z. */
function prise(g, x, y, z, k, r = 0.04) {
  const M = peinture(k, { rugosite: 0.4, vernis: 0.4 });
  const c = cylindre(g, r, 0.06, M, 'z', x, y, z + 0.02, { seg: 14 }); c.rotation.x = Math.PI / 2 + 0.35; c.userData.plan = false;
  boite(g, r * 2.2, r * 2.2, 0.012, MAT.plastiqueGris, x, y + 0.01, z, 0.006).userData.plan = false;
}

// ------------------------------------------------------------------ Coffret électrique (1,20 × 0,60 m)
function creerElec({ couleur = '#d2473f' } = {}) {
  const g = new THREE.Group(), R = peinture(couleur, { rugosite: 0.45, vernis: 0.4, carte: texUsure(7, { griffes: 40, taches: 8 }) }), GAL = MAT.galva;
  for (const s of [-1, 1]) { // piétement galvanisé
    boite(g, 0.06, 0.04, 0.6, GAL, s * 0.5, 0.02, 0, 0.006);
    boite(g, 0.05, 0.75, 0.05, GAL, s * 0.5, 0.4, -0.05, 0.006);
    barre(g, [s * 0.5, 0.04, 0.26], [s * 0.5, 0.5, -0.03], 0.03, GAL);
  }
  boite(g, 1.0, 0.04, 0.05, GAL, 0, 0.3, -0.05, 0.006);
  boite(g, 1.1, 0.8, 0.36, R, 0, 1.12, -0.03, 0.03); // coffret
  boite(g, 1.16, 0.04, 0.44, R, 0, 1.54, -0.01, 0.015); // casquette
  boite(g, 0.62, 0.7, 0.02, R, -0.2, 1.13, 0.158, 0.015).userData.plan = false; // porte
  boite(g, 0.03, 0.09, 0.02, MAT.plastique, 0.07, 1.13, 0.172, 0.006).userData.plan = false; // serrure
  plaque(g, 0.2, 0.2, eclair(), -0.2, 1.25, 0.17).userData.plan = false;
  [['#1f56b0', 0.26, 1.3], ['#1f56b0', 0.42, 1.3], ['#c8141b', 0.26, 1.1], ['#c8141b', 0.42, 1.1], ['#1f56b0', 0.34, 0.9]].forEach(([k, x, y]) => prise(g, x, y, 0.152, k));
  tube(g, [[-0.3, 0.72, -0.05], [-0.3, 0.3, -0.1], [-0.25, 0.03, -0.25], [0.2, 0.03, -0.29]], 0.02, peinture('#e06a10', { rugosite: 0.6 }), { lisse: 0.4, seg: 6 }); // câble d'alimentation
  return patiner(g, { hauteur: 0.4, force: 0.4 });
}

// ------------------------------------------------------------------ Armoire électrique de chantier (1,00 × 0,60 m)
function creerArmoire({ couleur = '#f08c00' } = {}) {
  const g = new THREE.Group(), O = peinture(couleur, { rugosite: 0.45, vernis: 0.4, carte: texUsure(3, { griffes: 40, taches: 8 }) }), GR = acier('#5f666d');
  boite(g, 1.0, 0.16, 0.6, GR, 0, 0.08, 0, 0.012); // socle
  boite(g, 0.9, 1.5, 0.44, O, 0, 0.91, 0, 0.03);
  boite(g, 0.98, 0.05, 0.54, O, 0, 1.685, 0.01, 0.015); // casquette
  for (const [x, l] of [[-0.225, 0.42], [0.225, 0.42]]) boite(g, l, 1.36, 0.02, O, x, 0.92, 0.226, 0.015).userData.plan = false; // 2 portes
  boite(g, 0.03, 0.12, 0.025, MAT.plastique, 0.04, 0.95, 0.24, 0.008).userData.plan = false;
  plaque(g, 0.26, 0.23, plaqueTexte('⚠', { fond: couleur, encre: '#1a1a1a', l: 128, h: 112, taille: 0.9 }), -0.22, 1.25, 0.238).userData.plan = false;
  for (let i = 0; i < 5; i++) boite(g, 0.22, 0.012, 0.004, MAT.ombre, 0.24, 1.42 - i * 0.05, 0.237, 0.001).userData.plan = false; // ouïes
  [['#1f56b0', -0.3], ['#1f56b0', -0.15], ['#c8141b', 0.0], ['#c8141b', 0.15], ['#c8141b', 0.3]].forEach(([k, z]) => { const p = groupe(g, 0.45, 0.55, z); p.rotation.y = Math.PI / 2; prise(p, 0, 0, 0, k, 0.045); });
  for (const z of [-0.1, 0.1]) tube(g, [[-0.45, 0.3, z], [-0.55, 0.2, z], [-0.6, 0.03, z + 0.05], [-0.65, 0.03, z + 0.5]], 0.022, peinture('#e06a10', { rugosite: 0.6 }), { lisse: 0.4, seg: 6 });
  return patiner(g, { hauteur: 0.5, force: 0.4 });
}

// ------------------------------------------------------------------ Groupe électrogène (3,60 × 1,80 m)
function creerGroupe({ couleur = '#c8423f' } = {}) {
  const g = new THREE.Group(), R = peinture(couleur, { rugosite: 0.45, vernis: 0.4, carte: texUsure(19, { griffes: 60, taches: 10 }) }), N = acier('#2b2f33');
  const L = 3.5, l = 1.5, H = 1.75, y0 = 0.36;
  boite(g, 3.6, 0.3, 1.7, N, 0, 0.21, 0, 0.02); // châssis-réservoir
  for (const x of [-1.2, 1.2]) boite(g, 0.25, 0.08, 1.8, N, x, 0.04, 0, 0.01); // patins
  for (const x of [-0.6, 0.6]) boite(g, 0.3, 0.1, 1.72, MAT.ombre, x, 0.16, 0, 0.004).userData.plan = false; // passages de fourches
  boite(g, L, H, l, R, 0, y0 + H / 2, 0, 0.05); // capot insonorisé
  boite(g, L + 0.04, 0.06, l + 0.04, R, 0, y0 + H + 0.01, 0, 0.02);
  for (const s of [-1, 1]) { // 3 portes par côté, poignées, charnières
    for (let i = 0; i < 3; i++) {
      boite(g, 0.95, 1.4, 0.02, R, -1.05 + i * 1.05, y0 + 0.85, s * (l / 2 + 0.004), 0.015).userData.plan = false;
      boite(g, 0.035, 0.14, 0.03, MAT.plastique, -0.68 + i * 1.05, y0 + 0.9, s * (l / 2 + 0.022), 0.008).userData.plan = false;
    }
    plaque(g, 0.36, 0.36, eclair(), 1.05, y0 + 1.15, s * (l / 2 + 0.017), s > 0 ? 0 : Math.PI).userData.plan = false;
  }
  for (const s of [-1, 1]) plaque(g, 1.2, 1.2, grilleFentes(couleur, 14), s * (L / 2 + 0.003), y0 + 0.95, 0, s * Math.PI / 2).userData.plan = false; // entrée et sortie d'air
  // pupitre vitré, arrêt d'urgence, bouchon de gasoil, échappement à clapet, anneau de levage
  boite(g, 0.5, 0.4, 0.02, MAT.verre, -1.05, y0 + 1.3, l / 2 + 0.018, 0.01).userData.plan = false;
  cylindre(g, 0.04, 0.04, peinture('#c8141b'), 'z', -0.62, y0 + 1.5, l / 2 + 0.03, { seg: 12 }).userData.plan = false;
  cylindre(g, 0.05, 0.06, MAT.plastique, 'z', 1.5, 0.28, 0.87, { seg: 12 }).userData.plan = false;
  cylindre(g, 0.06, 0.35, MAT.acier, 'y', 1.2, y0 + H + 0.2, 0.3, { seg: 12 });
  const cl = boite(g, 0.16, 0.01, 0.14, MAT.acier, 1.23, y0 + H + 0.4, 0.3, 0.003); cl.rotation.z = 0.5;
  for (const x of [-0.5, 0.5]) barre(g, [x, y0 + H, 0], [0, y0 + H + 0.22, 0], 0.05, N);
  tube(g, [[-0.08, y0 + H + 0.2, 0], [-0.08, y0 + H + 0.32, 0], [0.08, y0 + H + 0.32, 0], [0.08, y0 + H + 0.2, 0]], 0.018, N, { lisse: 0.3, seg: 6 });
  tube(g, [[-1.75, 0.5, 0.4], [-1.95, 0.3, 0.4], [-2.0, 0.03, 0.2]], 0.025, peinture('#e06a10', { rugosite: 0.6 }), { lisse: 0.4, seg: 6 }).userData.plan = false; // câble
  return patiner(g, { hauteur: 0.6, force: 0.4 });
}

/** Vélo (long de z, guidon vers −z), cadre de la couleur donnée ; debout dans un arceau. */
function velo(parent, x, couleur) {
  const g = groupe(parent, x, 0, 0, 'velo'), C = peinture(couleur, { rugosite: 0.35, vernis: 0.6 }), R = 0.34;
  const T = (a, b, d = 0.032, m = C) => barre(g, a, b, d, m, { rond: true, seg: 8 });
  for (const z of [0.52, -0.52]) { // roues : pneu, jante, moyeu, rayons
    const pneu = new THREE.Mesh(new THREE.TorusGeometry(R - 0.02, 0.02, 8, 28), MAT.caoutchouc); pneu.rotation.y = Math.PI / 2; pneu.position.set(0, R, z); pneu.castShadow = true; g.add(pneu);
    const jante = new THREE.Mesh(new THREE.TorusGeometry(R - 0.045, 0.01, 6, 28), MAT.alu); jante.rotation.y = Math.PI / 2; jante.position.set(0, R, z); g.add(jante); jante.userData.plan = false;
    cylindre(g, 0.02, 0.1, MAT.acier, 'x', 0, R, z, { seg: 8 }).userData.plan = false;
    copies(g, new THREE.CylinderGeometry(0.0025, 0.0025, (R - 0.05) * 2, 4), MAT.acier, Array.from({ length: 8 }, (_, i) => ({ p: [0, R, z], r: [(i * Math.PI) / 8, 0, 0] }))).userData.plan = false;
  }
  const ped = [0, 0.29, 0.1], selle = [0, 0.88, 0.25], dir = [0, 0.86, -0.36], fourche = [0, 0.62, -0.42];
  T(ped, selle, 0.034); T(selle, [0, 0.82, -0.33]); T(ped, [0, 0.66, -0.4], 0.038); T([0, 0.6, -0.42], dir, 0.036); // tube de selle, horizontal, diagonal, douille
  for (const s of [-1, 1]) { T([s * 0.05, R, 0.52], ped, 0.018); T([s * 0.05, R, 0.52], [0, 0.8, 0.22], 0.016); T([s * 0.05, R, -0.52], fourche, 0.022); } // bases, haubans, fourche
  T(dir, [0, 0.98, -0.34], 0.026, MAT.alu); T([-0.26, 0.99, -0.33], [0.26, 0.99, -0.33], 0.022, MAT.alu); // potence, guidon
  for (const s of [-1, 1]) T([s * 0.2, 0.99, -0.33], [s * 0.27, 0.99, -0.33], 0.03, MAT.caoutchouc);
  T(selle, [0, 0.96, 0.27], 0.024, MAT.alu); sphere(g, 0.07, MAT.plastique, 0, 0.98, 0.27, { ex: 0.9, ey: 0.3, ez: 1.9, seg: 10 }); // tige et selle
  cylindre(g, 0.09, 0.006, MAT.acier, 'x', 0.05, 0.29, 0.1, { seg: 16 }).userData.plan = false; // plateau
  T([-0.09, 0.29, 0.1], [0.09, 0.29, 0.1], 0.016, MAT.acier); T([0.09, 0.29, 0.1], [0.09, 0.14, 0.17], 0.014, MAT.acier); T([-0.09, 0.29, 0.1], [-0.09, 0.44, 0.03], 0.014, MAT.acier); // pédalier
  for (const [s, y, z] of [[1, 0.14, 0.17], [-1, 0.44, 0.03]]) boite(g, 0.09, 0.02, 0.06, MAT.plastique, s * 0.14, y, z, 0.005).userData.plan = false;
  boite(g, 0.06, 0.012, 0.6, C, 0, 2 * R + 0.012, 0.5, 0.004).scale.z = 0.5; // garde-boue arrière
  g.rotation.z = 0.02;
  return g;
}

// ------------------------------------------------------------------ Abri à vélos (4,66 × 2,36 m)
function creerAbri() {
  const g = new THREE.Group(), F = acier('#5f666d'), GAL = MAT.galva;
  const toit = peinture('#d8dde2', { rugosite: 0.2, vernis: 0.8 }); toit.transparent = true; toit.opacity = 0.55; toit.side = THREE.DoubleSide;
  for (const x of [-2.25, 0, 2.25]) { // 3 portiques : 2 poteaux et un arc
    for (const z of [-1.1, 1.1]) { boite(g, 0.16, 0.012, 0.16, F, x, 0.006, z, 0.003); boite(g, 0.08, z < 0 ? 1.95 : 2.15, 0.08, F, x, (z < 0 ? 1.95 : 2.15) / 2, z, 0.006); }
    tube(g, [[x, 1.95, -1.1], [x, 2.22, -0.5], [x, 2.3, 0.3], [x, 2.15, 1.1]], 0.035, F, { lisse: 0.5, seg: 8 });
  }
  for (const [y, z] of [[1.97, -1.1], [2.24, -0.5], [2.32, 0.3], [2.17, 1.1]]) boite(g, 4.6, 0.04, 0.05, F, 0, y, z, 0.006); // pannes
  // couverture en polycarbonate cintré (2 travées), fond en tôle perforée
  const pts = [[1.99, -1.16], [2.27, -0.5], [2.35, 0.3], [2.19, 1.16]];
  for (let i = 0; i < 3; i++) { const [y0, z0] = pts[i], [y1, z1] = pts[i + 1], lg = Math.hypot(y1 - y0, z1 - z0); const p = boite(g, 4.62, 0.008, lg, toit, 0, (y0 + y1) / 2, (z0 + z1) / 2, 0); p.rotation.x = -Math.atan2(y1 - y0, z1 - z0); p.castShadow = false; }
  boite(g, 4.5, 1.5, 0.02, acier('#aab2b9'), 0, 1.15, -1.12, 0.004);
  // 6 arceaux et 6 vélos (couleurs du dessin)
  ['#d63a3a', '#1f5fae', '#2f9e55', '#f08c00', '#7c3aed', '#0e7490'].forEach((k, i) => {
    const x = -1.8 + i * 0.72;
    tube(g, [[x + 0.1, 0, -0.75], [x + 0.1, 0.72, -0.75], [x + 0.1, 0.8, -0.67], [x + 0.1, 0.8, -0.33], [x + 0.1, 0.72, -0.25], [x + 0.1, 0, -0.25]], 0.022, GAL, { lisse: 0.15, seg: 8 });
    velo(g, x, k);
  });
  return patiner(g, { hauteur: 0.4, force: 0.35 });
}

// ------------------------------------------------------------------ Parking réservé (2,50 × 5,00 m par place)
function creerParking({ pose } = {}) {
  const sym = parkingDynamique({ nombre: pose?.nombre ?? 1, couleur: pose?.couleur }), b = boitePrimitives(sym.primitives), g = new THREE.Group();
  const couleur = /^#[0-9a-f]{6}$/i.test(pose?.couleur ?? '') ? pose.couleur : '#1f5fae', l = b[2] - b[0], h = b[3] - b[1];
  const sol = plaque(g, l, h, matDessin(`parking|${pose?.nombre ?? 1}|${couleur}`, sym.primitives, b, { couleur2D: couleur, pxParM: 90 }), (b[0] + b[2]) / 2, 0.004, -(b[1] + b[3]) / 2, 0, -Math.PI / 2);
  sol.userData.plan = false; sol.receiveShadow = true;
  const P = peinture(couleur, { rugosite: 0.85, vernis: 0 });
  const n = Math.round(l / 2.5);
  for (let i = 0; i <= n; i++) boite(g, 0.1, 0.003, h, P, b[0] + i * 2.5 + (i === 0 ? 0.05 : i === n ? -0.05 : 0), 0.0015, -(b[1] + b[3]) / 2, 0); // lignes peintes
  for (const z of [-b[1] - 0.05, -b[3] + 0.05]) boite(g, l, 0.003, 0.1, P, (b[0] + b[2]) / 2, 0.0015, z, 0);
  for (let i = 0; i < n; i++) { // un panneau « P réservé » au fond de chaque place
    const x = b[0] + 1.25 + i * 2.5, z = -b[3] - 0.12, s = groupe(g, x, 0, z);
    const pl = plaqueSignal(s, 'carre', 0.5, 0.5, plaqueTexte('P', { fond: couleur, encre: '#ffffff', l: 128, h: 128, taille: 0.8 }), 0, 1.75, 0);
    piedCaoutchouc(s, 0, -0.075); poteau(s, 0, -0.075, 1.75 + pl.userData.railHaut + 0.08);
    for (const k of ['railBas', 'railHaut']) collier(s, 0, 1.75 + pl.userData[k], -0.075);
    plaque(s, 0.5, 0.14, plaqueTexte('RÉSERVÉ', { fond: '#ffffff', encre: '#1a1a1a', l: 256, h: 72, bord: '#1a1a1a' }), 0, 1.4, 0.002).userData.plan = false;
  }
  return patiner(g, { hauteur: 0.4, force: 0.3 });
}

// ------------------------------------------------------------------ Portail, portillon, portail coulissant
/** Vantail grillagé (cadre en tube, treillis soudé, écharpe) de largeur w, du point (x0, 0) vers +x ; bas à 12 cm, haut à 2,00 m. */
function vantail(g, x0, w, C) {
  const y0 = 0.12, y1 = 2.0, v = groupe(g, x0, 0, 0, 'vantail');
  for (const x of [0.025, w - 0.025]) boite(v, 0.05, y1 - y0, 0.05, C, x, (y0 + y1) / 2, 0, 0.008);
  for (const y of [y0 + 0.025, 1.1, y1 - 0.025]) boite(v, w, 0.05, 0.05, C, w / 2, y, 0, 0.008);
  barre(v, [0.05, y0 + 0.05, 0], [w - 0.05, 1.08, 0], 0.03, C);
  const nv = Math.max(2, Math.round(w / 0.1)), nh = 9;
  copies(v, new THREE.CylinderGeometry(0.0025, 0.0025, y1 - y0 - 0.1, 4), MAT.galva, Array.from({ length: nv - 1 }, (_, i) => ({ p: [(i + 1) * (w / nv), (y0 + y1) / 2, 0.012] })));
  copies(v, new THREE.CylinderGeometry(0.0025, 0.0025, 1, 4).rotateZ(Math.PI / 2), MAT.galva, Array.from({ length: nh }, (_, i) => ({ p: [w / 2, y0 + 0.1 + i * ((y1 - y0 - 0.2) / (nh - 1)), 0.016], e: [w - 0.1, 1, 1] })));
  return v;
}
function creerPortail({ pose } = {}) {
  const r = reglagesPortail(pose ?? {}), g = new THREE.Group(), p = r.passage;
  const C = peinture('#f0a020', { rugosite: 0.45, vernis: 0.4 }), N = acier('#3a3f45');
  for (const s of [-1, 1]) { // poteaux sur platine, lestés par un plot en béton
    const x = s * (p / 2 + 0.07);
    boite(g, 0.5, 0.3, 0.5, MAT.beton, x + s * 0.05, 0.15, 0, 0.02);
    boite(g, 0.1, 2.15, 0.1, N, x, 1.075, 0, 0.008);
    boite(g, 0.12, 0.02, 0.12, MAT.plastique, x, 2.16, 0, 0.004).userData.plan = false;
  }
  const roulette = (x) => { boite(g, 0.04, 0.1, 0.05, N, x, 0.11, 0.045, 0.004); cylindre(g, 0.06, 0.035, MAT.caoutchouc, 'x', x, 0.06, 0.045, { seg: 14 }); };
  const gonds = (x, s) => { for (const y of [0.4, 1.7]) { cylindre(g, 0.014, 0.1, MAT.acier, 'y', x, y, 0.0, { seg: 8 }); boite(g, 0.07, 0.04, 0.02, N, x - s * 0.02, y, 0, 0.004).userData.plan = false; } };
  if (r.genre === 'portail') {
    vantail(g, -p / 2 + 0.02, p / 2 - 0.03, C); vantail(g, 0.01, p / 2 - 0.03, C);
    gonds(-p / 2 + 0.005, -1); gonds(p / 2 - 0.005, 1); roulette(-0.06); roulette(0.06);
    cylindre(g, 0.012, 0.6, MAT.acier, 'y', 0.05, 0.32, 0.04, { seg: 8 }); // verrou de sol
    tube(g, [[-0.05, 1.05, 0.03], [-0.07, 0.95, 0.05], [0, 0.9, 0.06], [0.07, 0.95, 0.05], [0.05, 1.05, 0.03]], 0.008, MAT.acier, { lisse: 0.4, seg: 6 }); // chaîne
    boite(g, 0.05, 0.06, 0.025, peinture('#c9a14a', { metal: 0.8, rugosite: 0.3 }), 0, 0.87, 0.06, 0.008).userData.plan = false; // cadenas
  } else if (r.genre === 'portillon') {
    const gauche = r.charniere === 'gauche';
    vantail(g, -p / 2 + 0.02, p - 0.04, C);
    gonds(gauche ? -p / 2 + 0.005 : p / 2 - 0.005, gauche ? -1 : 1);
    const xs = gauche ? p / 2 - 0.1 : -p / 2 + 0.1;
    boite(g, 0.1, 0.16, 0.06, N, xs, 1.05, 0, 0.008); barre(g, [xs, 1.07, 0.05], [xs - (gauche ? 0.12 : -0.12), 1.07, 0.05], 0.018, MAT.chrome, { rond: true, seg: 8 }); // serrure et poignée
  } else { // coulissant : un grand vantail sur rail, portique de guidage
    vantail(g, -p / 2 - 0.5, p + 0.5, C);
    boite(g, 2 * p + 1.2, 0.03, 0.06, N, -p / 2 - 0.1 + 0.25, 0.015, 0, 0.004); // rail au sol
    for (const x of [-p / 2 - 0.3, 0, p / 2 - 0.2]) { cylindre(g, 0.05, 0.03, MAT.acier, 'z', x, 0.08, 0, { seg: 12 }); }
    boite(g, 0.1, 2.15, 0.1, N, -p / 2 + 0.07, 1.075, 0.16, 0.008); boite(g, 0.1, 0.06, 0.26, N, -p / 2 + 0.07, 2.12, 0.08, 0.006); // guide haut
  }
  plaque(g, 0.5, 0.16, bandesDanger('#d42b2b', '#f4f4f0'), r.genre === 'portail' ? p / 4 : 0, 1.2, 0.03).userData.plan = false;
  return patiner(g, { hauteur: 0.5, force: 0.35 });
}

const bloc = (nom, machine, creer, plus = {}) => ({ plan2D: 'bloc', cle: `base:${nom}`, machine, creer, ...plus });
export const variantes = [
  bloc('Eau', 'Point d\'eau de chantier : borne à 2 robinets sur dalle, tuyau enroulé', creerEau),
  bloc('Elec', 'Coffret électrique de chantier sur piétement, prises 230 V et 400 V', creerElec),
  bloc('Armoire électrique de chantier', 'Armoire électrique de chantier à 2 portes, prises sur le côté', creerArmoire),
  bloc('Elec Gene', 'Groupe électrogène capoté insonorisé sur châssis-réservoir', creerGroupe),
  bloc('Abri à vélos', 'Abri à vélos à toit cintré translucide, 6 arceaux, 6 vélos', creerAbri),
  { plan2D: 'bloc', cle: 'dyn:parking', machine: 'Places de parking réservées : marquage peint au sol et panneau « P réservé » par place', creer: creerParking, emprise: false },
  { plan2D: 'bloc', cle: 'dyn:portail', machine: 'Portail de chantier grillagé à 2 vantaux (ou coulissant), poteaux lestés, chaîne et cadenas', creer: creerPortail, emprise: false },
  { plan2D: 'bloc', cle: 'dyn:portillon', machine: 'Portillon de chantier grillagé à 1 vantail, poteaux lestés', creer: creerPortail, emprise: false },
];
export default bloc('Poubelle', 'Poubelle de tri à roulettes de 240 litres', creerPoubelle);
