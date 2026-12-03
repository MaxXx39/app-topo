// Base vie à étage (entrée « Base-vie à étage » de la bibliothèque : 2 conteneurs de 6,04 × 2,47 m l'un sur l'autre et un
// escalier extérieur avec palier, 8 poses). Modèle réaliste : les deux conteneurs sont ceux de base-vie-bureau.js, posés
// coin sur coin (comme en vrai : pas de décalage) ; l'escalier est un escalier de chantier en acier galvanisé : 2 limons,
// marches en caillebotis, palier sur poteaux contreventés, garde-corps (lisse, sous-lisse, plinthe), dalle au pied.
// La place de l'escalier vient du bloc 2D : pose 0 = volée le long du grand côté du bas (pied au milieu du conteneur, haut
// au coin gauche), palier le long du petit côté gauche ; les 7 autres poses par la même transformation que le 2D
// (transformeEscalier). La porte de l'étage est toujours sur le palier, celle du rez du côté sans escalier.
// Dimensions de l'escalier indicatives, À VALIDER (pente proche de 45°, comme le bloc 2D le dessine).
import * as THREE from 'three';
import { MAT, peinture, toleLarmee } from '../matieres.js';
import { groupe, boite, barre, patiner } from '../formes.js';
import { creerConteneur } from './base-vie-bureau.js';
import { transformeEscalier } from '../../../topo/symboles.js';

const L = 6.04, W = 2.47; // conteneur (m)
const SURELEVE = 0.14, H = 2.59; // plots de calage, hauteur d'un conteneur
const SEUIL = SURELEVE + H + 0.16; // seuil de la porte de l'étage
const HP = SEUIL - 0.02; // dessus du palier
// escalier dans la pose 0 (repère du bloc centré, x à droite, y vers le haut du plan)
const X_PIED = 0, X_HAUT = -L / 2, X_BORD = -3.8; // pied et haut de la volée, bord extérieur du palier
const Y_EXT = -2.02, Y_MUR = -W / 2, Y_BOUT = W / 2; // côté extérieur et côté mur de la volée, bout du palier
const MARCHES = 14; // hauteurs de marche (la dernière arrive sur le palier)

/**
 * Escalier et palier d'une pose (0 à 7), dans un groupe.
 */
function creerEscalier(pose) {
  const g = new THREE.Group(); g.userData.piece = 'escalier';
  const GAL = MAT.galva, CAIL = toleLarmee('#9aa1a7'), JAUNE = peinture('#f2c400', { rugosite: 0.5 });
  const f = transformeEscalier(pose, L, W);
  /** Point (x, y) de la pose 0 → point de la pose voulue (repère centré). */
  const P = (x, y) => { const [u, v] = f(x + L / 2, y + W / 2); return [u - L / 2, v - W / 2]; };
  /** Point 3D : (x, y) du plan de la pose 0 et hauteur h. */
  const V = (x, y, h) => { const [a, b] = P(x, y); return [a, h, -b]; };
  /** Boîte dont le plan est le rectangle (x0, y0)–(x1, y1) de la pose 0, de la hauteur yBas à yBas + h. */
  const dalle = (x0, y0, x1, y1, h, yBas, mat, rayon = 0.004) => {
    const [a0, b0] = P(x0, y0), [a1, b1] = P(x1, y1);
    return boite(g, Math.abs(a1 - a0), h, Math.abs(b1 - b0), mat, (a0 + a1) / 2, yBas + h / 2, -(b0 + b1) / 2, rayon);
  };
  const tubeRond = (a, b, d = 0.042) => barre(g, a, b, d, GAL, { rond: true, seg: 10 });
  const tubeCarre = (a, b, c = 0.08) => barre(g, a, b, c, GAL);

  // ---------------------------------------------------------------- volée : limons, marches, garde-corps des deux côtés
  const hVolee = (x) => HP * (x - X_PIED) / (X_HAUT - X_PIED); // hauteur de la ligne des nez de marche à l'abscisse x
  const yG = Y_EXT + 0.04, yD = Y_MUR - 0.06; // axes des deux limons
  for (const y of [yG, yD]) {
    barre(g, V(X_PIED - 0.3, y, hVolee(X_PIED - 0.3) - 0.1), V(X_HAUT, y, HP - 0.1), 0.2, GAL, { section: [0.05, 0.22] });
    barre(g, V(X_PIED - 0.2, y, 0.07), V(X_PIED - 0.2, y, 0.3), 0.06, GAL); // pied du limon
    dalle(X_PIED - 0.08, y - 0.07, X_PIED - 0.32, y + 0.07, 0.012, 0.06, MAT.acier); // platine du pied
  }
  dalle(X_PIED + 0.55, Y_EXT - 0.12, X_PIED - 0.35, Y_MUR + 0.0, 0.06, 0, MAT.beton, 0.01); // dalle du pied
  const pas = (X_HAUT - X_PIED) / MARCHES;
  for (let i = 1; i < MARCHES; i++) {
    const x = X_PIED + pas * i, h = HP * i / MARCHES;
    dalle(x + 0.02, yG + 0.03, x + pas - 0.03, yD - 0.03, 0.035, h - 0.035, CAIL); // marche (caillebotis)
    dalle(x + 0.02, yG + 0.03, x - 0.01, yD - 0.03, 0.05, h - 0.05, JAUNE); // nez de marche
  }
  for (const y of [yG, yD]) { // garde-corps : montants, lisse à 1,00 m, sous-lisse à 0,50 m
    const xs = [X_PIED - 0.2, X_PIED + pas * 5, X_PIED + pas * 9.5, X_HAUT + 0.06];
    for (const x of xs) tubeCarre(V(x, y, hVolee(x) - 0.05), V(x, y, hVolee(x) + 1.02), 0.045);
    const a = xs[0], b = xs[xs.length - 1];
    tubeRond(V(a, y, hVolee(a) + 1.02), V(b, y, hVolee(b) + 1.02));
    tubeRond(V(a, y, hVolee(a) + 0.52), V(b, y, hVolee(b) + 0.52), 0.034);
  }

  // ---------------------------------------------------------------- palier : cadre, platelage, poteaux, contreventement
  dalle(X_BORD, Y_EXT, X_HAUT, Y_BOUT, 0.035, HP - 0.035, CAIL);
  const hc = HP - 0.035 - 0.07; // axe du cadre (UPN de 140)
  for (const [a, b] of [[[X_BORD + 0.03, Y_EXT + 0.03], [X_BORD + 0.03, Y_BOUT - 0.03]], [[X_HAUT - 0.03, Y_EXT + 0.03], [X_HAUT - 0.03, Y_BOUT - 0.03]], [[X_BORD, Y_EXT + 0.03], [X_HAUT, Y_EXT + 0.03]], [[X_BORD, Y_BOUT - 0.03], [X_HAUT, Y_BOUT - 0.03]], [[X_BORD, -0.4], [X_HAUT, -0.4]], [[X_BORD, 0.42], [X_HAUT, 0.42]]]) {
    barre(g, V(...a, hc), V(...b, hc), 0.14, GAL, { section: [0.06, 0.14] });
  }
  const xp = X_BORD + 0.04, poteaux = [[xp, Y_EXT + 0.04], [xp, -0.4], [xp, Y_BOUT - 0.04], [X_HAUT - 0.04, Y_EXT + 0.04]];
  for (const [x, y] of poteaux) {
    tubeCarre(V(x, y, 0.02), V(x, y, hc + 0.07));
    dalle(x - 0.11, y - 0.11, x + 0.11, y + 0.11, 0.015, 0.005, MAT.acier);
  }
  // croix de contreventement sur le côté extérieur, bracons vers le conteneur
  barre(g, V(xp, Y_EXT + 0.04, 0.25), V(xp, -0.4, hc - 0.2), 0.035, GAL, { section: [0.05, 0.008] });
  barre(g, V(xp, -0.4, 0.25), V(xp, Y_EXT + 0.04, hc - 0.2), 0.035, GAL, { section: [0.05, 0.008] });
  barre(g, V(xp, -0.4, 0.25), V(xp, Y_BOUT - 0.04, hc - 0.2), 0.035, GAL, { section: [0.05, 0.008] });
  barre(g, V(xp, Y_BOUT - 0.04, 0.25), V(xp, -0.4, hc - 0.2), 0.035, GAL, { section: [0.05, 0.008] });
  barre(g, V(xp, Y_EXT + 0.04, 0.25), V(X_HAUT - 0.04, Y_EXT + 0.04, hc - 0.2), 0.035, GAL, { section: [0.05, 0.008] });
  // garde-corps du palier : côté extérieur et les deux bouts ; ouvert vers la volée et vers la porte
  const bord = 0.03;
  const cotes = [
    [[X_BORD + bord, Y_EXT + bord], [X_BORD + bord, Y_BOUT - bord], 4],
    [[X_BORD + bord, Y_BOUT - bord], [X_HAUT - bord, Y_BOUT - bord], 2],
    [[X_BORD + bord, Y_EXT + bord], [X_HAUT - 0.06, Y_EXT + bord], 2],
  ];
  for (const [a, b, n] of cotes) {
    for (let i = 0; i < n; i++) { const t = i / (n - 1), x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; tubeCarre(V(x, y, HP), V(x, y, HP + 1.05), 0.045); }
    tubeRond(V(...a, HP + 1.05), V(...b, HP + 1.05));
    tubeRond(V(...a, HP + 0.55), V(...b, HP + 0.55), 0.034);
    barre(g, V(...a, HP + 0.075), V(...b, HP + 0.075), 0.1, GAL, { section: [0.012, 0.15] }); // plinthe
  }
  return g;
}

/** Les deux conteneurs et l'escalier. pose : celle de la bibliothèque ({ etage: { pose: 0 à 7, textes: [haut, bas] } }). */
function creer({ couleur, pose } = {}) {
  const n = ((pose?.etage?.pose ?? 0) % 8 + 8) % 8, [tHaut, tBas] = pose?.etage?.textes ?? ['1er', 'Rez'];
  const coin = Math.floor(n / 2), courte = n % 2 === 1; // 0 bas gauche, 1 bas droit, 2 haut droit, 3 haut gauche
  const aDroite = coin === 1 || coin === 2, enHaut = coin === 2 || coin === 3;
  const racine = new THREE.Group();
  const c = couleur ? { couleur } : {};
  // rez : porte du côté opposé à l'escalier
  const rez = creerConteneur({ ...c, texte: String(tBas).toUpperCase() });
  if (!enHaut) rez.rotation.y = Math.PI;
  racine.add(rez);
  // étage : porte sur le palier (pignon si la volée longe le grand côté, façade près du coin sinon)
  const haut = courte
    ? creerConteneur({ ...c, texte: String(tHaut).toUpperCase(), sureleve: 0, pose: false, porteADroite: aDroite !== enHaut })
    : creerConteneur({ ...c, texte: String(tHaut).toUpperCase(), sureleve: 0, pose: false, portePignon: true });
  if (courte ? enHaut : aDroite) haut.rotation.y = Math.PI;
  haut.position.y = SURELEVE + H;
  racine.add(haut);
  racine.add(creerEscalier(n));
  groupe(racine, 0, 0, 0);
  return patiner(racine, { hauteur: 0.9, force: 0.35 });
}

export default {
  plan2D: 'nouveau+texte',
  cle: 'etage',
  emprise: false, // l'escalier dépasse du bloc de la bibliothèque (qui ne montre que le conteneur) : pas de contrôle d'emprise
  machine: '2 conteneurs de chantier 20 pieds superposés (type Containex / Condecta) et escalier extérieur galvanisé avec palier',
  creer,
};
