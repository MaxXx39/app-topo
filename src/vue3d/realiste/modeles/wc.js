// WC de chantier (bloc « WC homme / femme », 1,20 × 1,20 m). Modèle réaliste d'après une cabine sanitaire mobile en plastique
// moulé (type Toi Toi, sans logo) : socle-palette avec passages de fourches, parois nervurées, porte à charnières avec verrou
// « libre / occupé », grilles d'aération, toit clair bombé, tuyau d'évent, pictogramme homme / femme sur la porte.
// Porte du côté +z (bas du bloc). Dimensions indicatives, À VALIDER.
import * as THREE from 'three';
import { MAT, peinture, nuancer, autocollant, grilleFentes } from '../matieres.js';
import { groupe, boite, cylindre, tube, coque, sectionY, plaque, patiner } from '../formes.js';

const BLEU_WC = '#2f74b5';

/** Pictogramme homme / femme + « WC » (comme le bloc 2D), dessiné une fois. */
function pictogramme() {
  return autocollant('wc-homme-femme', 256, 256, (g, l, h) => {
    const arrondi = (x, y, w, hh, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + hh, r); g.arcTo(x + w, y + hh, x, y + hh, r); g.arcTo(x, y + hh, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, l, h);
    g.strokeStyle = '#1e293b'; g.lineWidth = 7; arrondi(5, 5, l - 10, h - 10, 22); g.stroke();
    g.fillStyle = '#1e293b'; g.font = 'bold 62px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('WC', l / 2, 46);
    g.fillRect(l / 2 - 2, 84, 4, 150);
    // homme
    g.beginPath(); g.arc(72, 108, 16, 0, 7); g.fill();
    g.beginPath(); g.moveTo(48, 130); g.lineTo(96, 130); g.lineTo(88, 232); g.lineTo(56, 232); g.closePath(); g.fill();
    // femme
    g.fillStyle = '#b4234f';
    g.beginPath(); g.arc(184, 108, 16, 0, 7); g.fill();
    g.beginPath(); g.moveTo(184, 126); g.lineTo(216, 196); g.lineTo(152, 196); g.closePath(); g.fill();
    g.fillRect(170, 196, 9, 38); g.fillRect(189, 196, 9, 38);
  }, { couleur2D: '#ffffff', rugosite: 0.45 });
}

function creer({ couleur = BLEU_WC } = {}) {
  const g = new THREE.Group();
  const P = peinture(couleur, { rugosite: 0.55, vernis: 0.15 }), PF = peinture(nuancer(couleur, 0.82), { rugosite: 0.55, vernis: 0.15 }), PC = peinture(nuancer(couleur, 1.12), { rugosite: 0.5, vernis: 0.15 });
  const TOIT = peinture('#f1f0e8', { rugosite: 0.5, vernis: 0.15, emissif: '#8a887c', force: 0.25 });
  const N = MAT.plastique, L = 1.14, hs = 0.11, H = 2.07; // côté de la cabine, hauteur du socle, haut des parois

  // ---------------------------------------------------------------- socle-palette avec passages de fourches
  const socle = groupe(g, 0, 0, 0, 'socle');
  boite(socle, 1.2, 0.04, 1.2, MAT.plastiqueGris, 0, hs - 0.02, 0, 0.012);
  for (const x of [-0.5, 0, 0.5]) boite(socle, 0.18, hs - 0.04, 1.2, MAT.plastiqueGris, x, (hs - 0.04) / 2, 0, 0.012); // 3 patins
  boite(socle, 1.16, 0.02, 1.16, MAT.plastiqueGris, 0, 0.012, 0, 0.004).userData.plan = false;

  // ---------------------------------------------------------------- parois moulées : montants d'angle, panneaux à nervures
  const corps = groupe(g, 0, hs, 0, 'cabine');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) boite(corps, 0.09, H - hs, 0.09, PF, sx * (L / 2 - 0.045), (H - hs) / 2, sz * (L / 2 - 0.045), 0.03);
  /** Panneau nervuré dans un repère de mur (x le long, dehors vers +z). */
  const panneau = (x, z, rotY, grille = true) => {
    const m = groupe(corps, x, 0, z, 'paroi'); m.rotation.y = rotY;
    const l = L - 0.16, h = H - hs;
    boite(m, l, h - 0.04, 0.03, P, 0, h / 2, 0, 0.01);
    for (const xx of [-0.3, 0, 0.3]) boite(m, 0.16, h - 0.5, 0.022, PC, xx, h / 2 - 0.12, 0.018, 0.012); // nervures en relief
    boite(m, l - 0.04, 0.07, 0.035, PF, 0, 0.1, 0.012, 0.012); // plinthe
    boite(m, l - 0.04, 0.06, 0.035, PF, 0, h - 0.08, 0.012, 0.012); // ceinture haute
    if (grille) plaque(m, 0.62, 0.11, grilleFentes(nuancer(couleur, 0.82), 4), 0, h - 0.2, 0.031);
    return m;
  };
  panneau(0, -(L / 2 - 0.03), Math.PI);
  panneau(L / 2 - 0.03, 0, Math.PI / 2);
  panneau(-(L / 2 - 0.03), 0, -Math.PI / 2);

  // ---------------------------------------------------------------- façade : dormant, porte, charnières, poignée, verrou, pictogramme
  const fa = groupe(corps, 0, 0, L / 2 - 0.03, 'facade');
  const h = H - hs, lp = 0.8, hp = 1.82;
  for (const s of [-1, 1]) boite(fa, (L - 0.16 - lp) / 2 + 0.02, h - 0.04, 0.04, PF, s * (lp / 2 + (L - 0.16 - lp) / 4), h / 2, 0, 0.012); // jambages
  boite(fa, L - 0.16, h - hp - 0.06, 0.04, PF, 0, hp + 0.02 + (h - hp - 0.06) / 2, 0, 0.012); // linteau
  plaque(fa, 0.6, 0.1, grilleFentes(nuancer(couleur, 0.82), 4), 0, h - 0.11, 0.021);
  const porte = groupe(fa, 0, 0.03, 0.018, 'porte');
  boite(porte, lp - 0.02, hp - 0.02, 0.035, P, 0, hp / 2, 0, 0.014);
  boite(porte, lp - 0.2, 0.62, 0.02, PC, 0, 0.45, 0.014, 0.02); // panneau bas en relief
  boite(porte, lp - 0.2, 0.3, 0.02, PC, 0, 1.6, 0.014, 0.02); // panneau haut
  plaque(porte, 0.46, 0.46, pictogramme(), 0, 1.13, 0.019);
  for (const y of [0.25, 0.95, 1.6]) { // charnières (côté gauche)
    cylindre(porte, 0.016, 0.13, N, 'y', -lp / 2 + 0.005, y, 0.03, { seg: 10 });
    boite(porte, 0.09, 0.07, 0.008, N, -lp / 2 + 0.05, y, 0.02, 0.003);
  }
  // poignée en D et verrou tournant « libre (vert) / occupé (rouge) »
  const xp = lp / 2 - 0.09;
  tube(porte, [[xp, 0.86, 0.018], [xp, 0.86, 0.07], [xp, 1.02, 0.07], [xp, 1.02, 0.018]], 0.012, N, { lisse: 0.25, seg: 8 });
  cylindre(porte, 0.04, 0.014, peinture('#f4f4f0', { rugosite: 0.4, vernis: 0.3 }), 'z', xp, 1.13, 0.024, { seg: 20 });
  boite(porte, 0.05, 0.022, 0.006, peinture('#2f9e44', { rugosite: 0.4, vernis: 0.3 }), xp, 1.13, 0.032, 0.002);
  boite(fa, 0.03, 0.09, 0.03, N, lp / 2 + 0.01, 1.16, 0.03, 0.006); // gâche

  // ---------------------------------------------------------------- toit clair bombé (laisse passer le jour), évent
  const toit = groupe(g, 0, 0, 0, 'toit');
  // (sections données de haut en bas : c'est le sens qui met la peau de coque() vers le dehors avec sectionY)
  coque(toit, [sectionY(H + 0.225, 0, 0, 0.4, 0.4, 0.18, 4), sectionY(H + 0.19, 0, 0, 0.78, 0.78, 0.22, 4), sectionY(H + 0.12, 0, 0, 1.06, 1.06, 0.16, 4), sectionY(H + 0.03, 0, 0, 1.19, 1.19, 0.08, 4), sectionY(H - 0.03, 0, 0, 1.19, 1.19, 0.07, 4)], TOIT);
  boite(toit, 0.38, 0.03, 0.38, TOIT, 0, H + 0.215, 0, 0.012); // plat du sommet
  cylindre(g, 0.045, 0.34, peinture('#2a2d31', { rugosite: 0.6, vernis: 0.1 }), 'y', -0.36, H + 0.16, -0.38, { seg: 14 }); // tuyau d'évent
  cylindre(g, 0.06, 0.03, N, 'y', -0.36, H + 0.33, -0.38, { seg: 14 });
  // intérieur sombre (porte fermée : on ne voit rien, mais le toit clair ne doit pas montrer de vide)
  boite(g, L - 0.14, 0.02, L - 0.14, MAT.plastiqueGris, 0, hs + 0.01, 0, 0).userData.plan = false;
  return patiner(g, { hauteur: 0.7, force: 0.4 });
}

export default {
  plan2D: 'bloc', 
  cle: 'base:WC homme / femme',
  machine: 'Cabine WC mobile de chantier en plastique moulé (type Toi Toi), 1,20 × 1,20 m, haute de 2,3 m',
  creer,
};
