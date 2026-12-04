// Silo à ciment (bloc « Silo à ciment », 3,70 × 3,70 m). Modèle réaliste d'après un silo de chantier vertical d'environ
// 22 m³ pour centrale à béton : dalle en béton, 4 pieds écartés sur platines et contreventés, cône de vidange, virole
// soudée de Ø 2,60 m, toit avec garde-corps, filtre dépoussiéreur, trou d'homme, soupape, échelle à crinoline (côté −x),
// tuyau de remplissage avec raccord pompier, vanne et vis à ciment sous le cône, armoire de commande rouge (côté +x).
// Gris clair (pas rouge). Dimensions indicatives, À VALIDER.
import * as THREE from 'three';
import { MAT, peinture, nuancer, plaqueTexte } from '../matieres.js';
import { ajouter, groupe, boite, cylindre, barre, tube, revolution, plaque, patiner } from '../formes.js';

const GRIS_SILO = '#e6e9ec';

function creer({ couleur = GRIS_SILO } = {}) {
  const g = new THREE.Group();
  const P = peinture(couleur, { rugosite: 0.5, vernis: 0.2, salete: 0.05 }), PF = peinture(nuancer(couleur, 0.86), { rugosite: 0.55, vernis: 0.15, salete: 0.08 });
  const G = MAT.galva, N = MAT.chassis;
  const R = 1.3, yd = 0.15, yc = 1.6, yv = 3.55, yh = 6.9; // rayon de la cuve, dessus de la dalle, bas du cône, bas et haut de la virole
  const yt = yh + 0.2; // sommet du toit

  // ---------------------------------------------------------------- dalle en béton et platines des pieds
  const dalle = groupe(g, 0, 0, 0, 'dalle');
  boite(dalle, 3.7, yd, 3.7, MAT.beton, 0, yd / 2, 0, 0.02);
  const pieds = groupe(g, 0, 0, 0, 'pieds');
  const hautPied = yv + 0.5, rp = 0.93; // les pieds montent jusqu'à la virole, où ils sont soudés (à 45°)
  const pied = (sx, sz, y) => { const t = (y - yd) / (yv - yd); return [sx * (1.6 + (rp - 1.6) * Math.min(1, t)), y, sz * (1.6 + (rp - 1.6) * Math.min(1, t))]; };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    boite(pieds, 0.4, 0.03, 0.4, N, sx * 1.6, yd + 0.015, sz * 1.6, 0.004); // platine
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cylindre(pieds, 0.022, 0.03, G, 'y', sx * 1.6 + dx * 0.14, yd + 0.045, sz * 1.6 + dz * 0.14, { seg: 8 }); // écrous d'ancrage
    barre(pieds, pied(sx, sz, yd + 0.02), pied(sx, sz, yv), 0.17, P, { rond: true, seg: 16 });
    barre(pieds, pied(sx, sz, yv - 0.02), [sx * rp, hautPied, sz * rp], 0.17, P, { rond: true, seg: 16 });
    boite(pieds, 0.3, 0.9, 0.03, PF, sx * (rp - 0.03), yv + 0.35, sz * (rp - 0.03), 0.006).rotation.y = (sx * sz * Math.PI) / 4; // gousset soudé à la virole
  }
  // contreventement : une ceinture à mi-hauteur, des croix en dessous
  const ym = 1.95;
  const coins = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  coins.forEach(([ax, az], i) => {
    const [bx, bz] = coins[(i + 1) % 4];
    barre(pieds, pied(ax, az, ym), pied(bx, bz, ym), 0.09, P, { seg: 4 });
    barre(pieds, pied(ax, az, yd + 0.25), pied(bx, bz, ym - 0.08), 0.05, PF, { rond: true, seg: 8 });
    barre(pieds, pied(bx, bz, yd + 0.25), pied(ax, az, ym - 0.08), 0.05, PF, { rond: true, seg: 8 });
  });

  // ---------------------------------------------------------------- cuve : cône, virole, toit, soudures
  const cuve = groupe(g, 0, 0, 0, 'cuve');
  revolution(cuve, [[0.16, yc - 0.12], [0.16, yc], [R, yv], [R, yh], [R - 0.06, yh + 0.06], [0.3, yt], [0, yt]], P, 'y', 0, 0, 0, 56);
  for (const y of [yv, yv + 1.12, yv + 2.24, yh - 0.01]) cylindre(cuve, R + 0.008, y === yv || y > yh - 0.1 ? 0.07 : 0.022, PF, 'y', 0, y, 0, { seg: 56, ouvert: true }); // ceintures et soudures
  for (const [a, y] of [[0.5, yv + 0.56], [2.2, yv + 1.68], [4.1, yv + 2.8]]) boite(cuve, 0.02, 1.1, 0.012, PF, Math.sin(a) * (R + 0.003), y, Math.cos(a) * (R + 0.003), 0.003).rotation.y = a; // soudures verticales
  cylindre(cuve, 0.24, 0.03, PF, 'y', 0, yc - 0.12, 0, { seg: 24 }); // bride du bas du cône
  // inscription (arc de cylindre qui porte le texte), vers l'avant (+z)
  const txt = ajouter(cuve, new THREE.CylinderGeometry(R + 0.012, R + 0.012, 0.36, 24, 1, true, -0.55, 1.1), plaqueTexte('CIMENT', { fond: 'transparent', encre: '#3d4650', l: 512, h: 128, taille: 0.78 }), 0, yv + 1.75, 0);
  txt.userData.plan = false; txt.castShadow = false;
  // fluidisation : boîtiers d'air sur le cône, vibreur
  for (const a of [0.9, 2.5, 4.1, 5.6]) { const r = 0.75, y = yc + ((r - 0.16) / (R - 0.16)) * (yv - yc); boite(cuve, 0.14, 0.1, 0.14, N, Math.sin(a) * (r + 0.06), y - 0.04, Math.cos(a) * (r + 0.06), 0.02); }
  // indicateurs de niveau (haut et bas), sur le côté +x avant
  for (const y of [yv + 0.3, yh - 0.45]) { cylindre(cuve, 0.06, 0.16, N, 'x', 0.92 + 0.07, y, 0.92, { seg: 12 }); boite(cuve, 0.12, 0.12, 0.1, peinture('#2f6fb3', { rugosite: 0.5, vernis: 0.2 }), 1.1, y, 0.92, 0.02); }

  // ---------------------------------------------------------------- toit : trou d'homme, filtre, soupape, garde-corps, anneaux de levage
  const toit = groupe(g, 0, 0, 0, 'toit');
  cylindre(toit, 0.3, 0.12, PF, 'y', 0, yt + 0.04, 0, { seg: 28 }); // trou d'homme (au centre, comme sur le bloc)
  cylindre(toit, 0.33, 0.03, P, 'y', 0, yt + 0.11, 0, { seg: 28 });
  barre(toit, [-0.2, yt + 0.14, 0], [0.2, yt + 0.14, 0], 0.03, N, { rond: true, seg: 8 });
  const filtre = groupe(g, -0.58, 0, -0.7, 'filtre'); // filtre dépoussiéreur (boîte sombre du bloc)
  const SOMBRE = peinture('#4a5560', { rugosite: 0.5, vernis: 0.2 });
  cylindre(filtre, 0.2, 0.14, PF, 'y', 0, yh + 0.12, 0, { seg: 20 });
  cylindre(filtre, 0.27, 0.85, SOMBRE, 'y', 0, yh + 0.6, 0, { seg: 28 });
  cylindre(filtre, 0.29, 0.05, N, 'y', 0, yh + 1.04, 0, { seg: 28 });
  cylindre(filtre, 0.28, 0.04, N, 'y', 0, yh + 0.22, 0, { seg: 28 });
  boite(filtre, 0.16, 0.2, 0.12, N, 0.27, yh + 0.75, 0, 0.02); // secoueur / électrovanne
  cylindre(toit, 0.09, 0.22, G, 'y', 0.75, yh + 0.2, -0.45, { seg: 14 }); // soupape de sécurité
  cylindre(toit, 0.13, 0.04, G, 'y', 0.75, yh + 0.32, -0.45, { seg: 14 });
  // garde-corps : poteaux, lisse haute, sous-lisse, plinthe ; ouvert devant l'échelle (côté −x)
  const rg = R - 0.05, a0 = -Math.PI / 2 + 0.3, a1 = (3 * Math.PI) / 2 - 0.3; // angle 0 = +z ; l'ouverture est à −x (angle −π/2)
  const arc = (y, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [Math.sin(a) * rg, y, Math.cos(a) * rg]; });
  const garde = groupe(g, 0, 0, 0, 'garde-corps');
  tube(garde, arc(yh + 1.1), 0.021, G, { lisse: 0.5, seg: 8, pas: 0.12 });
  tube(garde, arc(yh + 0.6), 0.017, G, { lisse: 0.5, seg: 8, pas: 0.12 });
  for (let i = 0; i <= 10; i++) { const a = a0 + ((a1 - a0) * i) / 10; cylindre(garde, 0.02, 1.08, G, 'y', Math.sin(a) * rg, yh + 0.56, Math.cos(a) * rg, { seg: 8 }); }
  const plinthe = ajouter(garde, new THREE.CylinderGeometry(rg, rg, 0.14, 48, 1, true, a0, a1 - a0), peinture('#b9bfc4', { rugosite: 0.5, metal: 0.6 }), 0, yh + 0.1, 0);
  plinthe.material.side = THREE.DoubleSide;
  for (const a of [0.8, 2.35, 3.95, 5.5]) { // anneaux de levage
    const o = groupe(toit, Math.sin(a) * 0.95, yh + 0.1, Math.cos(a) * 0.95); o.rotation.y = a;
    tube(o, [[0, 0, -0.08], [0, 0.12, -0.05], [0, 0.12, 0.05], [0, 0, 0.08]], 0.016, N, { lisse: 0.4, seg: 6, pas: 0.03 });
  }

  // ---------------------------------------------------------------- échelle à crinoline (côté −x, comme sur le bloc)
  const ech = groupe(g, 0, 0, 0, 'echelle');
  const xe = -(R + 0.13), ze = 0.21, ybas = 0.55, yhaut = yh + 1.15;
  for (const s of [-1, 1]) boite(ech, 0.05, yhaut - ybas, 0.025, G, xe, (ybas + yhaut) / 2, s * ze, 0.006);
  for (let y = ybas + 0.2; y < yh + 0.1; y += 0.28) cylindre(ech, 0.012, 2 * ze, G, 'z', xe, y, 0, { seg: 6 });
  for (const y of [yv + 0.3, yv + 1.5, yv + 2.7, yh - 0.1]) for (const s of [-1, 1]) barre(ech, [xe, y, s * ze], [-R + 0.02, y, s * ze], 0.03, G); // pattes sur la virole
  for (const s of [-1, 1]) barre(ech, [xe, 1.2, s * ze], [-1.1, 1.95, s * 0.5], 0.03, G); // appui du bas sur la ceinture des pieds
  // crinoline : arceaux et 5 fers plats, à partir de 2,5 m
  const yc0 = 2.5, yc1 = yh + 1.1;
  const demi = [[0, 0.21], [0.1, 0.32], [0.3, 0.33], [0.43, 0.2]]; // un demi-arceau vu de dessus : [vers le dehors, de côté]
  const arceau = (y) => [...demi.map(([d, c]) => [xe - d, y, -c]), [xe - 0.47, y, 0], ...demi.slice().reverse().map(([d, c]) => [xe - d, y, c])];
  for (let i = 0; i <= 7; i++) tube(ech, arceau(yc0 + ((yc1 - yc0) * i) / 7), 0.011, G, { lisse: 0.5, seg: 6, pas: 0.05 });
  for (const k of [2, 3, 4, 5, 6]) barre(ech, arceau(yc0)[k], arceau(yc1)[k], 0.03, G, { section: [0.03, 0.006] });

  // ---------------------------------------------------------------- remplissage : tuyau de la cuve au raccord, à hauteur d'homme
  const tuyaux = groupe(g, 0, 0, 0, 'tuyaux');
  const at = -0.55, rt = R + 0.1, xt = Math.sin(at) * rt, zt = Math.cos(at) * rt; // sur l'avant gauche de la cuve
  tube(tuyaux, [[xt * 1.25, 1.15, zt * 1.25], [xt * 1.12, 1.35, zt * 1.12], [xt, 1.9, zt], [xt, yh - 0.1, zt], [xt, yh + 0.22, zt], [xt * 0.86, yh + 0.42, zt * 0.86], [xt * 0.5, yh + 0.44, zt * 0.5], [xt * 0.42, yh + 0.2, zt * 0.42]], 0.052, G, { lisse: 0.3, seg: 12, pas: 0.08 });
  for (const y of [2.4, yv + 0.5, yv + 1.7, yv + 2.9]) { // colliers
    const k = y < yv ? 1 : 1; cylindre(tuyaux, 0.062, 0.05, N, 'y', xt * k, y, zt * k, { seg: 12 });
    if (y > yv) barre(tuyaux, [xt, y, zt], [Math.sin(at) * R, y, Math.cos(at) * R], 0.03, N);
  }
  const rac = groupe(tuyaux, xt * 1.27, 1.12, zt * 1.27); rac.rotation.y = at; rac.rotation.x = 0; // raccord pompier, avec son bouchon
  cylindre(rac, 0.075, 0.07, MAT.alu, 'z', 0, -0.015, 0.02, { seg: 16 }).rotation.x = Math.PI / 2 - 0.9;
  barre(tuyaux, [xt * 1.1, 1.4, zt * 1.1], [xt * 0.86, 1.95, zt * 0.86], 0.03, N); // patte du bas

  // ---------------------------------------------------------------- vidange : vanne papillon, vis à ciment inclinée avec son moteur
  const vid = groupe(g, 0, 0, 0, 'vidange');
  cylindre(vid, 0.2, 0.06, N, 'y', 0, yc - 0.17, 0, { seg: 20 }); // vanne papillon
  boite(vid, 0.12, 0.1, 0.3, peinture('#2f6fb3', { rugosite: 0.5, vernis: 0.2 }), 0.26, yc - 0.17, 0, 0.02); // vérin de la vanne
  cylindre(vid, 0.15, 0.2, MAT.caoutchouc, 'y', 0, yc - 0.3, 0, { seg: 20 }); // manchette souple
  const v0 = [0, 1.14, -0.42], v1 = [0, 2.5, 1.62]; // vis : du dessous du cône vers l'avant, en montant
  barre(vid, v0, v1, 0.23, PF, { rond: true, seg: 20 });
  boite(vid, 0.34, 0.24, 0.34, PF, 0, yc - 0.44, 0, 0.03); // trémie d'entrée de la vis
  const dv = new THREE.Vector3(v1[0] - v0[0], v1[1] - v0[1], v1[2] - v0[2]).normalize();
  const sur = (t) => [v0[0] + dv.x * t, v0[1] + dv.y * t, v0[2] + dv.z * t];
  for (const t of [0.02, 0.85, 1.65, 2.42]) barre(vid, sur(t), sur(t + 0.03), 0.32, N, { rond: true, seg: 20 }); // brides
  barre(vid, sur(-0.42), sur(0), 0.2, peinture('#2f6fb3', { rugosite: 0.45, vernis: 0.3 }), { rond: true, seg: 16 }); // motoréducteur
  barre(vid, sur(-0.5), sur(-0.42), 0.24, N, { rond: true, seg: 16 });
  cylindre(vid, 0.1, 0.34, PF, 'y', 0, v1[1] - 0.24, v1[2] - 0.08, { seg: 16 }); // goulotte de sortie
  cylindre(vid, 0.11, 0.3, MAT.caoutchouc, 'y', 0, v1[1] - 0.52, v1[2] - 0.08, { seg: 16 });
  barre(vid, sur(1.5), [0, yv - 0.55, 0.9], 0.04, N); // suspente de la vis
  barre(vid, [0, yd, -0.42], sur(0.1), 0.06, N); // béquille

  // ---------------------------------------------------------------- armoire de commande rouge (côté +x), sur ses deux potelets
  const arm = groupe(g, 1.42, 0, 0, 'armoire');
  const ROUGE = peinture('#c0392b', { rugosite: 0.45, vernis: 0.3 });
  for (const s of [-1, 1]) boite(arm, 0.05, 1.5, 0.05, G, -0.06, yd + 0.75, s * 0.22, 0.006);
  boite(arm, 0.24, 0.75, 0.58, ROUGE, 0.06, 1.4, 0, 0.015);
  boite(arm, 0.012, 0.69, 0.52, peinture(nuancer('#c0392b', 0.9), { rugosite: 0.45, vernis: 0.3 }), 0.185, 1.4, 0, 0.004); // porte
  boite(arm, 0.3, 0.02, 0.64, ROUGE, 0.07, 1.79, 0, 0.004); // casquette
  cylindre(arm, 0.028, 0.03, peinture('#d21f1f', { rugosite: 0.4, vernis: 0.4 }), 'x', 0.2, 1.3, 0.14, { seg: 14 }); // arrêt d'urgence
  cylindre(arm, 0.04, 0.012, peinture('#f2c400', { rugosite: 0.5 }), 'x', 0.193, 1.3, 0.14, { seg: 14 });
  cylindre(arm, 0.018, 0.02, peinture('#2f9e44', { rugosite: 0.4, vernis: 0.4, emissif: '#2f9e44', force: 0.3 }), 'x', 0.2, 1.55, -0.12, { seg: 10 });
  cylindre(arm, 0.018, 0.02, peinture('#e8e8e8', { rugosite: 0.4, vernis: 0.4 }), 'x', 0.2, 1.55, 0, { seg: 10 });
  cylindre(arm, 0.018, 0.02, peinture('#d21f1f', { rugosite: 0.4, vernis: 0.4 }), 'x', 0.2, 1.55, 0.12, { seg: 10 });
  boite(arm, 0.02, 0.1, 0.03, N, 0.2, 1.4, -0.2, 0.004); // serrure
  tube(arm, [[0, 1.05, 0.1], [-0.1, 0.6, 0.1], [-0.3, 0.2, 0.05], [-0.8, yd + 0.03, -0.1], [-1.3, yd + 0.03, -0.3]], 0.018, MAT.caoutchouc, { lisse: 0.4, seg: 6 }); // câble vers la vis

  return patiner(g, { hauteur: 2.2, force: 0.4 });
}

export default {
  plan2D: 'nouveau', 
  cle: 'base:Silo à ciment',
  machine: 'Silo à ciment vertical de chantier d\'environ 22 m³ (Ø 2,60 m, haut de 7 m, 8 m avec le garde-corps), sur dalle de 3,70 m',
  creer,
};
