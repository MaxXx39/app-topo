// Benne à déchets (bloc « Benne à déchets », 1,75 × 3,50 m). Modèle réaliste d'après une benne multibenne de 7 m³ (benne à
// chaînes, pour camion multibenne) : cuve en tôle aux deux bouts inclinés, côtés un peu évasés, renforts verticaux en U,
// rebord en tube, 4 tourillons de levage, patins, crochets de bennage, quelques gravats et planches au fond, « DÉCHETS »
// au pochoir. Long côté le long de z (comme le bloc). Dimensions indicatives, À VALIDER.
import * as THREE from 'three';
import { MAT, peinture, nuancer, plaqueTexte, suite } from '../matieres.js';
import { tas as tasBombe } from './commun-charge.js';
import { groupe, boite, cylindre, barre, profil, face, plaque, sphere, patiner } from '../formes.js';

const ORANGE_BENNE = '#f2a20c'; // couleur du bloc 2D (orange Perrin)

function creer({ couleur = ORANGE_BENNE, texte = 'DÉCHETS', contenu = 'dechets' } = {}) {
  const g = new THREE.Group();
  const P = peinture(couleur, { rugosite: 0.55, vernis: 0.2, salete: 0.06 }), PF = peinture(nuancer(couleur, 0.82), { rugosite: 0.6, vernis: 0.15, salete: 0.1 }), DED = peinture(nuancer(couleur, 0.7), { rugosite: 0.75, vernis: 0.05, salete: 0.3 });
  // profil de côté : fond de z = −0,85 à +1,05, haut de −1,72 à +1,72 ; fond à y0, haut à H
  const y0 = 0.12, H = 1.45, zb0 = -0.85, zb1 = 1.05, zh = 1.72, lb = 0.68, lh = 0.82; // demi-largeurs en bas et en haut
  const hc = H - y0, dev = Math.atan((lh - lb) / hc), lc = hc / Math.cos(dev); // dévers des côtés, longueur d'un côté le long de sa pente
  const k = lc / hc; // les hauteurs dans le repère d'un côté sont un peu plus longues

  // ---------------------------------------------------------------- côtés évasés, avec leurs renforts, tourillons, inscription
  for (const s of [-1, 1]) {
    const c = groupe(g, s * lb, y0, 0, 'cote'); c.rotation.z = -s * dev;
    profil(c, [[zb0, 0], [zb1, 0], [zh, lc], [-zh, lc]], 0.018, P, { arrondi: 0.004 });
    boite(c, 0.07, 0.07, 2 * zh - 0.02, PF, s * 0.02, lc - 0.02, 0, 0.012); // rebord en tube
    for (const z of [-1.16, -0.64, 0.64, 1.16]) { // renforts verticaux en U
      const bas = z < zb0 ? ((zb0 - z) / (zh + zb0)) * lc + 0.03 : z > zb1 ? ((z - zb1) / (zh - zb1)) * lc + 0.03 : 0.02;
      boite(c, 0.05, lc - 0.06 - bas, 0.1, P, s * 0.032, bas + (lc - 0.06 - bas) / 2, z, 0.012);
    }
    boite(c, 0.03, 0.06, zb1 - zb0 - 0.02, PF, s * 0.022, 0.03, (zb0 + zb1) / 2, 0.008); // lisse basse
    for (const z of [-0.92, 0.92]) { // tourillons de levage sur leur platine
      boite(c, 0.025, 0.3, 0.26, PF, s * 0.02, 0.95 * k, z, 0.008);
      cylindre(c, 0.04, 0.09, MAT.acierSombre, 'x', s * 0.07, 0.95 * k, z, { seg: 16 });
      cylindre(c, 0.07, 0.02, MAT.acierSombre, 'x', s * 0.115, 0.95 * k, z, { seg: 16 });
    }
    const t = plaque(c, 1.05, 0.26, plaqueTexte(texte, { fond: 'transparent', encre: '#ffffff', l: 512, h: 128, taille: 0.8 }), s * 0.012, 0.72 * k, 0, (s * Math.PI) / 2);
    t.userData.plan = false;
    // intérieur plus sale
    const dedans = profil(c, [[zb0 + 0.02, 0.01], [zb1 - 0.02, 0.01], [zh - 0.03, lc - 0.05], [-zh + 0.03, lc - 0.05]], 0.004, DED, { x: -s * 0.012, arrondi: 0 }); dedans.userData.plan = false;
  }
  // ---------------------------------------------------------------- bouts inclinés (trapèzes), rebords, renforts
  const bout = (zBas, zHaut, nom) => {
    const dz = zHaut - zBas, L = Math.hypot(dz, hc);
    const b = groupe(g, 0, y0, zBas, nom); b.rotation.x = Math.atan2(dz, hc);
    const sens = Math.sign(dz);
    const p = face(b, [[-lb - 0.005, 0], [lb + 0.005, 0], [lh + 0.005, L], [-lh - 0.005, L]], 0.018, P, { arrondi: 0.004 }); void p;
    const d = face(b, [[-lb + 0.02, 0.02], [lb - 0.02, 0.02], [lh - 0.03, L - 0.05], [-lh + 0.03, L - 0.05]], 0.004, DED, { z: -sens * 0.012, arrondi: 0 }); d.userData.plan = false;
    for (const x of [-0.38, 0.38]) boite(b, 0.1, L - 0.12, 0.05, P, x, L / 2, sens * 0.032, 0.012); // renforts
    boite(b, 2 * lh + 0.08, 0.07, 0.07, PF, 0, L - 0.02, sens * 0.02, 0.012); // rebord
    return b;
  };
  bout(zb1, zh, 'avant');
  bout(zb0, -zh, 'arriere');
  // ---------------------------------------------------------------- fond, patins, crochets de bennage, anneaux de chaîne
  const fond = groupe(g, 0, 0, 0, 'fond');
  boite(fond, 2 * lb + 0.02, 0.02, zb1 - zb0 + 0.04, DED, 0, y0, (zb0 + zb1) / 2, 0.004);
  for (const s of [-1, 1]) boite(fond, 0.1, y0 - 0.01, zb1 - zb0 - 0.1, PF, s * 0.5, (y0 - 0.01) / 2, (zb0 + zb1) / 2, 0.012).userData.plan = false; // patins
  for (const z of [zb0 + 0.25, (zb0 + zb1) / 2, zb1 - 0.25]) boite(fond, 2 * lb, 0.06, 0.08, PF, 0, y0 - 0.04, z, 0.008).userData.plan = false; // traverses
  for (const s of [-1, 1]) { // crochets de bennage, en bas du bout arrière
    const c = profil(g, [[zb0 - 0.02, y0 + 0.02], [zb0 - 0.2, y0 + 0.02], [zb0 - 0.24, y0 + 0.14], [zb0 - 0.16, y0 + 0.2], [zb0 - 0.12, y0 + 0.12], [zb0 - 0.06, y0 + 0.14]], 0.03, MAT.acierSombre, { x: s * 0.45, arrondi: 0.006 }); void c;
  }
  // ---------------------------------------------------------------- contenu : gravats, planches, briques (toujours les mêmes)
  const tas = groupe(g, 0, y0, 0, 'gravats');
  const r = suite(42), brique = peinture('#a7553a', { rugosite: 0.85, vernis: 0, salete: 0.15 }), platre = peinture('#d9d6cc', { rugosite: 0.9, vernis: 0, salete: 0.1 });
  /** Place libre à la hauteur y (au-dessus du fond) : [demi-largeur, z mini, z maxi], avec une marge. */
  const place = (y, marge) => [lb + (y / hc) * (lh - lb) - marge, zb0 - (y / hc) * (zh + zb0) + marge, zb1 + (y / hc) * (zh - zb1) - marge];
  const poser = (m, y, marge) => { const [dx, z0, z1] = place(y, marge); m.position.set((r() - 0.5) * 2 * Math.max(0, dx), y, (z0 + z1) / 2 + (r() - 0.5) * Math.max(0, z1 - z0)); return m; };
  const pose = (m, y, marge, pente = 0.9) => poser(m, y, marge).rotation.set((r() - 0.5) * pente, r() * 3, (r() - 0.5) * pente);
  /** Pose une pièce longue (longueur L le long de z) à la hauteur y sans qu'elle traverse les tôles : tournée de a (rad) à plat. */
  const allonger = (m, L, y, a, penche = 0.12) => {
    const [dx, z0, z1] = place(y, 0.12), hx = Math.abs(Math.sin(a)) * L / 2, hz = Math.cos(a) * L / 2;
    m.position.set((r() - 0.5) * 2 * Math.max(0, dx - hx - 0.05), y, (z0 + z1) / 2 + (r() - 0.5) * Math.max(0, z1 - z0 - 2 * hz));
    m.rotation.set((r() - 0.5) * penche, a, (r() - 0.5) * 0.5); return m;
  };
  if (contenu === 'dechets') {
    for (let i = 0; i < 46; i++) { // blocs de béton cassés, en tas jusqu'à mi-hauteur
      const t = 0.16 + r() * 0.26, b = boite(tas, t, 0.07 + r() * 0.14, t * (0.6 + r() * 0.6), MAT.beton, 0, 0, 0, 0.012);
      poser(b, 0.08 + r() * 0.62, 0.3).rotation.set((r() - 0.5) * 0.9, r() * 3, (r() - 0.5) * 0.9);
    }
    for (let i = 0; i < 18; i++) { const b = boite(tas, 0.24, 0.065, 0.115, brique, 0, 0, 0, 0.006); poser(b, 0.3 + r() * 0.48, 0.25).rotation.set((r() - 0.5) * 1.2, r() * 3, (r() - 0.5) * 0.8); }
    for (let i = 0; i < 6; i++) { const b = boite(tas, 0.5 + r() * 0.3, 0.013, 0.35 + r() * 0.3, platre, 0, 0, 0, 0.002); poser(b, 0.62 + r() * 0.2, 0.5).rotation.set((r() - 0.5) * 0.6, r() * 3, (r() - 0.5) * 0.5); }
    for (let i = 0; i < 6; i++) { // planches et bastaings posés en biais sur le tas, le bout qui dépasse du bord
      const L = 1.5 + r() * 0.5, b = boite(tas, 0.12 + r() * 0.06, 0.035, L, MAT.bois, (r() - 0.5) * 0.8, 0.95 + r() * 0.12, 0.35 + (r() - 0.5) * 0.4, 0.004);
      b.rotation.set(-0.42 - r() * 0.2, (r() - 0.5) * 0.5, (r() - 0.5) * 0.5);
    }
    barre(tas, [-0.38, 0.72, -0.9], [0.3, 0.98, 0.5], 0.11, peinture('#c6632a', { rugosite: 0.7, vernis: 0.05 }), { rond: true, seg: 14 }); // bout de tuyau PVC
  }
  if (contenu === 'bois') { // planches, bastaings, chevrons en vrac et deux palettes cassées
    const clair = peinture('#c9a878', { rugosite: 0.8, vernis: 0 }), fonce = peinture('#8a623c', { rugosite: 0.85, vernis: 0, salete: 0.2 });
    for (let i = 0; i < 90; i++) { const L = 0.7 + r() * 1.5, b = boite(tas, 0.08 + r() * 0.12, 0.022 + r() * 0.05, L, r() < 0.6 ? clair : fonce, 0, 0, 0, 0.003); allonger(b, L, 0.3 + (i / 90) * 0.85, (r() - 0.5) * 0.9); }
    for (const [x, y, z, a] of [[-0.1, 1.2, 0.5, 0.3], [0.1, 1.18, -0.6, -0.5]]) { // palettes
      const pa = groupe(tas, x, y, z, 'palette'); pa.rotation.set(0.25 * a, a, 0.3);
      for (let k = 0; k < 5; k++) boite(pa, 0.1, 0.02, 0.8, clair, -0.5 + k * 0.25, 0.12, 0, 0.002);
      for (const k of [-1, 0, 1]) { boite(pa, 1.2, 0.02, 0.1, fonce, 0, 0, k * 0.35, 0.002); for (const q of [-0.5, 0, 0.5]) boite(pa, 0.14, 0.09, 0.1, fonce, q, 0.06, k * 0.35, 0.002); }
    }
  }
  if (contenu === 'metal') { // ferraille : fers à béton tordus, tôles, tubes, profilés
    const rouille = peinture('#7a4a2c', { rugosite: 0.8, metal: 0.5, vernis: 0 }), tole = peinture('#8a9199', { rugosite: 0.45, metal: 0.8, vernis: 0 });
    for (let i = 0; i < 90; i++) { const L = 0.8 + r() * 1.6; allonger(boite(tas, 0.016 + r() * 0.012, 0.016, L, rouille, 0, 0, 0, 0.007), L, 0.4 + (i / 90) * 0.75, (r() - 0.5) * 0.8, 0.2); } // fers à béton
    for (let i = 0; i < 26; i++) pose(boite(tas, 0.4 + r() * 0.5, 0.004, 0.5 + r() * 0.7, r() < 0.5 ? tole : rouille, 0, 0, 0, 0), 0.6 + r() * 0.55, 0.65, 0.5); // tôles
    for (let i = 0; i < 12; i++) { const L = 0.7 + r() * 1.0; allonger(boite(tas, 0.08, 0.08, L, r() < 0.5 ? tole : rouille, 0, 0, 0, 0.004), L, 0.95 + r() * 0.2, (r() - 0.5) * 0.9); } // profilés
    for (let i = 0; i < 6; i++) { const L = 0.8 + r() * 0.8, t = groupe(tas, 0, 0, 0, 'tube'); cylindre(t, 0.05 + r() * 0.04, L, tole, 'z', 0, 0, 0, { seg: 14 }); allonger(t, L, 1.12 + r() * 0.08, (r() - 0.5) * 0.9); } // tubes
    for (let i = 0; i < 40; i++) { const t = 0.1 + r() * 0.2; pose(boite(tas, t, 0.03 + r() * 0.08, t * (0.5 + r()), r() < 0.5 ? tole : rouille, 0, 0, 0, 0.004), 0.8 + r() * 0.35, 0.4, 1.2); } // chutes
  }
  if (contenu === 'inertes') { // béton cassé, briques, tuiles et cailloux, en tas jusqu'aux deux tiers
    tasBombe(tas, { l: 1.46, L: 2.6, y: 0.72, z: 0.05, h: 0.4, matiere: 'gravier', cailloux: 0, graine: 3 }); // le gros du tas
    for (let i = 0; i < 90; i++) { const t = 0.14 + r() * 0.3; pose(boite(tas, t, 0.07 + r() * 0.16, t * (0.6 + r() * 0.6), MAT.beton, 0, 0, 0, 0.014), 0.8 + r() * 0.3, 0.4); }
    for (let i = 0; i < 30; i++) pose(boite(tas, 0.24, 0.065, 0.115, brique, 0, 0, 0, 0.006), 0.9 + r() * 0.22, 0.45, 1.2);
    const tuile = peinture('#b5603c', { rugosite: 0.85, vernis: 0 });
    for (let i = 0; i < 14; i++) pose(boite(tas, 0.25, 0.018, 0.4, tuile, 0, 0, 0, 0.004), 0.95 + r() * 0.2, 0.5, 0.9);
  }
  if (contenu === 'platre') { // plaques de plâtre cassées, à plat et en biais, avec quelques rails métalliques
    const carton = peinture('#b9b29f', { rugosite: 0.9, vernis: 0 }), rail = peinture('#aeb4ba', { rugosite: 0.4, metal: 0.8, vernis: 0 });
    for (let i = 0; i < 70; i++) pose(boite(tas, 0.4 + r() * 0.6, 0.013, 0.35 + r() * 0.6, r() < 0.75 ? platre : carton, 0, 0, 0, 0.002), 0.45 + (i / 70) * 0.7, 0.68, 0.45);
    for (let i = 0; i < 8; i++) { const L = 0.8 + r() * 0.9; allonger(boite(tas, 0.05, 0.03, L, rail, 0, 0, 0, 0.002), L, 1.1 + r() * 0.1, (r() - 0.5) * 0.8); }
  }
  if (contenu === 'recyclage') { // cartons pliés, films plastiques en boule, bidons
    const carton = peinture('#b08a5a', { rugosite: 0.9, vernis: 0 }), film = peinture('#dfe7ee', { rugosite: 0.3, vernis: 0.5 }), bleu = peinture('#2563a8', { rugosite: 0.45, vernis: 0.3 });
    for (let i = 0; i < 70; i++) pose(boite(tas, 0.4 + r() * 0.6, 0.02 + r() * 0.25, 0.3 + r() * 0.5, carton, 0, 0, 0, 0.008), 0.45 + (i / 70) * 0.65, 0.68, 0.5);
    for (let i = 0; i < 14; i++) pose(sphere(tas, 0.14 + r() * 0.12, film, 0, 0, 0, { ey: 0.7, seg: 10 }), 0.95 + r() * 0.2, 0.5, 0.4);
    for (let i = 0; i < 6; i++) { const t = groupe(tas, 0, 0, 0, 'bidon'); cylindre(t, 0.14, 0.38, bleu, 'z', 0, 0, 0, { seg: 14 }); pose(t, 1.05 + r() * 0.12, 0.55, 0.5); }
  }
  return patiner(g, { hauteur: 1.6, force: 0.75 });
}

export default {
  plan2D: 'nouveau+texte', 
  cle: 'base:Benne à déchets',
  machine: 'Benne multibenne de 7 m³ (benne à chaînes pour camion multibenne), 3,50 × 1,75 m, haute de 1,45 m',
  creer,
};

const B7 = 'Benne multibenne de 7 m³ (benne à chaînes), 3,50 × 1,75 m';
export const variantes = [['Benne de tri – bois', 'BOIS', 'bois', 'bois en vrac et palettes'], ['Benne de tri – métal', 'MÉTAL', 'metal', 'ferraille'], ['Benne de tri – inertes', 'INERTES', 'inertes', 'béton, briques et tuiles'], ['Benne de tri – plâtre', 'PLÂTRE', 'platre', 'plaques de plâtre'], ['Benne recyclage', 'RECYCLAGE', 'recyclage', 'cartons, films plastiques, bidons']]
  .map(([nom, texte, contenu, quoi]) => ({ plan2D: 'nouveau+texte', cle: `base:${nom}`, machine: `${B7} : ${quoi}`, creer: (o = {}) => creer({ ...o, texte, contenu }) }));
