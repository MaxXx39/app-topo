// Grue à tour à flèche plate (bloc « Grue Liebherr 172 EC-B », clé grue:fiche:liebherr-172-ecb). Modèle réaliste construit
// avec les cotes de la fiche technique déjà dans l'appli (src/topo/grue-liebherr-172-donnees.js, lues par reglagesGrue) :
// flèche choisie (éléments ① à ⑨ bout à bout), début de flèche à 1,06 m de l'axe, largeur de flèche 1,20 m, mât de 1,68 m
// en éléments de 3,90 m, contre-flèche de 13,4 m sur 2,30 m, plate-forme 5,52 × 2,32 m, cabine 2,40 × 2,09 m, treuil,
// blocs de contrepoids A / B / E (3,15 / 2,00 / 0,675 m de haut, 1,18 m de long, 0,28 m d'épais) et hauteur sous crochet.
// Même place que le symbole 2D : axe de la tour à l'origine, flèche vers +x, cabine du côté −z (= +y du bloc).
// ESTIMÉ (pas dans la fiche, à valider) : les deux cotes verticales déjà marquées « estimées » dans grue-modele.js (flèche
// 2,9 m au-dessus du crochet, haut de la grue 2,5 m au-dessus de la flèche), le niveau de la plate-forme (1,0 m sous la
// flèche), la forme de la tête, les tirants de contre-flèche, les sections des profilés, le pas des treillis, le treuil.
import * as THREE from 'three';
import { COULEUR_PERRIN } from '../../../topo/couleur-perrin.js';
import { reglagesGrue, boutDeFleche, niveauxGrue, contrepoidsDe } from '../../../topo/grue-fiche.js';
import { MAT, peinture, nuancer, autocollant, bandesDanger, plaqueTexte, grilleFentes } from '../matieres.js';
import { groupe, boite, cylindre, sphere, barre, tube, face, plaque, copies, patiner } from '../formes.js';
import { cabine, phareTravail } from '../pieces.js';

/** Caillebotis galvanisé (passerelles, paliers) : mailles carrées sombres. */
function caillebotis() {
  return autocollant('caillebotis-grue', 128, 128, (g, l, h) => {
    g.fillStyle = '#a9afb4'; g.fillRect(0, 0, l, h);
    g.fillStyle = '#3d4246';
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) g.fillRect(x * 8 + 1.5, y * 8 + 1.5, 5.4, 5.4);
    g.strokeStyle = '#c9ced2'; g.lineWidth = 5; g.strokeRect(2.5, 2.5, l - 5, h - 5); // cadre du panneau
  }, { couleur2D: '#9aa1a8', rugosite: 0.5 });
}

/** Place d'une barre entre a et b pour copies() : forme d'1 m sur y ; l = largeur, e = épaisseur du côté de « ref » (le haut). */
function poseBarre(a, b, l, e = l, ref = null) {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length();
  d.normalize();
  const r = ref ? new THREE.Vector3(...ref) : Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const zA = r.addScaledVector(d, -r.dot(d)).normalize(), xA = new THREE.Vector3().crossVectors(d, zA);
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xA, d, zA));
  return { p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], q, e: [l, L, e] };
}

function creer({ couleur = COULEUR_PERRIN, pose = null } = {}) {
  const g = new THREE.Group();
  const R = reglagesGrue({ ...(pose ?? {}), modeleGrue: pose?.modeleGrue ?? 'liebherr-172-ecb' });
  const M = R.modele, D = M.dim, T = R.tour;
  const nv = niveauxGrue({ ...R, zPied: 0 }); // le modèle est posé au sol : y = 0 au pied
  const yFb = nv.flecheBas, yFh = nv.flecheHaut, yHaut = nv.haut; // dessous / dessus de la flèche, haut de la grue
  const bout = boutDeFleche(M, R.fleche), debut = D.flecheDebut ?? 1.06;
  const fl = D.flecheLargeur ?? 1.2, B = T.mat, el = T.element ?? 3.9;
  const yD = yFb - 1.0; // dessus de la plate-forme tournante et de la contre-flèche (estimé)
  const yMat = yD - 0.8; // dessus du mât (sous la couronne d'orientation)
  const arr = D.contreFlecheArriere ?? 13.4, arrTotal = Math.max(D.arriereTotal ?? arr + 1.1, arr + 0.6), lCf = D.contreFlecheLargeur ?? 2.3;
  const pf = D.plateforme ?? { l: 5.52, b: 2.32 }, cab = D.cabine ?? { l: 2.4, b: 2.09 }, tr = D.treuil ?? { x0: -11.9, x1: -8.2 };

  // ---- matières
  const J = peinture(couleur, { rugosite: 0.42, vernis: 0.35 });
  const JF = peinture(nuancer(couleur, 0.8), { rugosite: 0.5, vernis: 0.2 });
  const BL = peinture('#eef0f1', { rugosite: 0.35, vernis: 0.5, genre2D: 'blanc' });
  const GRIS = peinture('#d5d8da', { rugosite: 0.45, vernis: 0.3, genre2D: 'metal' });
  const CAIL = caillebotis(), G = MAT.galva, CABLE = MAT.acierSombre;
  const GEO_CARRE = new THREE.BoxGeometry(1, 1, 1), GEO_ROND = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);

  /** Lot de barres d'une même matière dans une pièce : dessinées d'un coup (copies) quand on appelle fin(). */
  const lot = (parent, mat) => {
    const carres = [], ronds = [];
    return {
      carre: (a, b, l, e = l, ref = null) => carres.push(poseBarre(a, b, l, e, ref)),
      rond: (a, b, d) => ronds.push(poseBarre(a, b, d)),
      bloc: (l, h, p, x, y, z) => carres.push({ p: [x, y, z], e: [l, h, p] }),
      fin({ plan = true } = {}) {
        for (const [geo, poses] of [[GEO_CARRE, carres], [GEO_ROND, ronds]]) {
          if (!poses.length) continue;
          const m = copies(parent, geo, mat, poses);
          if (!plan) m.userData.plan = false;
        }
      },
    };
  };
  /** Garde-corps de a à b (au même niveau) : poteaux, lisse, sous-lisse et plinthe. */
  const gardeCorps = (L, a, b, { h = 1.1, pas = 1.5 } = {}) => {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / pas));
    for (let i = 0; i <= n; i++) {
      const x = a[0] + ((b[0] - a[0]) * i) / n, z = a[2] + ((b[2] - a[2]) * i) / n;
      L.rond([x, a[1], z], [x, a[1] + h, z], 0.042);
    }
    L.rond([a[0], a[1] + h, a[2]], [b[0], a[1] + h, b[2]], 0.042);
    L.rond([a[0], a[1] + h * 0.52, a[2]], [b[0], a[1] + h * 0.52, b[2]], 0.032);
    L.carre([a[0], a[1] + 0.07, a[2]], [b[0], a[1] + 0.07, b[2]], 0.012, 0.13);
  };
  /** Platelage en caillebotis : panneaux d'environ 0,8 m entre x0 et x1, z0 et z1, dessus à y. sauf(x, z) : panneau laissé vide. */
  const platelage = (L, x0, x1, z0, z1, y, sauf = null) => {
    const nx = Math.max(1, Math.round((x1 - x0) / 0.8)), nz = Math.max(1, Math.round((z1 - z0) / 0.8)), dx = (x1 - x0) / nx, dz = (z1 - z0) / nz;
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
      const x = x0 + (i + 0.5) * dx, z = z0 + (k + 0.5) * dz;
      if (!sauf || !sauf(x, z)) L.bloc(dx - 0.01, 0.035, dz - 0.01, x, y - 0.0175, z);
    }
  };
  /** Poulie à gorge d'axe z (joues, moyeu). */
  const poulie = (parent, x, y, z, r, mat = JF) => {
    cylindre(parent, r - 0.012, 0.045, mat, 'z', x, y, z, { seg: 24 });
    for (const s of [-1, 1]) cylindre(parent, r + 0.012, 0.01, mat, 'z', x, y, z + s * 0.027, { seg: 24 });
    cylindre(parent, r * 0.3, 0.13, MAT.acier, 'z', x, y, z, { seg: 12 });
  };

  // ================================================================== PIED (ne tourne pas)
  const pied = groupe(g, 0, 0, 0, 'pied');
  const type = T.pied?.type ?? 'FA', c = T.pied?.c ?? B;
  const da = type === 'FA' ? B / 2 : c / 2; // demi-écart des appuis (comme appuisDuPied)
  const COINS = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  if (R.radier) boite(pied, R.radierL, 0.5, R.radierB, MAT.beton, 0, -0.19, 0, 0.02);
  else if (R.massifs) for (const [sx, sz] of COINS) boite(pied, R.massifL, 0.5, R.massifB, MAT.beton, sx * da, -0.19, sz * da, 0.02);
  const yS = R.radier || R.massifs ? 0.06 : 0; // dessus du béton
  const d = B / 2 - 0.08; // axe des membrures du mât
  let y0; // bas du treillis du mât
  {
    const lp = lot(pied, J), la = lot(pied, MAT.acier);
    if (type === 'FA') {
      // pieds de scellement : platine d'ancrage (0,44 m, comme le symbole), 4 tiges avec écrous, fût et goussets
      for (const [sx, sz] of COINS) {
        const x = sx * d, z = sz * d;
        boite(pied, 0.44, 0.035, 0.44, MAT.acierSombre, x, yS + 0.018, z, 0.004);
        for (const [ax, az] of COINS) {
          la.rond([x + ax * 0.16, yS + 0.03, z + az * 0.16], [x + ax * 0.16, yS + 0.13, z + az * 0.16], 0.03);
          la.bloc(0.06, 0.03, 0.06, x + ax * 0.16, yS + 0.06, z + az * 0.16);
        }
        lp.carre([x, yS + 0.035, z], [x, yS + 0.56, z], 0.2);
        for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) lp.carre([x + ax * 0.2, yS + 0.04, z + az * 0.2], [x + ax * 0.1, yS + 0.36, z + az * 0.1], 0.02, 0.09, [ax, 0.4, az]);
        lp.bloc(0.3, 0.04, 0.3, x, yS + 0.56, z);
      }
      y0 = yS + 0.58;
    } else {
      // châssis en croix (CB / UC) : 2 poutres en diagonale sur 4 appuis, nœud central, dalles de lest sur les bras
      const yb = yS + 0.3;
      for (const [sx, sz] of COINS) {
        boite(pied, 0.55, 0.06, 0.55, MAT.acierSombre, sx * da, yS + 0.03, sz * da, 0.006);
        la.rond([sx * da, yS + 0.06, sz * da], [sx * da, yb, sz * da], 0.14);
      }
      const k = da + 0.22;
      lp.carre([-k, yb + 0.28, -k], [k, yb + 0.28, k], 0.5, 0.56);
      lp.carre([-k, yb + 0.28, k], [k, yb + 0.28, -k], 0.5, 0.56);
      lp.bloc(B + 0.3, 0.62, B + 0.3, 0, yb + 0.31, 0);
      const zl = B / 2 + 0.72;
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) boite(pied, 2 * zl + 1.2, 0.38, 0.85, MAT.beton, 0, yb + 0.56 + 0.2 + i * 0.4, s * zl, 0.03);
      y0 = yb + 0.62;
    }
    lp.fin(); la.fin();
  }

  // ================================================================== MÂT
  const mat = groupe(g, 0, 0, 0, 'mât');
  const yT = yMat - 0.35; // haut du treillis (au-dessus : pièce d'appui de la couronne)
  {
    const lm = lot(mat, J), la = lot(mat, MAT.acier);
    const pas = el / 3;
    const ys = [yT];
    while (ys[ys.length - 1] - pas > y0 + 0.5 * pas) ys.push(ys[ys.length - 1] - pas);
    ys.push(y0); ys.reverse();
    const n = ys.length - 1;
    for (const [sx, sz] of COINS) lm.carre([sx * d, y0, sz * d], [sx * d, yT, sz * d], 0.16);
    const P = (i, y) => [COINS[i % 4][0] * d, y, COINS[i % 4][1] * d];
    for (let i = 0; i < n; i++) {
      for (let f = 0; f < 4; f++) {
        lm.carre(P(f, ys[i]), P(f + 1, ys[i]), 0.07, 0.09);
        const sens = (n - i + f) % 2;
        lm.carre(P(f + sens, ys[i]), P(f + 1 - sens, ys[i + 1]), 0.075, 0.075);
      }
    }
    for (let f = 0; f < 4; f++) lm.carre(P(f, yT), P(f + 1, yT), 0.09, 0.12);
    // joints des éléments de mât (tous les 3 panneaux depuis le haut) : manchons et axes
    const joints = [];
    for (let k = n - 3; k >= 1; k -= 3) joints.unshift(ys[k]);
    for (const yj of joints) for (const [sx, sz] of COINS) {
      lm.bloc(0.21, 0.34, 0.21, sx * d, yj, sz * d);
      for (const dy of [-0.09, 0.09]) la.rond([sx * d - 0.13, yj + dy, sz * d], [sx * d + 0.13, yj + dy, sz * d], 0.045);
    }
    lm.bloc(B + 0.06, 0.35, B + 0.06, 0, yT + 0.175, 0); // pièce d'appui de la couronne
    lm.fin(); la.fin();
    // échelles intérieures (une par élément, alternées) et paliers de repos en caillebotis
    const ech = groupe(g, 0, 0, 0, 'échelle');
    const le = lot(ech, G), lc = lot(ech, CAIL);
    const etages = [y0, ...joints, yT];
    for (let k = 0; k + 1 < etages.length; k++) {
      const s = k % 2 ? 1 : -1, ya = etages[k] + 0.02, yb = Math.min(etages[k + 1] + 1.1, yT + 0.3), x = -d + 0.3, z = s * 0.42;
      for (const m of [-1, 1]) le.carre([x, ya, z + m * 0.21], [x, yb, z + m * 0.21], 0.025, 0.05);
      for (let y = ya + 0.25; y < yb - 0.05; y += 0.28) le.rond([x, y, z - 0.21], [x, y, z + 0.21], 0.026);
      if (k + 2 < etages.length) { // palier en haut de l'élément, du côté de l'échelle suivante
        lc.bloc(2 * d - 0.2, 0.035, d - 0.14, 0, etages[k + 1], -s * (d - 0.06) / 2 - s * 0.03);
        le.rond([-d + 0.1, etages[k + 1] + 1.0, -s * 0.05], [d - 0.1, etages[k + 1] + 1.0, -s * 0.05], 0.035);
      }
    }
    le.fin(); lc.fin();
  }

  // ================================================================== COURONNE D'ORIENTATION
  const cour = groupe(g, 0, 0, 0, 'couronne');
  const rC = B * 0.62;
  cylindre(cour, rC, 0.13, MAT.grisEngin, 'y', 0, yMat + 0.065, 0, { seg: 48 });
  cylindre(cour, rC - 0.05, 0.12, MAT.acier, 'y', 0, yMat + 0.19, 0, { seg: 48 });
  {
    const ld = lot(cour, MAT.acierSombre), lb = lot(cour, MAT.acier);
    for (let i = 0; i < 80; i++) { // denture extérieure
      const a = (i / 80) * Math.PI * 2;
      ld.carre([Math.cos(a) * (rC - 0.01), yMat + 0.01, Math.sin(a) * (rC - 0.01)], [Math.cos(a) * (rC - 0.01), yMat + 0.12, Math.sin(a) * (rC - 0.01)], 0.045, 0.06, [Math.cos(a), 0, Math.sin(a)]);
    }
    for (let i = 0; i < 36; i++) { const a = ((i + 0.5) / 36) * Math.PI * 2; lb.rond([Math.cos(a) * (rC - 0.13), yMat + 0.25, Math.sin(a) * (rC - 0.13)], [Math.cos(a) * (rC - 0.13), yMat + 0.285, Math.sin(a) * (rC - 0.13)], 0.045); }
    ld.fin({ plan: false }); lb.fin({ plan: false });
  }

  // ================================================================== PARTIE TOURNANTE
  const haut = groupe(g, 0, 0, 0);
  haut.rotation.y = (R.rotationFleche * Math.PI) / 180;
  const xPf0 = -2.9, xPf1 = xPf0 + pf.l, zPf = pf.b / 2, zCf = lCf / 2; // plate-forme (même place que le symbole)
  const zc = fl / 2 - 0.06; // axe des membrures basses de la flèche
  const xT0 = -0.75, xT1 = debut - 0.08; // montants arrière / avant de la tête
  const yApex = yFh + 0.6, xApex = -0.3;

  // ---- plate-forme tournante
  const plat = groupe(haut, 0, 0, 0, 'plate-forme');
  const garde = groupe(haut, 0, 0, 0, 'garde-corps');
  const lg = lot(garde, G);
  {
    const lp = lot(plat, J), lc = lot(plat, CAIL);
    cylindre(plat, rC - 0.02, 0.3, J, 'y', 0, yMat + 0.4, 0, { seg: 40 }); // virole au-dessus de la couronne
    for (const s of [-1, 1]) {
      lp.carre([xPf0, yD - 0.19, s * 0.62], [xPf1, yD - 0.19, s * 0.62], 0.24, 0.3);
      lp.carre([xPf0, yD - 0.15, s * (zPf - 0.05)], [xPf1, yD - 0.15, s * (zPf - 0.05)], 0.1, 0.22);
    }
    for (let x = xPf0 + 0.06; x <= xPf1; x += (pf.l - 0.12) / 5) lp.carre([x, yD - 0.14, -zPf + 0.05], [x, yD - 0.14, zPf - 0.05], 0.1, 0.2);
    // platelage, avec le trou d'homme au milieu (sortie de l'échelle du mât)
    platelage(lc, xPf0, xPf1, -zPf, zPf, yD, (x, z) => Math.abs(x + 0.35) < 0.45 && Math.abs(z) < 0.4);
    // consoles sous la cabine et palier d'accès derrière la cabine
    const zCab0 = -0.86, zCab1 = -0.86 - cab.b;
    for (const x of [0.75, 0.5 + cab.l - 0.45]) lp.carre([x, yD - 0.24, -0.6], [x, yD - 0.24, zCab1 + 0.1], 0.12, 0.2);
    for (const x of [-0.75, 0.42]) lp.carre([x, yD - 0.14, -zPf], [x, yD - 0.14, zCab1 + 0.35], 0.08, 0.16);
    platelage(lc, -0.8, 0.47, zCab1 + 0.35, -zPf, yD);
    lp.fin(); lc.fin();
    // mécanismes d'orientation : 2 moteurs debout avec réducteur et frein
    for (const x of [-1.45, 1.55]) {
      const mo = groupe(plat, x, yD, 0.82);
      boite(mo, 0.36, 0.2, 0.36, MAT.grisEngin, 0, 0.1, 0, 0.03);
      cylindre(mo, 0.15, 0.42, MAT.grisEngin, 'y', 0, 0.41, 0, { seg: 20 });
      for (let i = 0; i < 6; i++) cylindre(mo, 0.158, 0.012, MAT.chassis, 'y', 0, 0.26 + i * 0.06, 0, { seg: 20 });
      cylindre(mo, 0.13, 0.12, MAT.chassis, 'y', 0, 0.68, 0, { seg: 20 });
      boite(mo, 0.12, 0.1, 0.1, MAT.plastiqueGris, 0.17, 0.5, 0, 0.015);
    }
    // garde-corps de la plate-forme et du palier de la cabine
    gardeCorps(lg, [xPf1, yD, zPf], [xPf1, yD, 0.78]);
    gardeCorps(lg, [-0.8, yD, zCab1 + 0.35], [0.4, yD, zCab1 + 0.35]);
    gardeCorps(lg, [-0.8, yD, zCab1 + 0.35], [-0.8, yD, -zPf]);
  }

  // ---- tête compacte (porte la flèche, la poulie du câble de levage et les tirants de la contre-flèche)
  const tete = groupe(haut, 0, 0, 0, 'tête');
  {
    const lt = lot(tete, J);
    for (const s of [-1, 1]) {
      const z = s * zc;
      lt.carre([xT0, yD, z], [xT0, yFh, z], 0.16);
      lt.carre([xT1, yD, z], [xT1, yFh, z], 0.16);
      lt.carre([xT0, yFh - 0.07, z], [xT1, yFh - 0.07, z], 0.14);
      lt.carre([xT0, yFb + 0.06, z], [xT1, yFb + 0.06, z], 0.12);
      lt.carre([xT0, yD + 0.05, z], [xT1, yFb, z], 0.09);
      lt.carre([xT1, yFb + 0.1, z], [xT0, yFh - 0.12, z], 0.09);
      lt.carre([xT0, yFh, z], [xApex, yApex, s * 0.3], 0.1); // chevalet
      lt.carre([xT1, yFh, z], [xApex, yApex, s * 0.3], 0.09);
      // tirant de la contre-flèche, avec ses chapes
      lt.rond([xApex, yApex, s * 0.3], [-arr + 1.25, yD + 0.22, s * (zCf - 0.13)], 0.06);
      lt.bloc(0.24, 0.16, 0.05, -arr + 1.25, yD + 0.12, s * (zCf - 0.13));
    }
    for (const [x, y, e] of [[xT0, yFh - 0.07, 0.14], [xT1, yFh - 0.07, 0.16], [xT0, yFb + 0.06, 0.1], [xT1, yFb + 0.06, 0.12], [xT0, yD + 0.06, 0.12], [xT1, yD + 0.06, 0.12]]) lt.carre([x, y, -zc], [x, y, zc], e);
    lt.carre([xApex, yApex, -0.36], [xApex, yApex, 0.36], 0.12);
    lt.carre([xT0, yFh - 0.07, -zc], [xT1, yFh - 0.07, zc], 0.07); // contreventement du dessus
    lt.fin();
    // poulie de renvoi du câble de levage, entre deux flasques
    const xp = -0.5, yp = yD + 1.6;
    poulie(tete, xp, yp, 0, 0.22);
    for (const s of [-1, 1]) boite(tete, 0.12, 0.5, 0.02, J, xp, yp + 0.1, s * 0.09, 0.004);
    barre(tete, [xp, yp + 0.3, -zc], [xp, yp + 0.3, zc], 0.1, J);
    // mât de balisage : feu rouge, anémomètre, paratonnerre (le haut de la grue = cote « haut » de niveauxGrue)
    const som = groupe(haut, xApex, 0, 0, 'balisage');
    cylindre(som, 0.03, yHaut - yApex - 0.2, G, 'y', 0, (yApex + yHaut - 0.2) / 2, 0, { seg: 10 });
    cylindre(som, 0.012, 0.2, MAT.acier, 'y', 0, yHaut - 0.1, 0, { seg: 8 });
    cylindre(som, 0.07, 0.03, MAT.plastique, 'y', 0.16, yHaut - 0.52, 0, { seg: 14 });
    cylindre(som, 0.06, 0.13, MAT.feuRouge, 'y', 0.16, yHaut - 0.44, 0, { seg: 14 });
    barre(som, [0, yHaut - 0.55, 0], [0.22, yHaut - 0.55, 0], 0.025, G);
    barre(som, [0, yHaut - 0.85, 0], [-0.3, yHaut - 0.85, 0], 0.022, G);
    cylindre(som, 0.025, 0.1, MAT.plastique, 'y', -0.3, yHaut - 0.8, 0, { seg: 10 });
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4;
      barre(som, [-0.3, yHaut - 0.74, 0], [-0.3 + Math.cos(a) * 0.11, yHaut - 0.74, Math.sin(a) * 0.11], 0.008, MAT.plastique, { rond: true });
      sphere(som, 0.032, MAT.plastique, -0.3 + Math.cos(a) * 0.11, yHaut - 0.74, Math.sin(a) * 0.11, { seg: 8 });
    }
    // projecteurs de chantier sous la tête
    for (const s of [-1, 1]) phareTravail(tete, xT1 + 0.12, yFh - 0.3, s * (zc + 0.16), [0.5, -1, s * 0.25], 0.26);
  }

  // ---- contre-flèche : 2 longerons, traverses, contreventement, passerelle, garde-corps, cadre des lests
  const cf = groupe(haut, 0, 0, 0, 'contre-flèche');
  const xL = -(arr + arrTotal) / 2; // milieu des lests
  {
    const lcf = lot(cf, J), lc = lot(cf, CAIL);
    const zl = zCf - 0.13;
    for (const s of [-1, 1]) lcf.carre([-arrTotal, yD - 0.27, s * zl], [xT0, yD - 0.27, s * zl], 0.22, 0.5);
    const nT = Math.round((arr - 3) / 1.45), pT = (arr - 3) / nT;
    for (let i = 0; i <= nT; i++) {
      const x = -3 - i * pT;
      lcf.carre([x, yD - 0.13, -zl], [x, yD - 0.13, zl], 0.1, 0.18);
      if (i < nT) lcf.rond([x, yD - 0.4, (i % 2 ? 1 : -1) * zl], [x - pT, yD - 0.4, (i % 2 ? -1 : 1) * zl], 0.055);
    }
    for (const x of [-arr + 0.02, -arrTotal + 0.06]) lcf.carre([x, yD - 0.1, -zl], [x, yD - 0.1, zl], 0.12, 0.24); // cadre des lests
    lcf.carre([-arrTotal + 0.03, yD - 0.4, -zl], [-arrTotal + 0.03, yD - 0.4, zl], 0.08, 0.14);
    platelage(lc, -arr + 0.08, xPf0, -zCf + 0.02, zCf - 0.02, yD);
    lcf.fin(); lc.fin();
    // garde-corps : côté +z jusqu'au bout de la plate-forme, côté −z jusqu'au palier de la cabine, et à l'arrière
    gardeCorps(lg, [-arrTotal, yD, zCf - 0.03], [xPf1, yD, zPf - 0.03], { pas: 1.45 });
    gardeCorps(lg, [-arrTotal, yD, -zCf + 0.03], [-0.8, yD, -zPf + 0.03], { pas: 1.45 });
    gardeCorps(lg, [-arrTotal, yD, -zCf + 0.03], [-arrTotal, yD, zCf - 0.03], { pas: 1.1 });
    sphere(cf, 0.07, MAT.feuRouge, -arrTotal, yD + 1.22, zCf - 0.03, { seg: 12 }); // feu de balisage arrière
    cylindre(cf, 0.05, 0.05, MAT.plastique, 'y', -arrTotal, yD + 1.14, zCf - 0.03, { seg: 12 });
  }

  // ---- blocs de contrepoids (fiche : A, B, E), pendus côte à côte au bout de la contre-flèche
  const lests = groupe(haut, 0, 0, 0, 'lests');
  {
    const cp = contrepoidsDe(R.fleche, R.hauteur);
    const noms = cp?.blocs ?? (cp?.t ? Array.from({ length: Math.max(1, Math.round(cp.t / 2.5)) }, () => 'A') : ['A', 'A', 'A', 'A']);
    const defaut = { t: 2.5, haut: 3.15, long: 1.18, ep: 0.28 };
    const blocs = noms.map((nom) => ({ nom, ...(M.blocs?.[nom] ?? defaut) })).sort((a, b) => b.haut - a.haut);
    const pasZ = Math.min(0.3, (lCf - 0.3) / blocs.length);
    const la = lot(lests, MAT.acier);
    blocs.forEach((b, i) => {
      const rang = i === 0 ? 0 : (i % 2 ? -1 : 1) * Math.ceil(i / 2); // les plus hauts au milieu
      const z = (rang + (blocs.length % 2 ? 0 : 0.5)) * pasZ, ep = Math.min(b.ep, pasZ - 0.015), yh = yD + 0.36;
      // tête du bloc (posée sur le cadre) puis corps un peu moins long ; petit bloc : tête seule
      boite(lests, b.long, Math.min(0.32, b.haut), ep, MAT.beton, xL, yh - Math.min(0.32, b.haut) / 2, z, 0.012);
      if (b.haut > 0.34) boite(lests, b.long - 0.3, b.haut - 0.3, ep, MAT.beton, xL, yh - 0.3 - (b.haut - 0.3) / 2, z, 0.012);
      for (const s of [-1, 1]) { // anneaux de levage
        la.rond([xL + s * 0.3, yh, z], [xL + s * 0.3, yh + 0.09, z], 0.022);
        la.rond([xL + s * 0.2, yh, z], [xL + s * 0.2, yh + 0.09, z], 0.022);
        la.rond([xL + s * 0.19, yh + 0.09, z], [xL + s * 0.31, yh + 0.09, z], 0.022);
      }
      const txt = `${String(b.t).replace('.', ',')} t`;
      plaque(lests, Math.min(0.24, ep - 0.03), 0.09, plaqueTexte(txt, { fond: 'transparent', encre: '#2a2d30', l: 256, h: 96, taille: 0.8 }), xL - (b.haut > 0.34 ? b.long / 2 - 0.15 : b.long / 2) - 0.004, yh - Math.min(b.haut, 0.9) + 0.25, z, -Math.PI / 2);
    });
    la.fin({ plan: false });
  }

  // ---- treuil de levage sur la contre-flèche : tambour, paliers, réducteur, moteur, frein, armoire du variateur
  const treuil = groupe(haut, 0, 0, 0, 'treuil');
  const xTb = tr.x0 + 1.55, yTb = yD + 0.78, rTb = 0.4;
  {
    boite(treuil, tr.x1 - tr.x0, 0.14, 1.8, MAT.chassis, (tr.x0 + tr.x1) / 2, yD + 0.07, 0, 0.02);
    cylindre(treuil, rTb, 0.92, CABLE, 'z', xTb, yTb, 0, { seg: 32 });
    for (let i = 0; i < 14; i++) cylindre(treuil, rTb + 0.008, 0.03, MAT.acier, 'z', xTb, yTb, -0.42 + i * 0.0646, { seg: 32 }).userData.plan = false; // spires du câble
    for (const s of [-1, 1]) {
      cylindre(treuil, rTb + 0.17, 0.04, JF, 'z', xTb, yTb, s * 0.48, { seg: 32 });
      face(treuil, [[xTb - 0.42, yD + 0.14], [xTb + 0.42, yD + 0.14], [xTb + 0.16, yTb + 0.14], [xTb - 0.16, yTb + 0.14]], 0.08, MAT.grisEngin, { z: s * 0.58 });
      cylindre(treuil, 0.13, 0.12, MAT.acier, 'z', xTb, yTb, s * 0.6, { seg: 16 });
    }
    boite(treuil, 0.7, 0.62, 0.3, MAT.grisEngin, xTb + 0.1, yTb - 0.05, 0.78, 0.04); // réducteur
    const xm = xTb + 0.95;
    cylindre(treuil, 0.2, 0.72, MAT.grisEngin, 'x', xm, yTb - 0.12, 0.72, { seg: 24 }); // moteur
    for (let i = 0; i < 9; i++) cylindre(treuil, 0.212, 0.018, MAT.chassis, 'x', xm - 0.28 + i * 0.07, yTb - 0.12, 0.72, { seg: 24 }).userData.plan = false;
    cylindre(treuil, 0.17, 0.2, MAT.chassis, 'x', xm + 0.46, yTb - 0.12, 0.72, { seg: 24 }); // frein et ventilateur
    boite(treuil, 0.2, 0.16, 0.18, MAT.plastiqueGris, xm, yTb + 0.14, 0.72, 0.02); // boîte à bornes
    boite(treuil, 0.6, 0.5, 0.26, MAT.grisEngin, xm + 0.1, yD + 0.3, 0.72, 0.03); // berceau du moteur
    // armoire du variateur et résistances de freinage
    const xa = tr.x1 - 0.62;
    boite(treuil, 1.0, 1.3, 0.62, GRIS, xa, yD + 0.14 + 0.65, -0.5, 0.02);
    boite(treuil, 1.06, 0.04, 0.68, GRIS, xa, yD + 1.46, -0.5, 0.01);
    for (const s of [-1, 1]) { boite(treuil, 0.47, 1.18, 0.02, GRIS, xa + s * 0.245, yD + 0.79, -0.19, 0.008); boite(treuil, 0.03, 0.12, 0.03, MAT.plastique, xa + s * 0.05, yD + 0.85, -0.17, 0.008); }
    plaque(treuil, 0.3, 0.3, grilleFentes('#d5d8da', 8), xa - 0.245, yD + 0.4, -0.178);
    boite(treuil, 0.8, 0.5, 0.7, MAT.galva, tr.x0 + 0.5, yD + 0.14 + 0.25, -0.45, 0.02);
    plaque(treuil, 0.6, 0.36, grilleFentes('#b4babf', 9), tr.x0 + 0.5, yD + 0.39, -0.098);
    plaque(treuil, 0.6, 0.36, grilleFentes('#b4babf', 9), tr.x0 + 0.5, yD + 0.39, -0.802, Math.PI);
  }

  // ---- armoire électrique sur la plate-forme (côté opposé à la cabine)
  const arm = groupe(haut, 0, 0, 0, 'armoire');
  {
    const x0 = xPf0 + 0.12, L = 1.86, zc2 = 0.83, yb = yD + 0.12, H = 1.8;
    for (const x of [x0 + 0.1, x0 + L - 0.1]) boite(arm, 0.08, 0.12, 0.5, MAT.chassis, x, yD + 0.06, zc2, 0.01);
    boite(arm, L, H, 0.56, GRIS, x0 + L / 2, yb + H / 2, zc2, 0.02);
    boite(arm, L + 0.08, 0.04, 0.66, GRIS, x0 + L / 2, yb + H + 0.02, zc2 - 0.02, 0.012); // casquette
    for (let i = 0; i < 3; i++) {
      const x = x0 + (i + 0.5) * (L / 3);
      boite(arm, L / 3 - 0.03, H - 0.1, 0.02, GRIS, x, yb + H / 2, zc2 - 0.285, 0.01); // portes côté passage
      boite(arm, 0.03, 0.13, 0.03, MAT.plastique, x + L / 6 - 0.07, yb + H / 2, zc2 - 0.305, 0.008);
    }
    plaque(arm, 0.16, 0.14, autocollant('danger-elec', 96, 84, (c2, l, h) => {
      c2.fillStyle = '#f4c20d'; c2.beginPath(); c2.moveTo(l / 2, 4); c2.lineTo(l - 4, h - 4); c2.lineTo(4, h - 4); c2.closePath(); c2.fill();
      c2.strokeStyle = '#15171a'; c2.lineWidth = 6; c2.stroke();
      c2.fillStyle = '#15171a'; c2.beginPath(); c2.moveTo(l * 0.54, h * 0.3); c2.lineTo(l * 0.42, h * 0.58); c2.lineTo(l * 0.5, h * 0.58); c2.lineTo(l * 0.44, h * 0.84); c2.lineTo(l * 0.6, h * 0.5); c2.lineTo(l * 0.52, h * 0.5); c2.closePath(); c2.fill();
    }, { couleur2D: '#f4c20d', transparent: true }), x0 + L / 2, yb + H * 0.72, zc2 - 0.297, Math.PI);
  }

  // ---- cabine du grutier (vitrage vers le bout de la flèche), sur le côté de la flèche
  {
    const yC = yD - 0.12, hC = 2.2;
    const cg = groupe(haut, 0.5, yC, -0.86 - cab.b / 2);
    cg.rotation.y = Math.PI / 2; // l'avant de la cabine (z du profil) regarde vers +x
    const cb = cabine(cg, {
      cote: [[0, 0], [0, hC - 0.08], [cab.l - 0.42, hC], [cab.l, 1.12], [cab.l - 0.38, 0]],
      largeur: cab.b, faces: ['tole', 'toit', 'verre', 'verre', 'tole'], allege: 0.82, mat: BL, montant: 0.07, siegeZ: cab.l * 0.42,
    });
    // porte arrière vitrée (vers le palier), poignée, climatisation, antenne, essuie-glace, projecteur
    boite(cb, 0.78, 1.86, 0.02, BL, 0.3, 0.98, -0.012, 0.01);
    boite(cb, 0.56, 0.72, 0.012, MAT.verre, 0.3, 1.42, -0.024, 0.004).castShadow = false;
    boite(cb, 0.03, 0.13, 0.03, MAT.plastique, 0.6, 1.0, -0.035, 0.008);
    boite(cb, 0.8, 0.2, 0.62, GRIS, -0.2, hC + 0.07, 0.8, 0.03);
    plaque(cb, 0.5, 0.12, grilleFentes('#d5d8da', 5), -0.2, hC + 0.07, 1.112);
    cylindre(cb, 0.006, 0.5, MAT.chassis, 'y', 0.7, hC + 0.22, 0.4, { seg: 6 });
    barre(cb, [0.05, hC - 0.08, cab.l - 0.4], [0.3, 1.25, cab.l - 0.02], 0.02, MAT.plastique);
    phareTravail(cb, -0.6, 0.02, cab.l - 0.5, [0, -1, 0.5], 0.2);
    boite(cb, cab.b + 0.1, 0.03, 0.32, BL, 0, hC - 0.01, cab.l - 0.3, 0.01); // casquette pare-soleil
  }

  // ================================================================== FLÈCHE
  const fleche = groupe(haut, 0, 0, 0, 'flèche');
  {
    const lf = lot(fleche, J), la = lot(fleche, MAT.acier), lc = lot(fleche, CAIL);
    const sections = R.fleche.sections && M.elements ? R.fleche.sections.map((i) => ({ n: i, l: M.elements[i].nom })) : [{ n: 1, l: bout - debut - 1.4 }, { n: 9, l: 1.4 }];
    let xa = debut;
    sections.forEach((sec, k) => {
      const t = sections.length > 1 ? k / (sections.length - 1) : 0;
      const cb = 0.13 - 0.04 * t, ct = 0.15 - 0.05 * t, dd = 0.07 - 0.025 * t; // membrures basses / haute, diagonales : plus fines vers le bout
      const xb = xa + sec.l, yb = yFb + cb / 2, yt = yFh - ct / 2;
      for (const s of [-1, 1]) lf.carre([xa + 0.02, yb, s * zc], [xb - 0.02, yb, s * zc], cb);
      if (sec.n === 9) {
        // pointe : la membrure haute redescend, traverse de bout (largeur de la fiche), butées, ancrage du câble, feu
        const pw = (D.pointeLargeur ?? fl) / 2;
        for (const s of [-1, 1]) {
          lf.carre([xa, yt, 0], [xb - 0.1, yb + 0.05, s * (zc - 0.03)], ct * 0.8);
          boite(fleche, 0.1, 0.12, 0.12, MAT.caoutchouc, xb - 0.2, yFb + cb + 0.06, s * zc, 0.02);
        }
        lf.carre([xa, yb, -zc], [xa, yb, zc], dd);
        lf.carre([xb - 0.06, yb, -pw], [xb - 0.06, yb, pw], 0.12);
        lf.carre([xb - 0.06, yFb - 0.3, 0], [xb - 0.06, yb, 0], 0.08, 0.14);
        poulie(fleche, xb - 0.32, yFb + 0.3, 0.14, 0.13);
        lf.carre([xb - 0.32, yFb + cb, 0.14], [xb - 0.32, yFb + 0.3, 0.14], 0.03, 0.1);
        cylindre(fleche, 0.022, 0.5, G, 'y', xb - 0.06, yFb + cb + 0.25, 0, { seg: 8 });
        cylindre(fleche, 0.06, 0.13, MAT.feuRouge, 'y', xb - 0.06, yFb + cb + 0.56, 0, { seg: 14 });
      } else {
        lf.carre([xa + 0.02, yt, 0], [xb - 0.02, yt, 0], ct);
        const n = Math.max(2, Math.round(sec.l / 1.3)), p = sec.l / n;
        for (let i = 0; i < n; i++) {
          const x0 = xa + i * p, xm = x0 + p / 2, x1 = x0 + p;
          for (const s of [-1, 1]) {
            lf.rond([x0, yb + cb * 0.3, s * (zc - 0.02)], [xm, yt - ct * 0.3, 0], dd);
            lf.rond([xm, yt - ct * 0.3, 0], [x1, yb + cb * 0.3, s * (zc - 0.02)], dd);
          }
          lf.rond([x0, yb, -zc], [x0, yb, zc], dd);
          lf.rond([x0, yb, (i % 2 ? 1 : -1) * zc], [x1, yb, (i % 2 ? -1 : 1) * zc], dd * 0.85);
        }
        lf.rond([xb, yb, -zc], [xb, yb, zc], dd);
      }
      // assemblage avec l'élément d'avant (ou la tête) : chapes et axes
      for (const [y, z, e] of [[yb, -zc, cb], [yb, zc, cb], ...(sec.n === 9 ? [] : [[yt, 0, ct]])]) {
        lf.bloc(0.2, e + 0.07, e + 0.05, xa + 0.1, y, z);
        la.rond([xa + 0.06, y, z - e / 2 - 0.06], [xa + 0.06, y, z + e / 2 + 0.06], 0.045);
        if (k > 0) lf.bloc(0.16, e + 0.07, e + 0.05, xa - 0.09, y, z);
      }
      xa = xb;
    });
    // passerelle d'accès au treuil de chariot (dans le premier élément) et treuil de chariot
    const xw = debut + 6.6;
    platelage(lc, debut + 0.15, xw - 0.5, -zc + 0.08, -0.12, yFb + 0.17);
    cylindre(fleche, 0.16, 0.32, CABLE, 'z', xw, yFb + 0.74, 0, { seg: 20 });
    for (const s of [-1, 1]) cylindre(fleche, 0.21, 0.02, JF, 'z', xw, yFb + 0.74, s * 0.17, { seg: 20 });
    cylindre(fleche, 0.1, 0.42, MAT.grisEngin, 'x', xw + 0.45, yFb + 0.74, 0, { seg: 16 });
    boite(fleche, 0.22, 0.24, 0.2, MAT.grisEngin, xw + 0.14, yFb + 0.74, 0, 0.02);
    for (const s of [-1, 1]) { lf.carre([xw - 0.1, yFb + 0.13, s * 0.3], [xw - 0.02, yFb + 0.6, s * 0.2], 0.05); lf.carre([xw + 0.5, yFb + 0.13, s * 0.3], [xw + 0.4, yFb + 0.62, s * 0.12], 0.05); }
    // poulie de renvoi du câble de levage, sous le pied de flèche
    poulie(fleche, debut + 0.24, yFb - 0.2, 0, 0.16);
    for (const s of [-1, 1]) lf.carre([debut + 0.24, yFb - 0.3, s * 0.08], [debut + 0.24, yFb + 0.1, s * 0.08], 0.1, 0.02, [0, 0, 1]);
    lf.carre([debut + 0.24, yFb + 0.08, -zc], [debut + 0.24, yFb + 0.08, zc], 0.08);
    lf.fin(); la.fin({ plan: false }); lc.fin();
    for (const s of [-1, 1]) phareTravail(fleche, debut + 9, yFb - 0.02, s * (zc + 0.02), [0.2, -1, s * 0.2], 0.24);
  }

  // ================================================================== CHARIOT, CÂBLES, MOUFLE ET CROCHET
  const xc = Math.max(debut + 1.6, Math.min(R.r, bout - 0.85)); // le chariot s'arrête avant le bout de la flèche
  const yPc = yFb - 0.54, rPc = 0.18; // poulies du chariot
  const yCr = nv.crochet - Math.min(10, nv.crochet * 0.35); // crochet descendu (la HSC est sa position la plus haute)
  const yMf = yCr + 0.95; // poulie de la moufle
  {
    const ch = groupe(haut, 0, 0, 0, 'chariot');
    const CH = MAT.grisEngin, cb = 0.1;
    const lch = lot(ch, CH);
    for (const s of [-1, 1]) {
      const z = s * (zc + 0.13);
      face(ch, [[xc - 0.65, yFb - 0.75], [xc + 0.65, yFb - 0.75], [xc + 0.65, yFb - 0.5], [xc + 0.56, yFb + cb + 0.26], [xc + 0.28, yFb + cb + 0.26], [xc + 0.2, yFb - 0.05], [xc - 0.2, yFb - 0.05], [xc - 0.28, yFb + cb + 0.26], [xc - 0.56, yFb + cb + 0.26], [xc - 0.65, yFb - 0.5]], 0.03, CH, { z, arrondi: 0.006 });
      for (const m of [-1, 1]) { // galets de roulement sur la membrure, avec leur axe
        cylindre(ch, 0.1, 0.07, MAT.acier, 'z', xc + m * 0.42, yFb + cb + 0.13, s * zc, { seg: 20 });
        cylindre(ch, 0.115, 0.012, MAT.acierSombre, 'z', xc + m * 0.42, yFb + cb + 0.13, s * (zc - 0.04), { seg: 20 });
        cylindre(ch, 0.035, 0.2, MAT.acierSombre, 'z', xc + m * 0.42, yFb + cb + 0.13, s * (zc + 0.06), { seg: 10 });
        cylindre(ch, 0.045, 0.05, MAT.acier, 'y', xc + m * 0.42, yFb - 0.04, s * (zc + 0.09), { seg: 12 }); // galet de guidage
      }
      lch.carre([xc - 0.62, yPc - 0.14, s * 0.09], [xc + 0.62, yPc - 0.14, s * 0.09], 0.02, 0.3);
    }
    for (const m of [-1, 1]) {
      lch.carre([xc + m * 0.6, yFb - 0.69, -zc - 0.13], [xc + m * 0.6, yFb - 0.69, zc + 0.13], 0.09, 0.09);
      poulie(ch, xc + m * 0.4, yPc, 0, rPc);
    }
    boite(ch, 0.24, 0.16, 0.12, MAT.plastiqueGris, xc, yFb - 0.6, zc + 0.2, 0.02); // boîtier de fin de course
    lch.fin();

    // moufle : poulie entre deux flasques à bandes de danger, émerillon, crochet à linguet
    const mf = groupe(haut, xc, 0, 0, 'moufle');
    poulie(mf, 0, yMf, 0, 0.2);
    const flasque = [[-0.27, yMf + 0.2], [0.27, yMf + 0.2], [0.31, yMf - 0.02], [0.15, yMf - 0.46], [-0.15, yMf - 0.46], [-0.31, yMf - 0.02]];
    for (const s of [-1, 1]) {
      face(mf, flasque, 0.025, J, { z: s * 0.075, arrondi: 0.008 });
      plaque(mf, 0.5, 0.14, bandesDanger(), 0, yMf - 0.02, s * 0.0895, s > 0 ? 0 : Math.PI);
    }
    barre(mf, [0, yMf + 0.2, -0.09], [0, yMf + 0.2, 0.09], 0.05, MAT.acier, { rond: true });
    cylindre(mf, 0.075, 0.14, MAT.acier, 'y', 0, yMf - 0.5, 0, { seg: 16 });
    cylindre(mf, 0.095, 0.035, MAT.acierSombre, 'y', 0, yMf - 0.585, 0, { seg: 16 });
    tube(mf, [[0, yMf - 0.6, 0], [0, yCr + 0.2, 0], [-0.02, yCr + 0.04, 0], [0.06, yCr - 0.035, 0], [0.19, yCr - 0.04, 0], [0.27, yCr + 0.05, 0], [0.27, yCr + 0.17, 0]], 0.04, MAT.acierSombre, { lisse: 0.4, seg: 12 });
    sphere(mf, 0.04, MAT.acierSombre, 0.27, yCr + 0.17, 0, { seg: 10 });
    barre(mf, [0.03, yCr + 0.24, 0], [0.25, yCr + 0.2, 0], 0.012, MAT.acier, { section: [0.03, 0.012] });

    // câbles : levage (treuil → tête → pied de flèche → chariot → moufle → pointe), chariot (aller et retour)
    const cables = groupe(haut, 0, 0, 0, 'câbles');
    const lk = lot(cables, CABLE);
    const yR = yFb - 0.36, e = 0.02;
    lk.rond([xTb, yTb + rTb + 0.01, 0], [-0.5, yD + 1.82, 0], e);
    lk.rond([-0.3, yD + 1.52, 0], [debut + 0.1, yFb - 0.12, 0], e);
    lk.rond([debut + 0.24, yR, 0], [xc - 0.4, yR, 0], e);
    lk.rond([xc - 0.4 + rPc, yPc, 0], [-0.2 + xc, yMf, 0], e);
    lk.rond([xc + 0.2, yMf, 0], [xc + 0.4 - rPc, yPc, 0], e);
    lk.rond([xc + 0.4, yR, 0], [bout - 0.06, yFb - 0.26, 0], e);
    lk.rond([debut + 6.6, yFb + 0.58, 0.12], [bout - 0.32, yFb + 0.43, 0.14], 0.012);
    lk.rond([debut + 6.6, yFb + 0.6, -0.1], [debut + 0.5, yFb + 0.3, -0.05], 0.012);
    lk.rond([bout - 0.32, yFb + 0.17, 0.14], [xc + 0.6, yFb - 0.6, 0.14], 0.012);
    lk.fin({ plan: false });
  }
  lg.fin({ plan: false });

  return patiner(g, { hauteur: 2.2, force: 0.4 });
}

export default {
  plan2D: 'les-deux', 
  cle: 'grue:fiche:liebherr-172-ecb',
  machine: 'Grue à tour à flèche plate, type Liebherr 172 EC-B 8 : cotes de la fiche technique (flèche, mât, contre-flèche, contrepoids, hauteur sous crochet)',
  creer,
};

// Grue à tour générique (bloc « Grue à tour (générique) », flèche de 50 m) : la même grue à flèche plate, sans autre fiche.
export const variantes = [{ plan2D: 'les-deux', cle: 'grue:tour', machine: 'Grue à tour générique à flèche plate : flèche de 50 m, hauteur sous crochet 30 m (même modèle que la 172 EC-B, À VALIDER)', creer: ({ couleur } = {}) => creer({ couleur, pose: { modeleGrue: 'liebherr-172-ecb', fleche: 50, hauteur: 30 } }) }];
