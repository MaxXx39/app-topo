// Benne à déchets (bloc « Benne à déchets », 1,75 × 3,50 m). Modèle réaliste d'après une benne multibenne de 7 m³ (benne à
// chaînes, pour camion multibenne) : cuve en tôle aux deux bouts inclinés, côtés un peu évasés, renforts verticaux en U,
// rebord en tube, 4 tourillons de levage, patins, crochets de bennage, quelques gravats et planches au fond, « DÉCHETS »
// au pochoir. Long côté le long de z (comme le bloc). Dimensions indicatives, À VALIDER.
import * as THREE from 'three';
import { MAT, peinture, nuancer, plaqueTexte, suite } from '../matieres.js';
import { groupe, boite, cylindre, barre, profil, face, plaque, patiner } from '../formes.js';

const ORANGE_BENNE = '#f2a20c'; // couleur du bloc 2D (orange Perrin)

function creer({ couleur = ORANGE_BENNE } = {}) {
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
    const t = plaque(c, 1.05, 0.26, plaqueTexte('DÉCHETS', { fond: 'transparent', encre: '#ffffff', l: 512, h: 128, taille: 0.8 }), s * 0.012, 0.72 * k, 0, (s * Math.PI) / 2);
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
  const poser = (m, y, marge) => { const [dx, z0, z1] = place(y, marge); m.position.set((r() - 0.5) * 2 * dx, y, z0 + r() * (z1 - z0)); return m; };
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
  return patiner(g, { hauteur: 1.6, force: 0.75 });
}

export default {
  plan2D: 'nouveau+texte', 
  cle: 'base:Benne à déchets',
  machine: 'Benne multibenne de 7 m³ (benne à chaînes pour camion multibenne), 3,50 × 1,75 m, haute de 1,45 m',
  creer,
};
