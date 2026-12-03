// Voiture (bloc « Voiture Grise », 1,91 × 4,15 m rétroviseurs compris, avant vers +z). Refaite le 03.12 d'après les
// images d'une Renault Clio IV envoyées par l'utilisateur (sans logo) : caisse galbée d'une pièce (nez plongeant, épaules
// arrière larges), pavillon vitré sombre qui se resserre vers le haut, toit et montants peints, montant central noir,
// lunette inclinée sous un becquet, phares étirés, calandre noire en bandeau, baguettes noires en bas des portes.
// La forme est donnée par des coupes en travers (tableaux CAISSE et VITRAGE), de l'avant vers l'arrière. À VALIDER.
import * as THREE from 'three';
import { MAT, peinture } from '../matieres.js';
import { ajouter, boite, cylindre, profil, barre, tube, sphere, patiner } from '../formes.js';
import { roue } from '../pieces.js';
import { arcProfil, toleProfil } from './commun-lot-a.js';

// coupes de la caisse : [z, bas, demi-largeur, hauteur du flanc (ceinture), hauteur au milieu (capot, hayon)]
const CAISSE = [[2.04, 0.34, 0.5, 0.56, 0.6], [1.97, 0.24, 0.72, 0.66, 0.71], [1.75, 0.19, 0.83, 0.74, 0.81], [1.3, 0.18, 0.865, 0.81, 0.89], [0.92, 0.18, 0.865, 0.88, 0.95],
  [0.0, 0.18, 0.865, 0.93, 0.93], [-0.9, 0.18, 0.87, 0.98, 0.98], [-1.35, 0.19, 0.87, 1.02, 1.02], [-1.8, 0.23, 0.83, 1.04, 1.06], [-1.99, 0.3, 0.72, 1.0, 1.03], [-2.06, 0.4, 0.55, 0.9, 0.93]];
// coupes du pavillon : [z, hauteur du bas, demi-largeur en bas, hauteur du toit, demi-largeur du toit]
const VITRAGE = [[0.98, 0.9, 0.77, 0.93, 0.7], [0.62, 0.92, 0.8, 1.2, 0.64], [0.22, 0.93, 0.81, 1.43, 0.58], [-0.4, 0.95, 0.815, 1.47, 0.6], [-1.15, 1.0, 0.81, 1.44, 0.58], [-1.62, 1.03, 0.77, 1.37, 0.54], [-1.97, 1.03, 0.68, 1.07, 0.56]];

const coupeCaisse = ([z, b, l, f, m]) => [[0, b, z], [l * 0.8, b, z], [l * 0.97, b + 0.1, z], [l, (b + f) / 2, z], [l * 0.985, f - 0.07, z], [l * 0.93, f, z], [l * 0.5, m, z], [0, m + 0.005, z],
  [-l * 0.5, m, z], [-l * 0.93, f, z], [-l * 0.985, f - 0.07, z], [-l, (b + f) / 2, z], [-l * 0.97, b + 0.1, z], [-l * 0.8, b, z]];
const coupeVitrage = ([z, b, lb, t, lt]) => [[0, b - 0.04, z], [lb, b - 0.04, z], [lb, b, z], [(lb + lt) / 2 + 0.025, (b + t) / 2, z], [lt, t - 0.06, z], [lt * 0.8, t, z], [0, t + 0.012, z],
  [-lt * 0.8, t, z], [-lt, t - 0.06, z], [-(lb + lt) / 2 - 0.025, (b + t) / 2, z], [-lb, b, z], [-lb, b - 0.04, z]];

/**
 * Peau lisse tendue sur des coupes (chacune : même nombre de points [x, y, z]) : les coupes sont d'abord multipliées en
 * long (N) et en travers (M) par des courbes, puis chaque petit carreau va à la matière choisie par matiere(u, z, y) :
 * u = place autour de la coupe, comptée en points de la coupe d'origine (0 = bas au milieu, puis le côté droit…).
 * trous : [{ z, y, r, de, a }] = trous ronds dans le flanc (passages de roue), centre (z, y), rayon r, pour les points de
 * la coupe d'origine de « de » à « a » (comptés des deux côtés) : les points tombés dans le rond sont ramenés sur son bord
 * (bord bien rond), les carreaux entièrement dedans sont retirés.
 * Les vitres, les phares et les feux sont ainsi des morceaux de la même surface : pas de pièce posée dessus.
 */
export function peau(parent, coupes, matiere, N = 80, M = 72, trous = []) {
  const n = coupes[0].length;
  const v3 = (p) => new THREE.Vector3(p[0], p[1], p[2]);
  const longues = Array.from({ length: n }, (_, k) => new THREE.CatmullRomCurve3(coupes.map((c) => v3(c[k])), false, 'centripetal'));
  const P = [];
  for (let i = 0; i < N; i++) {
    const tour = new THREE.CatmullRomCurve3(longues.map((c) => c.getPoint(i / (N - 1))), true, 'centripetal');
    for (let j = 0; j < M; j++) P.push(tour.getPoint(j / M));
  }
  const dedans = new Uint8Array(N * M);
  for (const t of trous) for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const k = Math.min(j, M - j) / M * n, p = P[i * M + j], d = Math.hypot(p.z - t.z, p.y - t.y);
    if (k < t.de || k > t.a || d >= t.r) continue;
    dedans[i * M + j] = 1;
    if (p.y < t.y) p.z = t.z + Math.sign(p.z - t.z || 1) * Math.sqrt(t.r * t.r - (p.y - t.y) ** 2); // sous l'axe de la roue : on s'écarte à l'horizontale (rien ne descend sous la caisse)
    else if (d > 1e-6) { p.z = t.z + ((p.z - t.z) * t.r) / d; p.y = t.y + ((p.y - t.y) * t.r) / d; }
  }
  const centre = (i) => { const c = new THREE.Vector3(); for (let j = 0; j < M; j++) c.add(P[i * M + j]); return c.divideScalar(M); };
  P.push(centre(0), centre(N - 1));
  const pos = new Float32Array(P.length * 3); P.forEach((p, k) => p.toArray(pos, k * 3));
  const parMat = new Map();
  const tri = (m, a, b, c) => { if (!parMat.has(m)) parMat.set(m, []); parMat.get(m).push(a, b, c); };
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < M; j++) {
    const a = i * M + j, b = i * M + ((j + 1) % M), c = a + M, d = b + M;
    const m = matiere(((j + 0.5) / M) * n, (P[a].z + P[d].z) / 2, (P[a].y + P[d].y) / 2);
    if (!m || (dedans[a] && dedans[b] && dedans[c] && dedans[d])) continue;
    tri(m, a, d, b); tri(m, a, c, d);
  }
  const m0 = matiere(0, P[0].z, 0), m1 = matiere(0, P[(N - 1) * M].z, 0);
  for (let j = 0; j < M; j++) { tri(m0, P.length - 2, j, (j + 1) % M); tri(m1, P.length - 1, (N - 1) * M + ((j + 1) % M), (N - 1) * M + j); }
  const tout = new THREE.BufferGeometry(); tout.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  tout.setIndex([...parMat.values()].flat()); tout.computeVertexNormals(); // normales calculées sur toute la peau : pas de cassure entre vitre et tôle
  const res = [];
  for (const [m, idx] of parMat) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', tout.attributes.position); geo.setAttribute('normal', tout.attributes.normal); geo.setIndex(idx); res.push(ajouter(parent, geo.toNonIndexed(), m)); }
  return res;
}

/** Voiture citadine 5 portes. couleur : teinte de la carrosserie. */
export function creerVoiture({ couleur = '#9ea3a8' } = {}) {
  const g = new THREE.Group();
  const C = peinture(couleur, { rugosite: 0.28, vernis: 1 }), P = MAT.plastique, O = MAT.ombre, R = 0.315, ZAV = 1.28, ZAR = -1.31;
  const V = peinture('#18222a', { rugosite: 0.05, vernis: 1, genre2D: 'verre' });
  const PH = peinture('#2a3036', { rugosite: 0.04, vernis: 1, genre2D: 'verre' }), FR = MAT.feuRouge;
  for (const z of [ZAV, ZAR]) for (const s of [-1, 1]) {
    roue(g, R, 0.2, s * 0.765, z, { cote: s, sculpture: 'route', jante: 'voiture' });
    // passage de roue : la caisse est trouée autour de la roue (voir peau), une lèvre peinte borde le trou, une coquille sombre le ferme au fond
    profil(g, toleProfil(arcProfil(z, R, R + 0.062, 0, 180, 24), 0.02), 0.36, O, { x: s * 0.68, arrondi: 0.002 }).userData.plan = false;
    profil(g, arcProfil(z, R, R + 0.08, 0, 180, 20), 0.02, O, { x: s * 0.5, arrondi: 0.002 }).userData.plan = false;
  }
  const sym = (u, n) => Math.min(u, n - u); // même règle des deux côtés de la voiture
  // caisse : phares étirés sur l'épaule avant, bandeau noir entre eux, bas de boucliers noirs, feux arrière en amande
  peau(g, CAISSE.map(coupeCaisse), (u, z, y) => {
    const k = sym(u, 14);
    if (z > 1.64 && z < 1.985 && k > 5.0 && k < 5.75) return PH; // phare étiré sur l'épaule
    if (z > 1.965 && k >= 5.6 && y > 0.5) return P;
    if (z > 1.93 && k < 2.6 && k > 0.4) return P;
    if (z < -1.62 && z > -2.02 && k > 4.2 && k < 5.3) return FR;
    if (z < -1.96 && k < 2.3 && k > 0.4) return P;
    if (k < 1.4 && Math.abs(z) < 1.9) return O;
    return C;
  }, 110, 72, [ZAV, ZAR].map((z) => ({ z, y: R, r: R + 0.06, de: 0.5, a: 5 }))).forEach((m) => { m.userData.piece = 'caisse'; });
  // pavillon : pare-brise, vitres de côté et lunette sombres ; toit, montants et custodes peints
  peau(g, VITRAGE.map(coupeVitrage), (u, z) => {
    const k = sym(u, 12);
    if (k > 4.75) return z > 0.26 || z < -1.66 ? V : C; // dessus : pare-brise, toit, lunette
    if (k > 2.2 && k < 4.1 && z < 0.7 && z > -1.22) return z < -0.29 && z > -0.37 ? P : V; // vitres de côté, montant central noir
    return C;
  }, 90, 72).forEach((m) => { m.userData.piece = 'pavillon'; });
  for (const s of [-1, 1]) {
    // côté : joints de portes, poignées, baguette noire du bas, rétroviseur
    for (const z of [0.86, -0.33, -1.02]) boite(g, 0.006, 0.62, 0.008, O, s * 0.869, 0.6, z, 0.002).userData.plan = false;
    for (const z of [-0.2, -0.95]) boite(g, 0.03, 0.028, 0.14, C, s * 0.868, 0.87, z, 0.012).userData.plan = false;
    boite(g, 0.02, 0.07, 1.7, P, s * 0.868, 0.36, -0.02, 0.01).userData.plan = false;
    barre(g, [s * 0.8, 0.97, 0.72], [s * 0.92, 1.01, 0.7], 0.035, P, { rond: true });
    sphere(g, 0.1, C, s * 0.93, 1.05, 0.69, { ex: 0.5, ey: 0.7, ez: 1.1, seg: 14 }).userData.piece = 'retroviseur';
    cylindre(g, 0.045, 0.03, MAT.phare, 'z', s * 0.6, 0.36, 1.99, { seg: 12 }).userData.plan = false; // antibrouillard
    const op = boite(g, 0.16, 0.05, 0.06, MAT.phare, s * 0.69, 0.71, 1.8, 0.02); op.rotation.y = s * 0.6; op.userData.plan = false; // projecteur dans le phare
    tube(g, [[s * 0.1, 0.955, 0.99], [s * 0.55, 0.95, 0.97]], 0.007, O).userData.plan = false; // essuie-glace
  }
  boite(g, 0.48, 0.11, 0.012, peinture('#f2f2ee', { rugosite: 0.4 }), 0, 0.4, 2.035, 0.004).userData.plan = false; // plaque avant
  boite(g, 1.12, 0.03, 0.16, C, 0, 1.385, -1.64, 0.012).userData.piece = 'becquet'; boite(g, 0.3, 0.018, 0.02, FR, 0, 1.372, -1.725, 0.004).userData.plan = false;
  boite(g, 0.9, 0.012, 0.012, MAT.chrome, 0, 0.74, -2.07, 0.003).userData.plan = false;
  boite(g, 0.5, 0.11, 0.012, peinture('#f2f2ee', { rugosite: 0.4 }), 0, 0.5, -2.06, 0.004).userData.plan = false;
  tube(g, [[0, 1.45, -1.3], [0, 1.47, -1.31], [0, 1.72, -1.5]], 0.006, O).userData.plan = false;
  cylindre(g, 0.03, 0.2, MAT.acierSombre, 'z', -0.45, 0.22, -1.98, { seg: 10 }).userData.plan = false;
  boite(g, 1.3, 0.1, 3.4, O, 0, 0.2, 0, 0.02).userData.plan = false; // dessous
  return patiner(g, { hauteur: 0.6, force: 0.25 });
}

export default { plan2D: 'bloc', cle: 'base:Voiture Grise', machine: 'Citadine 5 portes (type Renault Clio IV, d\'après les images du 03.12), sans logo', creer: creerVoiture };

const CLIO = 'Citadine 5 portes (type Renault Clio IV), sans logo';
export const variantes = [['Blanche', '#eef0ee'], ['Rouge', '#b8151b'], ['Verte', '#2e6f4a']].map(([nom, teinte]) => ({ plan2D: 'bloc', cle: `base:Voiture ${nom}`, machine: `${CLIO}, ${nom.toLowerCase()}`, creer: ({ couleur = teinte } = {}) => creerVoiture({ couleur }) }));
