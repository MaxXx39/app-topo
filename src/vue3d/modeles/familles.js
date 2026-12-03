// Familles de modèles 3D des blocs de Plans de chantier (0.381.0, demande du 01.12 : tous les blocs en 2D / 3D, validés
// par planches numérotées) : conteneurs de base vie, bennes, installations, stockage, sécurité, signalisation, arbres,
// portails. Chaque famille reconnaît ses blocs (clé ou nom) et renvoie une fabrique ({ couleur }) → THREE.Group.
// Repère : x = x du symbole, y = hauteur, z = −y du symbole. Dessins indicatifs, À VALIDER.
import * as THREE from 'three';
import { FAMILLES_3D } from './blocs.js';
import { peinture, M, ajouter, boite, cylindre, barre, profil, vitre, roue, plaqueTexte, gyrophare } from './outils3d.js';
import { panneauDepuis2D } from './depuis-2d.js';
import { dessinerPrimitives } from '../../plans-chantier/dessin.js';
import { reglagesArbre, TEINTES_ARBRE } from '../../topo/arbre-dynamique.js';
import { reglagesPortail } from '../../topo/portail-dynamique.js';
import { reglagesMat, basePylone, traversePylone, crosseEclairage, CONSOLE_CFF } from '../../topo/mat-dynamique.js';
import { transformeEscalier, DECALAGE_ETAGE } from '../../topo/symboles.js';

const boiteDu = (e) => {
  const b = e.symbole?.boite;
  if (Array.isArray(b)) return b;
  const l = e.symbole?.largeur ?? 1, h = e.symbole?.hauteur ?? 1;
  return [-l / 2, -h / 2, l / 2, h / 2];
};
const dims = (e) => { const [x0, y0, x1, y1] = boiteDu(e); return { l: x1 - x0, w: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 }; };
const ajouterFamille = (teste, fabrique) => FAMILLES_3D.push((e) => (teste(e) ? (opts) => fabrique(e, opts ?? {}) : null));
const nom = (e) => e.nom ?? '';
let alea = 7;
const rnd = () => ((alea = (alea * 16807) % 2147483647) / 2147483647);

// ------------------------------------------------------------------ Conteneurs de base vie (bleus comme le 2D)
/** Conteneur de chantier l × w (m), 2,6 m de haut : cadre, tôle ondulée, fenêtres, porte, plaque. */
export function conteneur({ l = 6.06, w = 2.44, couleur = '#4f6f96', texte = '', fenetres = 2, portes = 'cote', h = 2.6 } = {}) {
  const g = new THREE.Group(), C1 = peinture(couleur, { rugosite: 0.5, metal: 0.3 }), CADRE = peinture('#' + new THREE.Color(couleur).multiplyScalar(0.72).getHexString(), { metal: 0.4 }); // 0.382.0 : plus de cadre noir
  boite(g, l - 0.1, h - 0.3, w - 0.12, C1, 0, h / 2, 0, 0.01);
  const n = Math.max(6, Math.round(l / 0.23)), ondes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, h - 0.34, 0.05), peinture('#' + new THREE.Color(couleur).multiplyScalar(0.82).getHexString(), { metal: 0.35 }), 2 * n);
  const m4 = new THREE.Matrix4(); let k = 0;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { m4.makeTranslation(-l / 2 + 0.2 + (i * (l - 0.4)) / (n - 1), h / 2, s * (w / 2 - 0.05)); ondes.setMatrixAt(k++, m4); }
  ondes.castShadow = true; g.add(ondes);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) boite(g, 0.16, h, 0.16, CADRE, sx * (l / 2 - 0.08), h / 2, sz * (w / 2 - 0.08), 0.01);
  for (const y of [0.075, h - 0.075]) { for (const sz of [-1, 1]) boite(g, l, 0.15, 0.14, CADRE, 0, y, sz * (w / 2 - 0.07), 0.01); for (const sx of [-1, 1]) boite(g, 0.14, 0.15, w, CADRE, sx * (l / 2 - 0.07), y, 0, 0.01); }
  boite(g, l - 0.1, 0.06, w - 0.1, C1, 0, h - 0.09, 0, 0.01); // 0.386.0 : toit de la couleur des murs
  const zF = w / 2 + 0.01; // façade : côté −y du symbole (+z)
  const xs = fenetres <= 0 ? [] : fenetres === 1 ? [l * 0.27] : fenetres === 2 ? [-l * 0.28, l * 0.27] : [-l * 0.35, -l * 0.05, l * 0.3];
  for (const x of xs) { boite(g, 1.2, 1.05, 0.06, peinture('#f2f2f2'), x, 1.5, zF, 0.01); boite(g, 1.05, 0.9, 0.02, peinture('#9fb8c8', { rugosite: 0.1, metal: 0.5, vernis: 1 }), x, 1.5, zF + 0.035, 0); /* vitre claire (reflet du ciel) */ boite(g, 1.2, 0.18, 0.12, peinture('#e5e7ea'), x, 2.12, zF + 0.02, 0.01); }
  // 0.401.0 (essai du 02.12 « la porte couleur façade ») : porte de la couleur des murs, à peine plus foncée, dans un cadre.
  if (portes === 'cote') { const xP = fenetres ? 0 : -l * 0.3; boite(g, 1.05, 2.16, 0.05, CADRE, xP, 1.2, zF, 0.01); boite(g, 0.92, 2.04, 0.06, peinture('#' + new THREE.Color(couleur).multiplyScalar(0.92).getHexString(), { rugosite: 0.5, metal: 0.3 }), xP, 1.18, zF + 0.01, 0.01); boite(g, 0.04, 0.04, 0.12, M.acier, xP + 0.33, 1.1, zF + 0.05, 0.01); }
  else { for (const s of [-1, 1]) boite(g, 0.04, h - 0.4, w / 2 - 0.15, peinture('#' + new THREE.Color(couleur).multiplyScalar(0.9).getHexString(), { metal: 0.35 }), l / 2 + 0.02, h / 2, s * (w / 4), 0.01); for (const s of [-0.12, 0.12]) barre(g, [l / 2 + 0.06, 0.2, s], [l / 2 + 0.06, h - 0.2, s], 0.04, M.acier, true); }
  if (texte) plaqueTexte(g, texte, Math.min(1.6, 0.18 * texte.length + 0.3), 0.3, (xs.length ? 0 : -l * 0.3), 2.35, zF + 0.05, 0, { fond: '#ffffff', encre: '#1b2b36' });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) boite(g, 0.35, 0.18, 0.35, peinture('#6d6f70'), sx * (l / 2 - 0.4), -0.09, sz * (w / 2 - 0.35), 0.01);
  g.children.forEach((c) => { c.position.y += 0.18; });
  return g;
}
const TEXTES_BV = [['Bureau CM', 'BUREAU CM'], ['Bureau DT', 'BUREAU DT'], ['double Ref Bur', 'RÉFECTOIRE · BUREAU'], ['double Vest Bur', 'VESTIAIRE · BUREAU'], ['double Vest Ref', 'VESTIAIRE · RÉFECTOIRE'], ['Bureau', 'BUREAU'], ['Refectoire', 'RÉFECTOIRE'], ['Vestiaire', 'VESTIAIRE'], ['Outils', 'OUTILS'], ['Douches', 'DOUCHES']];
ajouterFamille((e) => /^Base Vie /.test(nom(e)) && !/Rassemblement/.test(nom(e)) || nom(e) === 'Douches' || e.cle === 'etage' || (e.cle === 'base:Base Vie Contenair' && (e.pose?.etage || e.etage)), (e, { couleur }) => {
  const { l, w } = dims(e);
  const t = (TEXTES_BV.find(([m]) => nom(e).includes(m)) ?? [null, ''])[1];
  const outils = /Outils|Contenair/.test(nom(e));
  const opts = { l, w, couleur: couleur || '#4f6f96', texte: t, fenetres: outils ? 0 : /double/.test(nom(e)) ? 3 : nom(e) === 'Douches' ? 1 : 2, portes: outils ? 'bout' : 'cote' };
  if (e.cle !== 'etage' && !(e.pose?.etage || e.etage)) return conteneur(opts);
  return baseVieEtage(opts, e.pose?.etage?.pose ?? e.etage?.pose ?? 0);
});

/**
 * Base-vie à étage (0.382.0, demande du 01.12 : « gérer l'escalier comme dessiné, suivant les 8 positions ») : 2 conteneurs,
 * celui du haut décalé comme en 2D (DECALAGE_ETAGE), escalier extérieur droit + palier, posés exactement là où le bloc 2D
 * les dessine. Dans la pose 0 (repère du bloc 2D centré) : volée le long du grand côté du bas, de x = 0 (pied) à x = −3,02
 * (haut), sur y −2,02 à −1,235 ; palier le long du petit côté gauche, x −3,80 à −3,02, y −2,02 à 1,235 ; les autres poses
 * sont obtenues par la même transformation que le 2D (transformeEscalier).
 */
function baseVieEtage(opts, pose) {
  const g = new THREE.Group(), GAL = peinture('#b9bec3', { metal: 0.75, rugosite: 0.35 });
  const L = 6.04, W = 2.47, cx = -L / 2, cy = -W / 2, H = 2.62;
  g.add(conteneur({ ...opts, texte: 'VESTIAIRE', fenetres: 2, portes: 'cote' }));
  const haut = conteneur({ ...opts, texte: 'BUREAU', fenetres: 2, portes: 'cote' }); haut.position.set(-DECALAGE_ETAGE, H, -DECALAGE_ETAGE); g.add(haut);
  const f = transformeEscalier(pose, L, W);
  /** Point (x, y) de la pose 0 (repère centré) → (x, y) de la pose voulue. */
  const P = (x, y) => { const [u, v] = f(x - cx, y - cy); return [u + cx, v + cy]; };
  /** Rectangle de la pose 0 → boîte posée (les transformations ne font que des échanges et des miroirs). */
  const rect = (x0, y0, x1, y1, h, yBas, mat) => { const [a0, b0] = P(x0, y0), [a1, b1] = P(x1, y1); const l = Math.abs(a1 - a0), w = Math.abs(b1 - b0); return boite(g, l, h, w, mat, (a0 + a1) / 2, yBas + h / 2, -(b0 + b1) / 2, 0.005); };
  const n = 13, xPied = 0, xHaut = -3.02, yA = -2.02, yB = -1.27;
  for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n; rect(xPied + (xHaut - xPied) * t0, yA, xPied + (xHaut - xPied) * t1, yB, 0.04, H * t1 - 0.04, GAL); }
  rect(-3.8, yA, xHaut, 1.235, 0.06, H, GAL); // palier
  // limons, poteaux, garde-corps (points de la pose 0 transformés)
  const V3 = (x, y, z) => { const [a, b] = P(x, y); return [a, z, -b]; };
  for (const y of [yA, yB]) barre(g, V3(xPied, y, 0), V3(xHaut, y, H), 0.08, GAL);
  barre(g, V3(xPied, yA, 1.0), V3(xHaut, yA, H + 1.0), 0.04, GAL, true);
  for (const [x, y] of [[-3.8, yA], [-3.8, 1.235], [xHaut, yA], [-3.8, -0.4]]) barre(g, V3(x, y, 0), V3(x, y, H + 1.05), 0.07, GAL, true);
  barre(g, V3(-3.8, yA, H + 1.05), V3(-3.8, 1.235, H + 1.05), 0.04, GAL, true);
  barre(g, V3(-3.8, yA, H + 1.05), V3(xHaut, yA, H + 1.05), 0.04, GAL, true);
  barre(g, V3(-3.8, yA, H + 0.5), V3(-3.8, 1.235, H + 0.5), 0.03, GAL, true);
  return g;
}

// ------------------------------------------------------------------ Bennes (ouvertes, chargement selon le nom)
function benne({ l = 1.75, w = 3.5, couleur = '#e08d0b', contenu = '#8a7d6e', texte = '', h = 1.3, grande = false } = {}) {
  const g = new THREE.Group(), O = peinture(couleur, { rugosite: 0.45, metal: 0.3 });
  const geo = new THREE.BufferGeometry(), l0 = w * 0.8, l1 = w, w0 = l * 0.86, w1 = l;
  const v = [[-w0 / 2, 0, -l0 / 2], [w0 / 2, 0, -l0 / 2], [w0 / 2, 0, l0 / 2], [-w0 / 2, 0, l0 / 2], [-w1 / 2, h, -l1 / 2], [w1 / 2, h, -l1 / 2], [w1 / 2, h, l1 / 2], [-w1 / 2, h, l1 / 2]];
  const f = [[0, 2, 1], [0, 3, 2], [0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7]];
  geo.setAttribute('position', new THREE.Float32BufferAttribute(f.flat().flatMap((i) => v[i]), 3)); geo.computeVertexNormals();
  const coque = ajouter(g, geo, new THREE.MeshStandardMaterial({ color: couleur, side: THREE.DoubleSide, roughness: 0.45, metalness: 0.3 }), 0, 0.12, 0); void coque;
  for (const sx of [-1, 1]) boite(g, 0.1, 0.12, l0, M.noir, sx * w0 * 0.33, 0.06, 0, 0.01);
  for (let i = 0; i < (grande ? 5 : 3); i++) for (const sx of [-1, 1]) boite(g, 0.05, h * 0.9, 0.08, O, sx * (w1 / 2 - 0.02 - (w1 - w0) * 0.1), 0.12 + h * 0.5, -l1 * 0.35 + (i * l1 * 0.7) / Math.max(1, (grande ? 4 : 2)), 0.01);
  const rem = ajouter(g, new THREE.BoxGeometry(w1 - 0.15, 0.12, l1 - 0.25), peinture(contenu, { rugosite: 1, metal: 0, vernis: 0 }), 0, 0.12 + h * 0.82, 0); void rem;
  for (let i = 0; i < 9; i++) { const b = ajouter(g, new THREE.BoxGeometry(0.15 + rnd() * 0.4, 0.12, 0.15 + rnd() * 0.6), peinture(contenu, { rugosite: 1, metal: 0, vernis: 0 }), -w1 * 0.3 + rnd() * w1 * 0.6, 0.12 + h * 0.88 + rnd() * 0.12, -l1 * 0.35 + rnd() * l1 * 0.7); b.rotation.y = rnd() * 3; }
  if (texte) plaqueTexte(g, texte, Math.min(w1 * 0.8, 1.3), 0.32, w1 / 2 + 0.02, 0.75, 0, Math.PI / 2, { fond: '#ffffff', encre: '#1a1a1a' });
  return g;
}
const CONTENUS = [['bois', '#8a5a2b', 'BOIS'], ['métal', '#7d858c', 'MÉTAL'], ['inertes', '#a59f93', 'INERTES'], ['plâtre', '#e6e3dc', 'PLÂTRE'], ['recyclage', '#6f7d5a', 'RECYCLAGE'], ['déchets', '#5b5f4f', 'DÉCHETS']];
ajouterFamille((e) => /^Benne/.test(nom(e)) && !/béton|Decantation/.test(nom(e)), (e, { couleur }) => {
  const { l, w } = dims(e), c = CONTENUS.find(([m]) => nom(e).includes(m));
  return benne({ l, w, couleur: couleur || '#e08d0b', contenu: c?.[1] ?? '#8a7d6e', texte: c?.[2] ?? '', grande: /6x4/.test(nom(e)), h: /6x4/.test(nom(e)) ? 1.6 : 1.3 });
});
ajouterFamille((e) => nom(e) === 'Benne Decantation', (e, { couleur }) => { // bac de décantation : caisse acier à compartiments, eau
  const { l, w } = dims(e), g = new THREE.Group(), C = peinture(couleur || '#5b6b7a', { metal: 0.4 });
  boite(g, l, 0.1, w, C, 0, 0.05, 0, 0.01);
  for (const sx of [-1, 1]) boite(g, 0.08, 1.4, w, C, sx * (l / 2 - 0.04), 0.7, 0, 0.01);
  for (const sz of [-1, 1]) boite(g, l, 1.4, 0.08, C, 0, 0.7, sz * (w / 2 - 0.04), 0.01);
  for (const z of [-w / 6, w / 6]) boite(g, l - 0.1, 1.1, 0.05, C, 0, 0.6, z, 0.01);
  boite(g, l - 0.16, 0.04, w - 0.16, peinture('#6f8a7a', { rugosite: 0.1, vernis: 1 }), 0, 1.0, 0, 0.005);
  return g;
});

// ------------------------------------------------------------------ Petits éléments de base vie
ajouterFamille((e) => /^WC/.test(nom(e)), (e, { couleur }) => { const g = new THREE.Group(), { l, w } = dims(e), C = peinture(couleur || '#2f77b6', { rugosite: 0.4 }); boite(g, l, 2.3, w, C, 0, 1.15, 0, 0.04); boite(g, l + 0.06, 0.08, w + 0.06, peinture('#e9eef2'), 0, 2.34, 0, 0.03); boite(g, l * 0.7, 1.95, 0.04, peinture('#' + new THREE.Color(couleur || '#2f77b6').multiplyScalar(0.85).getHexString()), 0, 1.05, w / 2 + 0.01, 0.01); plaqueTexte(g, 'WC', 0.36, 0.22, 0, 1.75, w / 2 + 0.04, 0); return g; });
ajouterFamille((e) => nom(e) === 'Poubelle', (e, { couleur }) => { const g = new THREE.Group(), { l } = dims(e), C = peinture(couleur || '#2e7d32', { rugosite: 0.5 }); profil(g, [[-l * 0.42, 0.08], [l * 0.42, 0.08], [l * 0.48, 1.05], [-l * 0.48, 1.05]], l * 0.85, C, 0, 0.03); boite(g, l * 0.9, 0.06, l, C, 0, 1.08, 0, 0.02); for (const sx of [-1, 1]) cylindre(g, 0.1, 0.05, M.caoutchouc, 'x', sx * l * 0.4, 0.1, -l * 0.4, 14); return g; });
ajouterFamille((e) => nom(e) === 'Eau' || nom(e) === 'Elec', (e, { couleur }) => { const g = new THREE.Group(), { l, w } = dims(e), eau = nom(e) === 'Eau'; boite(g, l * 0.7, 1.1, Math.max(0.3, w * 0.6), peinture(couleur || (eau ? '#2f8fd8' : '#e8710f')), 0, 0.55, 0, 0.03); plaqueTexte(g, eau ? 'EAU' : '⚡', 0.4, 0.22, 0, 0.85, Math.max(0.3, w * 0.6) / 2 + 0.01, 0, { fond: eau ? '#2f8fd8' : '#f5d90a', encre: eau ? '#fff' : '#111' }); return g; });
ajouterFamille((e) => nom(e) === 'Elec Gene', (e, { couleur }) => { const g = new THREE.Group(), { l, w } = dims(e), C = peinture(couleur || '#f2c200', { rugosite: 0.4, metal: 0.3 }); boite(g, l, 0.22, w, M.noir, 0, 0.11, 0, 0.02); boite(g, l * 0.97, 1.55, w * 0.95, C, 0, 1.0, 0, 0.05); for (let i = 0; i < 8; i++) boite(g, 0.05, 0.6, 0.02, M.noir, -l * 0.4 + i * 0.12, 1.0, w * 0.48, 0.005); cylindre(g, 0.07, 0.45, M.acier, 'y', l * 0.35, 1.95, -w * 0.2, 10); plaqueTexte(g, 'GROUPE ÉLECTROGÈNE', 1.5, 0.25, l * 0.15, 1.5, w * 0.48 + 0.01, 0, { fond: couleur || '#f2c200', encre: '#1b1b1b', taille: 0.6 }); return g; });
ajouterFamille((e) => nom(e) === 'Abri à vélos', (e, { couleur }) => { const g = new THREE.Group(), { l, w } = dims(e), GAL = peinture(couleur || '#9aa1a8', { metal: 0.7 }); for (const x of [-l / 2 + 0.1, l / 2 - 0.1]) for (const z of [-w / 2 + 0.1, w / 2 - 0.1]) barre(g, [x, 0, z], [x, 2.2, z], 0.08, GAL, true); boite(g, l, 0.05, w + 0.3, new THREE.MeshPhysicalMaterial({ color: '#cfe3ef', transparent: true, opacity: 0.55, roughness: 0.1 }), 0, 2.25, 0, 0.01).rotation.x = 0.08; for (let i = 0; i < 6; i++) { const x = -l / 2 + 0.5 + (i * (l - 1)) / 5; barre(g, [x, 0, -0.3], [x, 0.7, -0.3], 0.04, M.acier, true); barre(g, [x, 0.7, -0.3], [x, 0.7, 0.3], 0.04, M.acier, true); barre(g, [x, 0, 0.3], [x, 0.7, 0.3], 0.04, M.acier, true); } return g; });
ajouterFamille((e) => nom(e) === 'decrotteur', (e) => { const g = new THREE.Group(), { l, w } = dims(e); boite(g, l, 0.12, w, peinture('#5b6168', { metal: 0.6 }), 0, 0.06, 0, 0.01); const n = Math.round(w / 0.25); for (let i = 0; i < n; i++) boite(g, l * 0.92, 0.05, 0.06, M.acierSombre, 0, 0.14, -w / 2 + 0.15 + (i * (w - 0.3)) / (n - 1), 0.005); return g; });

// ------------------------------------------------------------------ Installations
ajouterFamille((e) => nom(e) === 'Armoire électrique de chantier', (e, { couleur }) => { const g = new THREE.Group(), { l, w } = dims(e); boite(g, l, 1.35, w, peinture(couleur || '#e8710f', { rugosite: 0.4 }), 0, 0.88, 0, 0.04); for (const sx of [-1, 1]) boite(g, 0.12, 0.2, w * 0.9, M.noir, sx * l * 0.38, 0.1, 0, 0.02); boite(g, l * 0.8, 0.6, 0.03, peinture('#' + new THREE.Color(couleur || '#e8710f').multiplyScalar(0.88).getHexString()), 0, 0.95, w / 2 + 0.01, 0.01); plaqueTexte(g, '⚡', 0.25, 0.25, 0, 1.38, w / 2 + 0.02, 0, { fond: '#f5d90a', encre: '#111' }); for (let i = 0; i < 4; i++) cylindre(g, 0.05, 0.08, M.noir, 'z', -l * 0.3 + i * 0.2, 0.42, w / 2 + 0.03, 10); return g; });
ajouterFamille((e) => nom(e) === 'Citerne à gasoil sur bac', (e, { couleur }) => { const g = new THREE.Group(), { l, w } = dims(e); boite(g, l, 0.55, w, peinture('#5d6166', { metal: 0.5 }), 0, 0.27, 0, 0.02); cylindre(g, w * 0.36, l * 0.8, peinture(couleur || '#c0262c', { rugosite: 0.4, metal: 0.3 }), 'x', 0, 0.55 + w * 0.36 + 0.1, 0, 28); for (const x of [-l * 0.28, l * 0.28]) boite(g, 0.2, 0.25, w * 0.6, M.acierSombre, x, 0.68, 0, 0.01); boite(g, 0.45, 0.55, 0.35, peinture('#f2c200'), l * 0.42, 0.85, w * 0.25, 0.03); plaqueTexte(g, 'GASOIL', 1.4, 0.38, 0, 0.55 + w * 0.36 + 0.1, w * 0.36 + 0.01, 0, { fond: couleur || '#c0262c', encre: '#fff' }); return g; });
ajouterFamille((e) => nom(e) === "Mât d'éclairage", (e, { couleur }) => { const g = new THREE.Group(), { l, w } = dims(e), C = peinture(couleur || '#f2c200', { rugosite: 0.4 }); boite(g, l * 0.75, 1.0, w * 0.6, C, 0, 0.9, 0, 0.05); for (const sx of [-1, 1]) roue(g, 0.33, 0.2, sx * w * 0.32, 0, { cote: sx }); barre(g, [l * 0.38, 0.6, 0], [l * 0.5 + 0.6, 0.4, 0], 0.08, M.acierSombre); for (const sx of [-1, 1]) for (const sz of [-1, 1]) barre(g, [sx * l * 0.3, 0.6, sz * w * 0.28], [sx * l * 0.45, 0.05, sz * w * 0.45], 0.07, M.acierSombre); cylindre(g, 0.09, 8.5, M.acier, 'y', 0, 5.6, 0, 12); boite(g, 0.9, 0.08, 0.08, M.acierSombre, 0, 9.8, 0, 0.01); for (let i = 0; i < 4; i++) boite(g, 0.42, 0.32, 0.12, M.phare, -0.33 + (i % 2) * 0.66, 9.55 + Math.floor(i / 2) * 0.42, 0.1, 0.03); return g; });
ajouterFamille((e) => nom(e) === 'Poste de lavage des roues', (e, { couleur }) => { const g = new THREE.Group(), { l, w } = dims(e), GAL = peinture('#8e959c', { metal: 0.6, rugosite: 0.4 }), J = peinture(couleur || '#f2c200'); const lr = l * 0.55; boite(g, lr, 0.42, w * 0.66, GAL, 0, 0.21, 0, 0.02); for (const s of [-1, 1]) { const r0 = boite(g, (l - lr) / 2 + 0.1, 0.1, w * 0.62, GAL, s * (lr / 2 + (l - lr) / 4), 0.2, 0, 0.01); r0.rotation.z = s * 0.2; } for (let i = 0; i < 10; i++) boite(g, lr * 0.95, 0.03, 0.04, M.acierSombre, 0, 0.44, -w * 0.3 + (i * w * 0.6) / 9, 0.005); for (const sz of [-1, 1]) boite(g, lr, 0.55, 0.12, J, 0, 0.5, sz * w * 0.34, 0.02); boite(g, 1.0, 1.1, 1.0, peinture('#2d3135'), l * 0.4, 0.55, -w * 0.42, 0.04); for (const sz of [-1, 1]) for (let i = 0; i < 5; i++) cylindre(g, 0.03, 0.12, M.acier, 'z', -lr * 0.4 + i * lr * 0.2, 0.62, sz * w * 0.28, 8); return g; });
ajouterFamille((e) => nom(e) === 'Silo à ciment', (e, { couleur }) => { const g = new THREE.Group(), { l } = dims(e), R = l * 0.38, C = peinture(couleur || '#d8dcdf', { metal: 0.5, rugosite: 0.3 }); for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; barre(g, [Math.cos(a) * R * 0.9, 0, Math.sin(a) * R * 0.9], [Math.cos(a) * R * 0.85, 3.5, Math.sin(a) * R * 0.85], 0.18, M.acierSombre); } ajouter(g, new THREE.ConeGeometry(R, 1.6, 24), C, 0, 3.0, 0).rotation.x = Math.PI; cylindre(g, R, 9, C, 'y', 0, 8.3, 0, 32); ajouter(g, new THREE.ConeGeometry(R, 0.6, 24), C, 0, 13.1, 0); barre(g, [R, 3.6, 0], [R + 0.1, 12.8, 0], 0.05, M.acier, true); for (let i = 0; i < 18; i++) boite(g, 0.4, 0.03, 0.03, M.acier, R + 0.1, 4 + i * 0.5, 0, 0.005); barre(g, [0, 2.1, 0], [l * 0.5, 0.9, 0], 0.25, M.acier, true); return g; });
ajouterFamille((e) => nom(e) === 'Centrale à béton mobile', (e, { couleur }) => { // trémies à granulats, convoyeur, malaxeur, 2 silos
  const g = new THREE.Group(), { l, w } = dims(e), C = peinture(couleur || '#e0702c', { metal: 0.3 }), G = peinture('#9aa1a8', { metal: 0.6 });
  for (let i = 0; i < 4; i++) { const x = -l * 0.42 + i * 2.6; boite(g, 2.4, 0.3, 3.2, G, x, 2.2, -w * 0.15, 0.01); profil(g, [[-1.6, 2.35], [1.6, 2.35], [1.6, 3.6], [-1.6, 3.6]], 2.4, C, x, 0.02).position.z = -w * 0.15; for (const sx of [-1, 1]) for (const sz of [-1, 1]) barre(g, [x + sx * 1.1, 0, -w * 0.15 + sz * 1.5], [x + sx * 1.1, 2.2, -w * 0.15 + sz * 1.5], 0.12, G); }
  barre(g, [-l * 0.45, 1.2, w * 0.1], [l * 0.2, 6.5, w * 0.1], 0.9, peinture('#3b3f44'));
  boite(g, 4, 3.2, 3.5, C, l * 0.25, 7.2, w * 0.05, 0.05); for (const sx of [-1, 1]) for (const sz of [-1, 1]) barre(g, [l * 0.25 + sx * 1.8, 0, w * 0.05 + sz * 1.6], [l * 0.25 + sx * 1.8, 5.6, w * 0.05 + sz * 1.6], 0.2, G);
  for (const x of [l * 0.38, l * 0.47]) { cylindre(g, 1.15, 9, peinture('#d8dcdf', { metal: 0.5 }), 'y', x, 8.5, -w * 0.32, 28); ajouter(g, new THREE.ConeGeometry(1.15, 1.4, 24), peinture('#d8dcdf', { metal: 0.5 }), x, 3.3, -w * 0.32).rotation.x = Math.PI; for (let i = 0; i < 4; i++) barre(g, [x + Math.cos(i * 1.57 + 0.78) * 1.0, 0, -w * 0.32 + Math.sin(i * 1.57 + 0.78) * 1.0], [x + Math.cos(i * 1.57 + 0.78) * 1.0, 4.0, -w * 0.32 + Math.sin(i * 1.57 + 0.78) * 1.0], 0.14, G); }
  conteneur({ l: 6, w: 2.4, couleur: '#4f6f96', texte: 'CENTRALE', fenetres: 1 }).position.set(-l * 0.2, 0, w * 0.35);
  const cab = conteneur({ l: 6, w: 2.4, couleur: '#4f6f96', texte: 'CENTRALE', fenetres: 1 }); cab.position.set(-l * 0.2, 0, w * 0.35); g.add(cab);
  return g;
});

// ------------------------------------------------------------------ Stockage
const BOIS = () => peinture('#b99366', { rugosite: 0.9, metal: 0, vernis: 0 });
const palette = (g, x, z, l = 1.2, w = 1.0) => { boite(g, l, 0.03, w, BOIS(), x, 0.135, z, 0.005); for (const dz of [-w * 0.42, 0, w * 0.42]) boite(g, l, 0.1, 0.1, BOIS(), x, 0.07, z + dz, 0.005); };
ajouterFamille((e) => nom(e) === 'Palette de parpaings', (e) => { const g = new THREE.Group(), P = peinture('#a6a49e', { rugosite: 1, vernis: 0 }); palette(g, 0, 0); for (let y = 0; y < 5; y++) for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) boite(g, 0.5, 0.19, 0.2, P, -0.28 + i * 0.56, 0.25 + y * 0.2, -0.36 + j * 0.24, 0.01); return g; });
ajouterFamille((e) => nom(e) === 'Sacs sur palette', (e) => { const g = new THREE.Group(), P = peinture('#d9cba8', { rugosite: 0.9, vernis: 0 }); palette(g, 0, 0); for (let y = 0; y < 6; y++) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) boite(g, 0.56, 0.12, 0.46, P, -0.29 + i * 0.58, 0.22 + y * 0.13, -0.24 + j * 0.48, 0.05); boite(g, 1.18, 0.02, 0.98, new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.25 }), 0, 0.98, 0, 0.01); return g; });
ajouterFamille((e) => nom(e) === 'Big-bags', (e) => { const g = new THREE.Group(), { l } = dims(e), B = peinture('#efeee8', { rugosite: 0.9, vernis: 0 }); for (let i = 0; i < 4; i++) { const x = (i % 2 ? 1 : -1) * l * 0.25, z = (i < 2 ? 1 : -1) * l * 0.25; boite(g, l * 0.46, 0.9, l * 0.46, B, x, 0.45, z, 0.12); for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) barre(g, [x + dx * l * 0.2, 0.9, z + dz * l * 0.2], [x + dx * l * 0.12, 1.1, z + dz * l * 0.12], 0.04, peinture('#e8b923'), true); } return g; });
ajouterFamille((e) => nom(e) === 'Bobine de câble', (e) => { const g = new THREE.Group(), { l, w } = dims(e), R = w / 2; for (const sx of [-1, 1]) cylindre(g, R, 0.1, peinture('#b88955', { rugosite: 0.9 }), 'x', sx * (l / 2 - 0.06), R, 0, 32); cylindre(g, R * 0.72, l - 0.2, peinture('#2b2f33', { rugosite: 0.6 }), 'x', 0, R, 0, 28); cylindre(g, 0.12, l + 0.02, peinture('#e0702c'), 'x', 0, R, 0, 14); return g; });
ajouterFamille((e) => nom(e) === 'Palette de tuyaux PVC', (e) => { const g = new THREE.Group(), { l, w } = dims(e), O = peinture('#c96a2b', { rugosite: 0.4 }); for (const x of [-l * 0.35, 0, l * 0.35]) boite(g, 0.12, 0.12, w, BOIS(), x, 0.06, 0, 0.005); const n = Math.floor(w / 0.2); for (let y = 0; y < 3; y++) for (let i = 0; i < n - (y % 2); i++) cylindre(g, 0.1, l, O, 'x', 0, 0.22 + y * 0.18, -w / 2 + 0.1 + (y % 2) * 0.1 + i * 0.2, 16); return g; });
ajouterFamille((e) => nom(e) === 'Plaques de roulage', (e) => { const g = new THREE.Group(), { l, w } = dims(e); for (let i = 0; i < 6; i++) { const p = boite(g, l, 0.025, w, peinture('#585e64', { metal: 0.7, rugosite: 0.5 }), (rnd() - 0.5) * 0.06, 0.015 + i * 0.027, (rnd() - 0.5) * 0.05, 0.005); p.rotation.y = (rnd() - 0.5) * 0.02; } return g; });
ajouterFamille((e) => nom(e) === 'Regards préfabriqués', (e) => { const g = new THREE.Group(), { l } = dims(e), B = peinture('#b8b6ae', { rugosite: 0.95, vernis: 0 }); for (let i = 0; i < 4; i++) { const x = (i % 2 ? 1 : -1) * l * 0.25, z = (i < 2 ? 1 : -1) * l * 0.25; for (let k = 0; k < 2; k++) { const anneau = ajouter(g, new THREE.CylinderGeometry(0.55, 0.55, 0.5, 28, 1, true), new THREE.MeshStandardMaterial({ color: '#b8b6ae', side: THREE.DoubleSide, roughness: 0.95 }), x, 0.25 + k * 0.52, z); void anneau; } ajouter(g, new THREE.TorusGeometry(0.5, 0.06, 6, 28), B, x, 1.03, z).rotation.x = Math.PI / 2; } return g; });
ajouterFamille((e) => nom(e) === "Stock d'armatures", (e) => { const g = new THREE.Group(), { l, w } = dims(e); for (const x of [-l * 0.36, 0, l * 0.36]) boite(g, 0.12, 0.12, w, BOIS(), x, 0.06, 0, 0.005); const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.012, 0.012, l * 0.95, 5), peinture('#7a4b34', { metal: 0.5, rugosite: 0.6 }), 260), m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2); let k = 0; for (const b of [-0.35, 0, 0.35]) for (let i = 0; i < 86; i++) { m4.compose(new THREE.Vector3(0, 0.16 + (i % 6) * 0.03, b + (Math.floor(i / 6) - 7) * 0.018), q, new THREE.Vector3(1, 1, 1)); m.setMatrixAt(k++, m4); } m.castShadow = true; g.add(m); return g; });
ajouterFamille((e) => nom(e) === 'Treillis soudés', (e) => { const g = new THREE.Group(), { l, w } = dims(e); for (const x of [-l * 0.4, 0, l * 0.4]) boite(g, 0.1, 0.1, w, BOIS(), x, 0.05, 0, 0.005); const c = document.createElement('canvas'); c.width = c.height = 128; const x2 = c.getContext('2d'); x2.strokeStyle = '#7a503a'; x2.lineWidth = 3; for (let i = 0; i <= 128; i += 16) { x2.beginPath(); x2.moveTo(i, 0); x2.lineTo(i, 128); x2.stroke(); x2.beginPath(); x2.moveTo(0, i); x2.lineTo(128, i); x2.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(l * 1.25, w * 1.25); for (let i = 0; i < 14; i++) { const p = ajouter(g, new THREE.PlaneGeometry(l, w), new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, metalness: 0.5 }), 0, 0.12 + i * 0.025, 0); p.rotation.x = -Math.PI / 2; } return g; });
ajouterFamille((e) => nom(e) === 'Banche avec lest', (e) => { // banche métallique (peau acier + raidisseurs), étais tire-pousse, lest béton
  const g = new THREE.Group(), { l, w } = dims(e), PEAU = peinture('#8e969d', { metal: 0.8, rugosite: 0.35 }), RAID = peinture('#3f6fa8', { metal: 0.5, rugosite: 0.4 });
  const z0 = -w * 0.25, hb = 2.7, lb = l * 0.92;
  boite(g, lb, hb, 0.05, PEAU, 0, 0.3 + hb / 2, z0, 0.005);
  for (const y of [0.45, 1.2, 1.95, 2.7]) boite(g, lb, 0.1, 0.12, RAID, 0, 0.3 + y, z0 + 0.09, 0.005); // lisses
  for (let i = 0; i < 4; i++) boite(g, 0.1, hb, 0.14, RAID, -lb / 2 + 0.05 + i * (lb - 0.1) / 3, 0.3 + hb / 2, z0 + 0.1, 0.005); // montants
  boite(g, 0.08, 0.95, 1.0, RAID, lb / 2 - 0.1, 0.3 + hb + 0.45, z0 + 0.4, 0.005); // passerelle / garde-corps
  for (const sx of [-1, 1]) { barre(g, [sx * lb * 0.3, 2.4, z0 + 0.15], [sx * lb * 0.3, 0.32, w * 0.4], 0.06, peinture('#d8b02b', { metal: 0.4 }), true); barre(g, [sx * lb * 0.3, 1.2, z0 + 0.15], [sx * lb * 0.3, 0.32, w * 0.2], 0.05, peinture('#d8b02b', { metal: 0.4 }), true); }
  boite(g, l * 0.95, 0.3, w * 0.9, peinture('#9b9b96', { rugosite: 0.95 }), 0, 0.15, 0.05, 0.02);
  return g;
});

// ------------------------------------------------------------------ Sécurité et signalisation : panneaux debout (dessin 2D sur le panneau)
const PANNEAUX = /^Signal |^Panneau Travaux|^Panneau Chantier|^Casque|^Chaussures|^Interdiction de parquer|^Infir$|^TRI$|^Tri |^Flèche Double|^Balise|^Barrière suisse|^Feu de chantier/;
ajouterFamille((e) => PANNEAUX.test(nom(e)) || e.cle === 'dyn:deviation', (e) => {
  const prims = e.symbole?.primitives ?? [];
  const pano = panneauDepuis2D((ctx, k) => dessinerPrimitives(ctx, prims, k, k * 0.2, { ombre: false }), boiteDu(e));
  const g = new THREE.Group(); g.add(pano);
  const [x0, , x1] = boiteDu(e), l = x1 - x0;
  // pied lesté sous le panneau (les dessins des signaux montrent déjà le poteau)
  boite(g, Math.min(0.8, l), 0.12, 0.45, peinture('#3b3f44', { rugosite: 0.8 }), (x0 + x1) / 2, 0.06, -0.05, 0.03);
  return g;
});
ajouterFamille((e) => nom(e) === 'Cône', () => { const g = new THREE.Group(); boite(g, 0.45, 0.04, 0.45, M.noir, 0, 0.02, 0, 0.02); const c = ajouter(g, new THREE.ConeGeometry(0.17, 0.72, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#f05a1a', roughness: 0.4, side: THREE.DoubleSide }), 0, 0.4, 0); void c; for (const y of [0.32, 0.52]) ajouter(g, new THREE.CylinderGeometry(0.17 * (1 - (y - 0.04) / 0.72) + 0.005, 0.17 * (1 - (y - 0.12) / 0.72) + 0.005, 0.08, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#f4f4f0', roughness: 0.3, side: THREE.DoubleSide }), 0, y, 0); return g; });
ajouterFamille((e) => nom(e) === 'Extincteur', () => { const g = new THREE.Group(); boite(g, 0.5, 0.05, 0.5, M.noir, 0, 0.025, 0, 0.02); cylindre(g, 0.1, 0.6, peinture('#d41f26', { rugosite: 0.35, vernis: 0.6 }), 'y', 0, 0.35, 0, 18); cylindre(g, 0.03, 0.1, M.noir, 'y', 0, 0.7, 0, 8); barre(g, [0.03, 0.7, 0], [0.12, 0.45, 0.04], 0.02, M.noir, true); return g; });
ajouterFamille((e) => nom(e) === 'Portique', (e, { couleur }) => { const g = new THREE.Group(), { l } = dims(e), C = peinture(couleur || '#d63a3a'); for (const x of [-l / 2 + 0.2, l / 2 - 0.2]) { cylindre(g, 0.08, 4.8, peinture('#e8e8e8', { metal: 0.5 }), 'y', x, 2.4, 0, 12); boite(g, 0.6, 0.3, 0.6, peinture('#9b9b96'), x, 0.15, 0, 0.02); } boite(g, l - 0.3, 0.3, 0.12, C, 0, 4.5, 0, 0.02); for (let i = 0; i < 12; i++) boite(g, l / 14, 0.3, 0.13, peinture(i % 2 ? '#f4f4f0' : couleur || '#d63a3a'), -l / 2 + 0.3 + (i + 0.5) * ((l - 0.6) / 12), 4.5, 0, 0.005); for (let i = 0; i < 10; i++) barre(g, [-l / 2 + 0.8 + (i * (l - 1.6)) / 9, 4.35, 0], [-l / 2 + 0.8 + (i * (l - 1.6)) / 9, 3.9, 0], 0.02, M.noir, true); plaqueTexte(g, '4.00 m', 0.8, 0.3, 0, 4.9, 0.07, 0, { fond: '#ffffff', encre: '#111' }); return g; });
ajouterFamille((e) => nom(e) === 'Base Vie Rassemblement', (e) => { // point de rassemblement : marquage au sol + panneau
  const prims = e.symbole?.primitives ?? [], [x0, y0, x1, y1] = boiteDu(e), g = new THREE.Group();
  const pano = panneauDepuis2D((ctx, k) => dessinerPrimitives(ctx, prims, k, k * 0.2, { ombre: false }), [x0, y0, x1, y1], { epaisseur: 0 });
  pano.rotation.x = -Math.PI / 2; pano.position.set(0, 0.02, -(y0 + y1) / 2 - (y1 - y0) / 2); g.add(pano);
  cylindre(g, 0.04, 2.4, M.acier, 'y', 0, 1.2, 0, 10); plaqueTexte(g, 'POINT DE RASSEMBLEMENT', 1.1, 0.6, 0, 2.2, 0.05, 0, { fond: '#1f9d55', encre: '#ffffff', taille: 0.28 });
  return g;
});
// ouvriers : casque blanc, gilet orange (vus de dessus ou silhouettes : même modèle debout)
function ouvrier({ raquette = false, couleur = '#f26b0f' } = {}) {
  const g = new THREE.Group(), V = peinture(couleur, { rugosite: 0.6, emissif: '#3a1800' }), P = peinture('#2c3e5c', { rugosite: 0.8 });
  for (const sx of [-0.1, 0.1]) { cylindre(g, 0.075, 0.85, P, 'y', sx, 0.43, 0, 10); boite(g, 0.12, 0.08, 0.26, M.noir, sx, 0.04, 0.04, 0.02); }
  boite(g, 0.42, 0.62, 0.25, V, 0, 1.15, 0, 0.06); for (const y of [1.0, 1.25]) boite(g, 0.43, 0.04, 0.26, peinture('#e6e6e6', { emissif: '#555' }), 0, y, 0, 0.01);
  for (const sx of [-0.27, 0.27]) cylindre(g, 0.055, 0.6, V, 'y', sx, 1.12, 0, 10);
  ajouter(g, new THREE.SphereGeometry(0.11, 14, 10), peinture('#d9a582'), 0, 1.6, 0);
  ajouter(g, new THREE.SphereGeometry(0.135, 14, 8, 0, Math.PI * 2, 0, 1.6), peinture('#f5f5f2', { vernis: 0.6 }), 0, 1.64, 0);
  if (raquette) { barre(g, [0.3, 0.85, 0.05], [0.42, 1.5, 0.15], 0.03, M.noir, true); ajouter(g, new THREE.CylinderGeometry(0.2, 0.2, 0.02, 20), peinture('#c0262c'), 0.43, 1.62, 0.16).rotation.x = Math.PI / 2; plaqueTexte(g, 'STOP', 0.26, 0.1, 0.43, 1.62, 0.175, 0, { fond: '#c0262c', encre: '#fff' }); }
  return g;
}
ajouterFamille((e) => /^Ouvrier|^Signaleur/.test(nom(e)), (e, { couleur }) => ouvrier({ raquette: /raquette/.test(nom(e)), couleur: couleur || '#f26b0f' }));

// ------------------------------------------------------------------ Arbres réglables (feuillu, conifère, buisson ; clôture de protection)
const herasRond = (g, R, couleur, ep) => { const n = Math.max(6, Math.round((2 * Math.PI * R) / 3.5)); for (let i = 0; i < n; i++) { const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2, A = [Math.cos(a0) * R, Math.sin(a0) * R], B2 = [Math.cos(a1) * R, Math.sin(a1) * R]; const C2 = peinture(couleur, { metal: 0.4 }); for (const y of [0.15, 2.0]) barre(g, [A[0], y, -A[1]], [B2[0], y, -B2[1]], 0.05, C2, true); barre(g, [A[0], 0.15, -A[1]], [A[0], 2.0, -A[1]], 0.05, C2, true); barre(g, [A[0], 0.15, -A[1]], [B2[0], 2.0, -B2[1]], 0.02, C2, true); boite(g, 0.6, 0.14, Math.max(0.2, ep), peinture('#5a1a1a'), A[0], 0.07, -A[1], 0.02).rotation.y = -a0; } };
ajouterFamille((e) => e.cle?.startsWith('dyn:arbre'), (e, { couleur }) => {
  const r = reglagesArbre(e.pose ?? e), g = new THREE.Group(), [k1, k2] = TEINTES_ARBRE[r.genre].find(([c]) => c === r.teinte)[2], D = r.diametre;
  const V1 = peinture(couleur || k1, { rugosite: 0.95, vernis: 0 }), V2 = peinture(k2, { rugosite: 0.95, vernis: 0 });
  if (r.genre === 'conifere') { const H = r.hauteur ?? D * 2.2; cylindre(g, 0.15 + D * 0.02, H * 0.3, peinture('#4a3626'), 'y', 0, H * 0.15, 0, 8); for (let i = 0; i < 5; i++) ajouter(g, new THREE.ConeGeometry((D / 2) * (1 - i * 0.16), H * 0.32, 16), i % 2 ? V1 : V2, 0, H * (0.3 + i * 0.14), 0); }
  else if (r.genre === 'buisson') { const kh = (r.hauteur ?? D * 0.75) / (D * 0.75); for (let i = 0; i < 7; i++) { const s = ajouter(g, new THREE.IcosahedronGeometry(D * (0.25 + rnd() * 0.12), 1), i % 2 ? V1 : V2, (rnd() - 0.5) * D * 0.5, (D * 0.3 + rnd() * D * 0.15) * kh, (rnd() - 0.5) * D * 0.5); s.scale.y = 0.8 * kh; } }
  else { const H = r.hauteur ?? Math.max(3, D * 1.3); cylindre(g, 0.12 + D * 0.025, H * 0.5, peinture('#5a4330', { rugosite: 0.9 }), 'y', 0, H * 0.25, 0, 10); for (let i = 0; i < 14; i++) { const a = rnd() * 6.28, d = rnd() * D * 0.26; ajouter(g, new THREE.IcosahedronGeometry(D * (0.22 + rnd() * 0.12), 2), i % 3 ? V1 : V2, Math.cos(a) * d, H * 0.58 + rnd() * H * 0.3, Math.sin(a) * d); } }
  if (r.protege) herasRond(g, D / 2 + r.marge, r.couleurCloture, r.epaisseurCloture);
  return g;
});

// ------------------------------------------------------------------ Portail / portillon réglables
ajouterFamille((e) => e.cle === 'dyn:portail' || e.cle === 'dyn:portillon', (e, { couleur }) => {
  const r = reglagesPortail(e.pose ?? e), g = new THREE.Group(), GAL = peinture(couleur || '#b4b9be', { metal: 0.7, rugosite: 0.35 }), P = r.passage;
  for (const x of [-P / 2 - 0.08, P / 2 + 0.08]) { cylindre(g, 0.07, 2.3, GAL, 'y', x, 1.15, 0, 12); boite(g, 0.5, 0.2, 0.5, peinture('#9b9b96'), x, 0.1, 0, 0.02); }
  const c = document.createElement('canvas'); c.width = c.height = 64; const x2 = c.getContext('2d'); x2.strokeStyle = '#a0a6ac'; x2.lineWidth = 2; for (let i = 0; i <= 64; i += 8) { x2.beginPath(); x2.moveTo(i, 0); x2.lineTo(i, 64); x2.stroke(); x2.beginPath(); x2.moveTo(0, i); x2.lineTo(64, i); x2.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const vantail = (x0, l) => { for (const y of [0.15, 2.0]) barre(g, [x0, y, 0], [x0 + l, y, 0], 0.05, GAL, true); for (const x of [x0, x0 + l]) barre(g, [x, 0.15, 0], [x, 2.0, 0], 0.05, GAL, true); const tt = t.clone(); tt.repeat.set(l * 4, 7.4); tt.needsUpdate = true; ajouter(g, new THREE.PlaneGeometry(l, 1.85), new THREE.MeshStandardMaterial({ map: tt, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, metalness: 0.6 }), x0 + l / 2, 1.07, 0); };
  if (r.genre === 'portillon') vantail(-P / 2, P);
  else if (r.genre === 'coulissant') { vantail(-P / 2, P); for (const x of [-P / 2 + 0.3, P / 2 - 0.3]) cylindre(g, 0.08, 0.06, M.noir, 'z', x, 0.08, 0, 12); }
  else { vantail(-P / 2, P / 2 - 0.02); vantail(0.02, P / 2 - 0.02); }
  return g;
});
// ------------------------------------------------------------------ Mâts réglables (0.411.0, demande n° 60) : pylône, éclairage, CFF
// Repère : x = x du symbole, y = hauteur, z = −y du symbole. Proportions indicatives, À VALIDER.
ajouterFamille((e) => e.cle?.startsWith('dyn:mat'), (e) => {
  // Toujours en acier galvanisé (la couleur « principale » du 2D serait celle des isolateurs ou de la lampe).
  const couleur = null;
  const r = reglagesMat(e.pose ?? e), g = new THREE.Group(), H = r.hauteur;
  const GAL = peinture(couleur || '#9aa3ab', { metal: 0.75, rugosite: 0.35 }), BETON = peinture('#9b9b96');
  if (r.genre === 'pylone') {
    const b = basePylone(H) / 2, t = b * 0.22, ep = Math.max(0.06, b * 0.035);
    // Demi-largeur du fût à la hauteur y (rétrécit jusqu'à 80 % de la hauteur, puis droit).
    const w = (y) => (y < H * 0.8 ? b + (t - b) * (y / (H * 0.8)) : t);
    const coins = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const [sx, sz] of coins) { boite(g, b * 0.3, 0.4, b * 0.3, BETON, sx * b, 0.2, sz * b, 0.02); barre(g, [sx * b, 0.3, sz * b], [sx * t, H * 0.8, sz * t], ep, GAL); barre(g, [sx * t, H * 0.8, sz * t], [sx * t, H, sz * t], ep, GAL); }
    // Treillis : ceintures horizontales et croix sur chaque face.
    const n = Math.max(6, Math.round(H / 4));
    for (let i = 0; i < n; i++) {
      const y0 = 0.3 + ((H - 0.3) * i) / n, y1 = 0.3 + ((H - 0.3) * (i + 1)) / n, a = w(y0), c = w(y1);
      for (let k = 0; k < 4; k++) {
        const [sx0, sz0] = coins[k], [sx1, sz1] = coins[(k + 1) % 4];
        barre(g, [sx0 * c, y1, sz0 * c], [sx1 * c, y1, sz1 * c], ep * 0.6, GAL);
        barre(g, [sx0 * a, y0, sz0 * a], [sx1 * c, y1, sz1 * c], ep * 0.45, GAL);
        barre(g, [sx1 * a, y0, sz1 * a], [sx0 * c, y1, sz0 * c], ep * 0.45, GAL);
      }
    }
    // Traverses à 3 niveaux, isolateurs et câbles pendants.
    const T = traversePylone(H) / 2;
    [[0.68, 0.8], [0.8, 1], [0.92, 0.7]].forEach(([f, l]) => {
      const y = H * f, L = T * l;
      boite(g, 2 * L, Math.max(0.3, b * 0.12), Math.max(0.3, b * 0.12), GAL, 0, y, 0, 0.01);
      for (const sx of [-1, 1]) { cylindre(g, 0.09, 1.6, peinture('#6d4fb8', { vernis: 0.6 }), 'y', sx * (L - 0.3), y - 0.95, 0, 10); }
    });
    barre(g, [-t, H, 0], [t, H + 1, 0], ep, GAL); barre(g, [t, H, 0], [-t, H + 1, 0], ep, GAL);
  } else if (r.genre === 'eclairage') {
    const c = crosseEclairage(H);
    boite(g, 0.7, 0.4, 0.7, BETON, 0, 0.2, 0, 0.03);
    cylindre(g, 0.09, H, GAL, 'y', 0, 0.4 + H / 2, 0, 16, 0.06);
    for (const s of r.bras === 2 ? [-1, 1] : [1]) {
      barre(g, [0, H + 0.2, 0], [s * c, H + 0.45, 0], 0.07, GAL, true);
      boite(g, 0.6, 0.12, 0.28, peinture('#374151', { metal: 0.5 }), s * c, H + 0.4, 0, 0.03);
      boite(g, 0.44, 0.02, 0.16, peinture('#fde68a', { emissif: '#fde68a' }), s * c, H + 0.33, 0, 0);
    }
  } else {
    // Mât CFF : profil en H (deux ailes et l'âme), socle, console vers la voie (côté −y du symbole = +z), tirant, isolateurs.
    boite(g, 1, 0.5, 1, BETON, 0, 0.25, 0, 0.03);
    const ACIER = peinture(couleur || '#6b7280', { metal: 0.6, rugosite: 0.45 });
    for (const sx of [-1, 1]) boite(g, 0.3, H, 0.03, ACIER, 0, 0.5 + H / 2, sx * 0.14, 0);
    boite(g, 0.03, H, 0.28, ACIER, 0, 0.5 + H / 2, 0, 0);
    const yC = 0.5 + H * 0.82, L = CONSOLE_CFF;
    barre(g, [0, yC, 0.15], [0, yC, L], 0.05, GAL, true);
    barre(g, [0, yC + 1.1, 0.15], [0, yC + 0.05, L * 0.85], 0.03, GAL, true);
    cylindre(g, 0.07, 0.5, peinture('#b45309', { vernis: 0.6 }), 'z', 0, yC, 0.45, 10);
    cylindre(g, 0.07, 0.5, peinture('#b45309', { vernis: 0.6 }), 'z', 0, yC + 1.1, 0.4, 10);
    barre(g, [0, yC, L - 0.2], [0, yC - 1.2, L - 0.2], 0.015, M.acierSombre ?? GAL, true);
    barre(g, [-3, yC - 1.2, L - 0.2], [3, yC - 1.2, L - 0.2], 0.012, peinture('#b45309', { metal: 0.8 }), true); // fil de contact (bout)
  }
  return g;
});
void gyrophare;
// ------------------------------------------------------------------ Parking réservé : marquage au sol des places + panneau
ajouterFamille((e) => e.cle === 'dyn:parking', (e, { couleur }) => {
  const prims = e.symbole?.primitives ?? [], [x0, y0, x1, y1] = boiteDu(e), g = new THREE.Group();
  const sol = panneauDepuis2D((ctx, k) => dessinerPrimitives(ctx, prims, k, k * 0.2, { ombre: false }), [x0, y0, x1, y1], { epaisseur: 0 });
  sol.rotation.x = -Math.PI / 2; sol.position.set(0, 0.01, -(y0 + y1) / 2 - (y1 - y0) / 2); g.add(sol);
  cylindre(g, 0.03, 2.0, M.acier, 'y', x1, 1.0, -y1, 8); plaqueTexte(g, 'P', 0.45, 0.45, x1, 1.9, -y1 + 0.04, 0, { fond: couleur || '#1f5fae', encre: '#ffffff' });
  return g;
});
