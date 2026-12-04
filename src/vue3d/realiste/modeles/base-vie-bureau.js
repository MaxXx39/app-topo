// Base vie « Bureau » (bloc « Base Vie Bureau », 6,04 × 2,47 m). Modèle réaliste d'après un conteneur de bureau de chantier
// de 20 pieds (type Containex / Condecta, sans logo) : cadre en acier avec coins ISO, parois en tôle à ondes trapézoïdales
// (vraies nervures), porte vitrée, fenêtres PVC blanches avec volet roulant, toit à rive et gouttière, passages de fourches,
// plots de calage, marche d'accès, prise électrique. Long côté le long de x ; porte et fenêtres du côté +z (bas du bloc).
// creerConteneur() sert aussi aux autres base vie (vestiaire, réfectoire…). Dimensions indicatives, À VALIDER.
import * as THREE from 'three';
import { MAT, peinture, nuancer, plaqueTexte, toleLarmee } from '../matieres.js';
import { groupe, boite, cylindre, barre, tube, dessus, face, plaque, copies, patiner } from '../formes.js';

const BLEU_CONTENEUR = '#56739a'; // couleur principale du bloc 2D (conteneurs bleus, décision du 01.12)
let interieur = null;
/** Peinture claire de l'intérieur, vue seulement de dedans (à travers les vitres) ; pas dans le dessin 2D. */
function matInterieur() {
  if (!interieur) {
    interieur = new THREE.MeshStandardMaterial({ color: '#e9e6dc', roughness: 0.9, side: THREE.BackSide });
    interieur.userData.plan = false;
  }
  return interieur;
}

/**
 * Tôle à ondes trapézoïdales : court le long de x (de x0 à x1), de y0 à y1, dans le repère d'un mur (nervures vers +z).
 * pas : distance entre deux nervures ; creux : saillie d'une nervure (m).
 */
function tole(parent, x0, x1, y0, y1, mat, { pas = 0.2, creux = 0.022 } = {}) {
  if (x1 - x0 < 0.03 || y1 - y0 < 0.03) return null;
  const n = Math.max(1, Math.round((x1 - x0) / pas)), p = (x1 - x0) / n, pts = [];
  for (let i = 0; i < n; i++) { const a = x0 + i * p; pts.push([a, 0], [a + p * 0.14, creux], [a + p * 0.5, creux], [a + p * 0.64, 0]); }
  pts.push([x1, 0], [x1, -0.03], [x0, -0.03]);
  return dessus(parent, pts, y1 - y0, mat, { y: y0, arrondi: 0 });
}

/** Fenêtre PVC blanche (l × h, bas à y) avec vitrage, meneau, caisson et volet roulant à moitié baissé, appui en alu. */
function fenetre(mur, x, y, l, h, { volet = 0.3 } = {}) {
  const g = groupe(mur, x, y, 0, 'fenetre');
  const B = peinture('#f1f2ef', { rugosite: 0.45, vernis: 0.25 }), c = 0.06;
  const cadre = [[-l / 2, 0], [l / 2, 0], [l / 2, h], [-l / 2, h]], jour = [[-l / 2 + c, c], [l / 2 - c, c], [l / 2 - c, h - c], [-l / 2 + c, h - c]];
  face(g, cadre, 0.08, B, { z: 0.0, arrondi: 0.008, trous: [jour] });
  boite(g, 0.045, h - 2 * c, 0.05, B, 0, h / 2, -0.005, 0.006); // meneau
  for (const s of [-1, 1]) { // ouvrants
    const o = [[s * 0.03, c + 0.01], [s * (l / 2 - c - 0.01), c + 0.01], [s * (l / 2 - c - 0.01), h - c - 0.01], [s * 0.03, h - c - 0.01]];
    const oj = [[s * 0.075, c + 0.055], [s * (l / 2 - c - 0.055), c + 0.055], [s * (l / 2 - c - 0.055), h - c - 0.055], [s * 0.075, h - c - 0.055]];
    face(g, s > 0 ? o : [...o].reverse(), 0.05, B, { z: -0.01, arrondi: 0.006, trous: [s > 0 ? oj : [...oj].reverse()] });
  }
  const v = boite(g, l - 2 * c, h - 2 * c, 0.012, MAT.verre, 0, h / 2, -0.012, 0); v.castShadow = false;
  boite(g, 0.02, 0.12, 0.03, MAT.galva, 0.04, h / 2, -0.05, 0.005); // poignée (dedans)
  // volet roulant : caisson, coulisses, lames baissées sur une partie
  boite(g, l + 0.06, 0.17, 0.15, B, 0, h + 0.085, 0.04, 0.02);
  for (const s of [-1, 1]) boite(g, 0.045, h, 0.04, B, s * (l / 2 - 0.022), h / 2, 0.06, 0.006);
  const nb = Math.max(0, Math.round((h * volet) / 0.05));
  if (nb) copies(g, new THREE.BoxGeometry(l - 0.09, 0.044, 0.012), peinture('#d9dcda', { rugosite: 0.5, vernis: 0.15 }), Array.from({ length: nb }, (_, i) => ({ p: [0, h - 0.025 - i * 0.05, 0.06] })));
  if (nb) boite(g, l - 0.08, 0.03, 0.02, MAT.alu, 0, h - nb * 0.05 - 0.012, 0.06, 0.004); // lame finale
  const a = boite(g, l + 0.08, 0.015, 0.1, MAT.alu, 0, -0.012, 0.055, 0.003); a.rotation.x = 0.12; // appui
  return g;
}

/** Porte en acier (l × h, seuil à y) : dormant, vantail à vitre haute, poignée, serrure, 3 paumelles, seuil. */
function porte(mur, x, y, l, h) {
  const g = groupe(mur, x, y, 0, 'porte');
  const D = peinture('#c9cdd0', { rugosite: 0.45, vernis: 0.3 }), V = peinture('#dfe2e3', { rugosite: 0.42, vernis: 0.35 }), c = 0.05;
  const cadre = [[-l / 2, 0], [l / 2, 0], [l / 2, h], [-l / 2, h]], jour = [[-l / 2 + c, 0.02], [l / 2 - c, 0.02], [l / 2 - c, h - c], [-l / 2 + c, h - c]];
  face(g, cadre, 0.09, D, { z: 0, arrondi: 0.006, trous: [jour] });
  const lv = l - 2 * c - 0.01, hv = h - c - 0.035;
  const vit = [[-lv * 0.3, hv * 0.52], [lv * 0.3, hv * 0.52], [lv * 0.3, hv * 0.9], [-lv * 0.3, hv * 0.9]];
  face(g, [[-lv / 2, 0.03], [lv / 2, 0.03], [lv / 2, 0.03 + hv], [-lv / 2, 0.03 + hv]], 0.045, V, { z: 0.012, arrondi: 0.006, trous: [vit.map(([a, b]) => [a, b + 0.03])] });
  const vi = boite(g, lv * 0.6, hv * 0.38, 0.01, MAT.verre, 0, 0.03 + hv * 0.71, 0.012, 0); vi.castShadow = false;
  face(g, [[-lv * 0.34, hv * 0.5], [lv * 0.34, hv * 0.5], [lv * 0.34, hv * 0.92], [-lv * 0.34, hv * 0.92]].map(([a, b]) => [a, b + 0.03]), 0.052, MAT.caoutchouc, { z: 0.012, arrondi: 0.004, trous: [vit.map(([a, b]) => [a, b + 0.03])] }); // joint de la vitre
  // poignée béquille et serrure (côté droit), paumelles (côté gauche)
  const xp = lv / 2 - 0.07;
  boite(g, 0.045, 0.24, 0.012, MAT.galva, xp, 1.02, 0.04, 0.004);
  cylindre(g, 0.012, 0.06, MAT.chrome, 'z', xp, 1.07, 0.07, { seg: 10 });
  barre(g, [xp, 1.07, 0.095], [xp - 0.13, 1.07, 0.095], 0.022, MAT.chrome, { rond: true, seg: 10 });
  cylindre(g, 0.014, 0.012, MAT.chrome, 'z', xp, 0.95, 0.05, { seg: 10 });
  for (const yy of [0.25, 1.0, 1.75]) cylindre(g, 0.014, 0.12, MAT.galva, 'y', -l / 2 + c - 0.005, yy, 0.05, { seg: 10 });
  boite(g, l - 0.02, 0.025, 0.12, MAT.alu, 0, 0.012, 0.02, 0.004); // seuil
  return g;
}

/**
 * Conteneur de chantier. couleur : teinte des tôles ; texte : plaque au-dessus de la porte (vide = pas de plaque) ;
 * longueur × largeur (m) ; hauteur du conteneur seul ; sureleve : hauteur des plots de calage ; fenetres : nombre de fenêtres
 * de la façade (0 à 2) ; portePignon : la porte est sur le pignon −x (base vie à étage) ; porteADroite : façade retournée
 * (porte à droite) ; pose = faux : conteneur posé sur un autre (ni plots, ni marche, ni câble au sol). Renvoie le groupe
 * (pas encore patiné).
 */
export function creerConteneur({ couleur = BLEU_CONTENEUR, texte = 'BUREAU', longueur = 6.04, largeur = 2.47, hauteur = 2.59, sureleve = 0.14, fenetres = 2, fenetreArriere = true, texte2 = '', stockage = false, portePignon = false, porteADroite = false, pose = true } = {}) {
  const racine = new THREE.Group();
  const g = groupe(racine, 0, sureleve, 0);
  const L = longueur, W = largeur, H = hauteur;
  const T = peinture(couleur, { rugosite: 0.5, vernis: 0.25 }), C = peinture(nuancer(couleur, 0.8), { rugosite: 0.5, vernis: 0.25 }), TT = peinture(nuancer(couleur, 1.1), { rugosite: 0.55, vernis: 0.15 });
  const po = 0.15, yb = 0.16, yh = H - 0.2; // montant d'angle, dessus de la longrine basse, dessous de la rive haute

  // ---------------------------------------------------------------- cadre : montants, longrines, rives, coins ISO
  const cadre = groupe(g, 0, 0, 0, 'cadre');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    boite(cadre, po, H, po, C, sx * (L / 2 - po / 2), H / 2, sz * (W / 2 - po / 2), 0.012);
    for (const y of [0.06, H - 0.06]) { // pièces de coin, avec leurs lumières ovales
      boite(cadre, 0.178, 0.12, 0.165, C, sx * (L / 2 - 0.087), y, sz * (W / 2 - 0.081), 0.01);
      const o1 = boite(cadre, 0.006, 0.06, 0.085, MAT.ombre, sx * (L / 2 + 0.002), y, sz * (W / 2 - 0.081), 0.002); o1.userData.plan = false;
      const o2 = boite(cadre, 0.09, 0.06, 0.006, MAT.ombre, sx * (L / 2 - 0.087), y, sz * (W / 2 + 0.002), 0.002); o2.userData.plan = false;
    }
    if (y0Toit) boite(cadre, 0.1, 0.006, 0.07, MAT.ombre, sx * (L / 2 - 0.087), H + 0.002, sz * (W / 2 - 0.081), 0.002).userData.plan = false;
  }
  // longrines basses des longs côtés, avec 2 passages de fourches
  const xf = 1.03, lf = 0.36;
  for (const sz of [-1, 1]) {
    const z = sz * (W / 2 - 0.05);
    for (const [a, b] of [[-L / 2 + po, -xf - lf / 2], [-xf + lf / 2, xf - lf / 2], [xf + lf / 2, L / 2 - po]]) boite(cadre, b - a, yb, 0.1, C, (a + b) / 2, yb / 2, z, 0.008);
    for (const s of [-1, 1]) {
      boite(cadre, lf, 0.045, 0.1, C, s * xf, yb - 0.022, z, 0.006);
      boite(cadre, lf + 0.02, yb - 0.05, 0.3, MAT.ombre, s * xf, (yb - 0.045) / 2 + 0.005, sz * (W / 2 - 0.2), 0.002).userData.plan = false;
    }
    boite(cadre, L - 2 * po, 0.2, 0.11, C, 0, H - 0.1, sz * (W / 2 - 0.055), 0.012); // rive haute
    boite(cadre, L - 2 * po + 0.02, 0.03, 0.035, C, 0, yh - 0.012, sz * (W / 2 - 0.012), 0.006); // larmier
  }
  for (const sx of [-1, 1]) {
    boite(cadre, 0.1, yb, W - 2 * po, C, sx * (L / 2 - 0.05), yb / 2, 0, 0.008);
    boite(cadre, 0.11, 0.2, W - 2 * po, C, sx * (L / 2 - 0.055), H - 0.1, 0, 0.012);
  }
  // dessous : plancher et traverses
  boite(g, L - 0.2, 0.05, W - 0.2, MAT.chassis, 0, yb - 0.04, 0, 0.004).userData.plan = false;
  copies(g, new THREE.BoxGeometry(0.06, 0.1, W - 0.22), MAT.chassis, Array.from({ length: 9 }, (_, i) => ({ p: [-L / 2 + 0.6 + i * ((L - 1.2) / 8), 0.07, 0] }))).userData.plan = false;

  // ---------------------------------------------------------------- toit : tôle nervurée en travers, gouttière dans la rive
  const toit = groupe(g, 0, 0, 0, 'toit');
  boite(toit, L - 0.2, 0.03, W - 0.2, TT, 0, H - 0.055, 0, 0.004);
  const nn = Math.round((L - 0.5) / 0.29);
  const nervures = groupe(g, 0, 0, 0, 'nervures'); // pièce à part : les nervures se voient dans le dessin 2D
  copies(nervures, new THREE.BoxGeometry(0.11, 0.022, W - 0.32), peinture(nuancer(couleur, 1.18), { rugosite: 0.55, vernis: 0.15 }), Array.from({ length: nn }, (_, i) => ({ p: [-L / 2 + 0.25 + 0.145 + i * ((L - 0.5) / nn), H - 0.033, 0] })));

  // ---------------------------------------------------------------- murs (repère d'un mur : x le long, nervures vers +z)
  /** Mur de longueur l avec ses ouvertures [{ x, y, l, h }] : tôle partout sauf dans les ouvertures. */
  const mur = (l, ouvertures, x, z, rotY) => {
    const m = groupe(g, x, 0, z, 'mur'); m.rotation.y = rotY;
    const ouv = [...ouvertures].sort((a, b) => a.x - b.x);
    let x0 = -l / 2;
    for (const o of ouv) {
      tole(m, x0, o.x - o.l / 2, yb, yh, T);
      tole(m, o.x - o.l / 2, o.x + o.l / 2, yb, o.y, T); // allège
      tole(m, o.x - o.l / 2, o.x + o.l / 2, o.y + o.h, yh, T); // linteau
      x0 = o.x + o.l / 2;
    }
    tole(m, x0, l / 2, yb, yh, T);
    return m;
  };
  const lm = L - 2 * po, lc = W - 2 * po, zm = W / 2 - 0.045, xm = L / 2 - 0.045;
  const xPorte = -L / 2 + 0.92, lPorte = 0.94, hPorte = 2.03, lFen = 0.96, hFen = 1.2, yFen = 0.95;
  // conteneur double (texte2) : 2 portes, chacune avec sa fenêtre et sa plaque ; stockage : pas de porte en façade
  const sf = porteADroite ? -1 : 1; // façade retournée : tout change de côté
  const xPortes = stockage || portePignon ? [] : texte2 ? [xPorte, 0.62] : [sf * xPorte];
  const xFen = stockage ? [] : texte2 ? [-0.95, 2.0] : fenetres >= 2 ? [sf * -0.35, sf * 1.7] : fenetres === 1 ? [sf * Math.min(1.0, L / 2 - 0.85)] : [];
  const ecrit = (t) => plaqueTexte(t, { fond: '#ffffff', encre: '#1e293b', l: 512, h: 120, bord: '#1e293b' });
  // façade (+z) : portes et fenêtres
  const facade = mur(lm, [...xPortes.map((x) => ({ x, y: yb, l: lPorte, h: hPorte })), ...xFen.map((x) => ({ x, y: yFen, l: lFen, h: hFen + 0.17 }))], 0, zm, 0);
  xPortes.forEach((x, i) => {
    porte(facade, x, yb, lPorte, hPorte);
    const t = i ? texte2 : texte;
    if (t) plaque(facade, 0.72, 0.17, ecrit(t), x, yb + hPorte + 0.1, 0.03);
    boite(facade, 0.12, 0.08, 0.07, MAT.plastique, x + 0.6, yb + hPorte + 0.06, 0.05, 0.015); // applique au-dessus de la porte
    boite(facade, 0.1, 0.02, 0.06, MAT.phare, x + 0.6, yb + hPorte + 0.015, 0.05, 0.004);
  });
  for (const x of xFen) fenetre(facade, x, yFen, lFen, hFen);
  if (stockage && texte) plaque(facade, 1.1, 0.26, ecrit(texte), 0, 1.75, 0.03);
  // arrière (−z) : une fenêtre
  const arriere = mur(lm, fenetreArriere ? [{ x: 0.9, y: yFen, l: lFen, h: hFen + 0.17 }] : [], 0, -zm, Math.PI);
  if (fenetreArriere) fenetre(arriere, 0.9, yFen, lFen, hFen, { volet: 0.55 });
  if (texte && !stockage) plaque(arriere, 0.72, 0.17, ecrit(texte), -(L / 2 - 0.72), 2.1, 0.03);
  // pignons
  const pignon = mur(lc, [], xm, 0, Math.PI / 2);
  if (stockage) { // conteneur de stockage : porte à 2 vantaux sur le pignon, 4 barres de fermeture, poignées, charnières
    const hv = yh - yb - 0.06, yv = (yb + yh) / 2;
    for (const s of [-1, 1]) {
      boite(pignon, lc / 2 - 0.03, hv, 0.03, T, s * (lc / 4 + 0.002), yv, 0.05, 0.008); // vantail
      boite(pignon, lc / 2 - 0.2, hv - 0.2, 0.012, TT, s * (lc / 4), yv, 0.068, 0.004); // panneau embouti
      for (const y of [yb + 0.2, yv - 0.35, yv + 0.35, yh - 0.2]) { boite(pignon, 0.14, 0.05, 0.02, C, s * (lc / 2 - 0.06), y, 0.07, 0.006); cylindre(pignon, 0.018, 0.09, MAT.acier, 'y', s * (lc / 2 + 0.005), y, 0.07, { seg: 8 }); } // charnières
      for (const x of [0.2, 0.62]) { // barres de fermeture, avec cames en haut et en bas
        cylindre(pignon, 0.017, hv + 0.12, MAT.galva, 'y', s * x, yv, 0.092, { seg: 10 });
        for (const y of [yb - 0.01, yh + 0.01]) boite(pignon, 0.07, 0.045, 0.04, MAT.galva, s * x, y, 0.09, 0.008);
        for (const y of [yv - 0.6, yv + 0.5]) boite(pignon, 0.06, 0.05, 0.03, MAT.galva, s * x, y, 0.082, 0.006); // guides
        boite(pignon, 0.3, 0.022, 0.012, MAT.galva, s * x - 0.12, yb + 0.95, 0.112, 0.004); // poignée couchée
        boite(pignon, 0.06, 0.07, 0.02, MAT.galva, s * x - 0.24, yb + 0.95, 0.1, 0.006); // verrou de poignée
      }
    }
    boite(pignon, 0.03, hv, 0.02, MAT.caoutchouc, 0, yv, 0.062, 0.004); // joint entre les vantaux
  }
  const pignonG = mur(lc, portePignon ? [{ x: 0, y: yb, l: lPorte, h: hPorte }] : [], -xm, 0, -Math.PI / 2);
  if (portePignon) { // porte d'entrée sur le pignon −x (étage : on arrive par le palier)
    porte(pignonG, 0, yb, lPorte, hPorte);
    if (texte) plaque(pignonG, 0.72, 0.17, ecrit(texte), 0, yb + hPorte + 0.1, 0.03);
    boite(pignonG, 0.12, 0.08, 0.07, MAT.plastique, 0.6, yb + hPorte + 0.06, 0.05, 0.015);
    boite(pignonG, 0.1, 0.02, 0.06, MAT.phare, 0.6, yb + hPorte + 0.015, 0.05, 0.004);
  }
  // intérieur clair (vu par les vitres), bureau, écran, chaise
  boite(g, L - 0.24, yh - yb + 0.02, W - 0.24, matInterieur(), 0, (yb + yh) / 2, 0, 0);
  const meuble = groupe(g, 0, yb, 0);
  const bois = peinture('#c9b28c', { rugosite: 0.6, vernis: 0.2 });
  for (const [x, z] of (fenetres >= 2 && !texte2 && !stockage ? [[sf * -0.35, 0.68], [sf * 1.7, 0.68]] : [])) {
    boite(meuble, 1.4, 0.04, 0.7, bois, x, 0.74, z, 0.006).userData.plan = false;
    for (const s of [-1, 1]) boite(meuble, 0.04, 0.72, 0.6, MAT.plastiqueGris, x + s * 0.66, 0.36, z, 0.004).userData.plan = false;
    boite(meuble, 0.5, 0.32, 0.03, MAT.plastique, x, 1.02, z + 0.12, 0.01).userData.plan = false;
    boite(meuble, 0.45, 0.45, 0.45, MAT.tissu, x, 0.45, z - 0.6, 0.06).userData.plan = false;
    boite(meuble, 0.42, 0.5, 0.06, MAT.tissu, x, 0.9, z - 0.82, 0.03).userData.plan = false;
  }

  // ---------------------------------------------------------------- extérieur : descente d'eau, électricité, marche, plots
  const D = MAT.galva;
  tube(g, [[-L / 2 - 0.045, H - 0.22, -W / 2 + 0.3], [-L / 2 - 0.045, 0.3, -W / 2 + 0.3], [-L / 2 - 0.06, 0.16, -W / 2 + 0.3], [-L / 2 - 0.13, 0.1, -W / 2 + 0.3]], 0.035, D, { lisse: 0.2, seg: 10 }); // descente d'eau (pignon −x)
  for (const y of [0.6, 1.7]) boite(g, 0.02, 0.03, 0.1, D, -L / 2 - 0.01, y, -W / 2 + 0.3, 0.004);
  boite(g, 0.07, 0.09, 0.11, D, -L / 2 - 0.035, H - 0.21, -W / 2 + 0.3, 0.01); // naissance
  { // coffret et prise de chantier sur le pignon +x, câble qui descend
    const e = groupe(g, L / 2, 0, -W / 2 + 0.55, 'electricite');
    boite(e, 0.09, 0.3, 0.22, peinture('#d6d9db', { rugosite: 0.5, vernis: 0.2 }), 0.03, 2.05, 0, 0.012);
    const bleu = peinture('#1f56b0', { rugosite: 0.4, vernis: 0.4 });
    cylindre(e, 0.04, 0.09, bleu, 'x', 0.1, 1.98, -0.04, { seg: 14 });
    cylindre(e, 0.047, 0.03, bleu, 'x', 0.145, 1.98, -0.04, { seg: 14 });
    cylindre(e, 0.03, 0.05, peinture('#c8141b', { rugosite: 0.4, vernis: 0.4 }), 'x', 0.09, 1.99, 0.06, { seg: 12 });
    if (pose) tube(e, [[0.15, 1.98, -0.04], [0.2, 1.9, -0.04], [0.17, 1.0, -0.02], [0.14, 0.12 - sureleve, 0.0], [0.16, 0.02 - sureleve, 0.2], [0.14, 0.02 - sureleve, 0.9], [0.1, 0.02 - sureleve, 1.5]], 0.014, peinture('#e06a10', { rugosite: 0.6, vernis: 0.1 }), { lisse: 0.4, seg: 6 });
  }
  for (const xp of pose ? xPortes : []) { // marche d'accès devant chaque porte : caillebotis sur deux limons
    const m = groupe(racine, xp, 0, W / 2, 'marche');
    boite(m, 1.0, 0.03, 0.28, toleLarmee('#8f969c'), 0, sureleve + yb - 0.17, 0.15, 0.004);
    for (const s of [-1, 1]) { boite(m, 0.04, sureleve + yb - 0.18, 0.04, D, s * 0.46, (sureleve + yb - 0.18) / 2, 0.25, 0.004); boite(m, 0.04, 0.04, 0.28, D, s * 0.46, sureleve + yb - 0.205, 0.15, 0.004); }
  }
  // plots de calage en béton + cales en bois, sous les angles et le milieu
  for (const x of pose ? [-L / 2 + 0.3, 0, L / 2 - 0.3] : []) for (const sz of [-1, 1]) {
    boite(racine, 0.5, Math.max(0.04, sureleve - 0.03), 0.25, MAT.beton, x, (sureleve - 0.03) / 2, sz * (W / 2 - 0.13), 0.012).userData.plan = false;
    boite(racine, 0.3, 0.03, 0.2, MAT.bois, x, sureleve - 0.015, sz * (W / 2 - 0.13), 0.003).userData.plan = false;
  }
  return racine;
}
const y0Toit = true; // lumière du dessus des pièces de coin

function creer({ couleur = BLEU_CONTENEUR } = {}) {
  return patiner(creerConteneur({ couleur, texte: 'BUREAU' }), { hauteur: 0.9, force: 0.35 });
}

/** Une variante de conteneur (même modèle, autre texte / autre façade). */
const variante = (nom, machine, options) => ({ plan2D: 'nouveau+texte', cle: `base:${nom}`, machine, creer: ({ couleur = BLEU_CONTENEUR } = {}) => patiner(creerConteneur({ couleur, ...options }), { hauteur: 0.9, force: 0.35 }) });
const C20 = 'Conteneur de chantier 20 pieds (type Containex / Condecta), 6,04 × 2,47 m, haut de 2,59 m';
export const variantes = [
  variante('Base Vie Refectoire', `${C20} : réfectoire`, { texte: 'RÉFECTOIRE' }),
  variante('Base Vie Vestiaire', `${C20} : vestiaire, une fenêtre`, { texte: 'VESTIAIRE', fenetres: 1 }),
  variante('Base Vie Bureau CM', `${C20} : bureau du contremaître`, { texte: 'BUREAU CM' }),
  variante('Base Vie Bureau DT', `${C20} : bureau de la direction des travaux`, { texte: 'BUREAU DT' }),
  variante('Douches', `${C20} : douches, une fenêtre`, { texte: 'DOUCHES', fenetres: 1 }),
  variante('Base Vie double Vest Ref', `${C20} à 2 locaux (2 portes) : vestiaire et réfectoire`, { texte: 'VESTIAIRE', texte2: 'RÉFECTOIRE' }),
  variante('Base Vie double Ref Bur', `${C20} à 2 locaux (2 portes) : réfectoire et bureau`, { texte: 'RÉFECTOIRE', texte2: 'BUREAU' }),
  variante('Base Vie double Vest Bur', `${C20} à 2 locaux (2 portes) : vestiaire et bureau`, { texte: 'VESTIAIRE', texte2: 'BUREAU' }),
  variante('Base Vie Outils', 'Conteneur de stockage 20 pieds (magasin à outils), porte à 2 vantaux sur le pignon, 6,04 × 2,47 m', { texte: 'OUTILS', stockage: true, fenetreArriere: false, fenetres: 0 }),
  variante('Base Vie Outils petit', 'Conteneur de stockage 10 pieds (magasin à outils), porte à 2 vantaux sur le pignon, 3,14 × 2,47 m', { texte: 'OUTILS', stockage: true, fenetreArriere: false, fenetres: 0, longueur: 3.14 }),
  variante('Base Vie Contenair', 'Conteneur de stockage 20 pieds, porte à 2 vantaux sur le pignon, 6,04 × 2,47 m', { texte: '', stockage: true, fenetreArriere: false, fenetres: 0 }),
];

export default {
  plan2D: 'nouveau+texte', 
  cle: 'base:Base Vie Bureau',
  machine: 'Conteneur de bureau de chantier 20 pieds (type Containex / Condecta), 6,04 × 2,47 m, haut de 2,59 m',
  creer,
};
