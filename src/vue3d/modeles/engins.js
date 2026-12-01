// Modèles 3D des engins et véhicules de Plans de chantier (0.380.0, demande du 01.12 : plus réalistes, fiches 2D / 3D à
// valider). Une entrée par clé de symbole : { creer() → THREE.Group } dans le repère des outils (outils3d.js : x = x du
// symbole, y = hauteur, z = −y du symbole). Même encombrement vu de dessus que le bloc 2D ; les formes et les proportions
// suivent des machines courantes (pelle 20 t, mini-pelle 5 t, pelle sur pneus, chargeuse compacte, dumper de chantier,
// camion 8 × 4, malaxeur, compacteur tandem) : dessins indicatifs, À VALIDER par l'utilisateur.
import * as THREE from 'three';
import { peinture, M, ajouter, boite, cylindre, barre, profil, vitre, roue, chenille, verin, gyrophare, retroviseur, plaqueTexte, godet } from './outils3d.js';

/** Jaune Perrin (jaune à peine orangé) : couleur de base des engins au départ ; un bloc peut en avoir une autre (couleurBase). */
export { COULEUR_PERRIN } from '../../topo/couleur-perrin.js';
import { COULEUR_PERRIN } from '../../topo/couleur-perrin.js';
let BASE = COULEUR_PERRIN; // couleur de base du modèle en cours de fabrication (voir avecCouleur)
const assombrir = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
const JAUNE = () => peinture(BASE, { rugosite: 0.42, vernis: 0.2 });
const JAUNE_SOMBRE = () => peinture(assombrir(BASE, 0.85), { rugosite: 0.45, vernis: 0.3 });
const GRIS_ENGIN = () => peinture('#33373c', { rugosite: 0.55, vernis: 0.2 });
const BLANC_CAB = () => peinture('#f1f2f0', { rugosite: 0.3, vernis: 0.6 });

/** Cabine d'engin vitrée (montants noirs, toit, vitres sur 4 côtés). l × h × p, bas à y0, centre (x, z). */
function cabineEngin(parent, l, h, p, x, y0, z, { couleur = JAUNE(), avantArrondi = true } = {}) {
  const g = new THREE.Group();
  g.position.set(x, y0, z);
  parent.add(g);
  const ep = 0.07;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) boite(g, ep, h, ep, M.noir, sx * (l / 2 - ep / 2), h / 2, sz * (p / 2 - ep / 2), 0.015);
  boite(g, l + 0.04, 0.09, p + 0.06, couleur, 0, h + 0.03, avantArrondi ? 0.02 : 0, 0.04); // toit
  boite(g, l, 0.45, p, couleur, 0, 0.22, 0, 0.03); // bas de caisse
  vitre(g, l - 0.1, h - 0.55, 0, 0.45 + (h - 0.55) / 2, p / 2 - 0.01, 'z+', 0.08);
  vitre(g, l - 0.1, h - 0.55, 0, 0.45 + (h - 0.55) / 2, -p / 2 + 0.01, 'z-');
  for (const s of [-1, 1]) vitre(g, p - 0.1, h - 0.55, s * (l / 2 - 0.01), 0.45 + (h - 0.55) / 2, 0, s > 0 ? 'x+' : 'x-');
  boite(g, 0.03, 0.03, 0.18, M.chrome, l / 2 + 0.01, 0.95, -p * 0.2, 0.01); // poignée
  barre(g, [0, h - 0.12, p / 2 + 0.03], [0.28, 0.55, p / 2 + 0.05], 0.015, M.noir, true); // essuie-glace
  boite(g, l * 0.7, 0.06, 0.08, M.phare, 0, h + 0.1, p / 2 - 0.05, 0.02); // phares de travail
  return g;
}

// ------------------------------------------------------------------ Pelle sur chenilles 20 t (symbole 2,50 × 8,12 m)
// Bras vers −y du symbole (+z) ; châssis inférieur centré à y = +1,95. Proportions d'une 20 t courante : chenilles de
// 4,1 m, voie 2,5 m (patins 0,6 m), tourelle 2,5 m, cabine 2,95 m de haut, flèche 5,7 m, balancier 2,9 m.
function pelle({ echelle = 1, chenillesSouples = false, lame = false, longueurChenille = 4.1, voie = 2.5, patin = 0.6, pivotZ = -1.95, poseBras = 'creuse', porteur = 'chenilles', texte = '20' } = {}) {
  const g = new THREE.Group(), J = JAUNE(), G = GRIS_ENGIN();
  const bas = new THREE.Group(); bas.position.z = pivotZ; g.add(bas);
  let hautTourelle = 1.03;
  if (porteur === 'pneus') {
    // porteur de pelle sur pneus : châssis-caisson, 2 essieux à roues jumelées, lame d'un côté, stabilisateurs de l'autre
    hautTourelle = 1.45;
    boite(bas, 1.15, 0.62, 3.4, G, 0, 0.98, 0, 0.08);
    for (const z of [-1.15, 1.15]) { boite(bas, 2.2, 0.28, 0.42, G, 0, 0.55, z, 0.05); for (const sx of [-1, 1]) roue(bas, 0.5, 0.29, sx * 0.93, z, { crampons: 'chantier', jumelee: true, cote: sx }); }
    for (const sx of [-1, 1]) for (const z of [-1.15, 1.15]) boite(bas, 0.66, 0.06, 1.15, G, sx * 0.93, 1.06, z, 0.02); // garde-boue
    boite(bas, voie + 0.05, 0.5, 0.16, J, 0, 0.35, 2.05, 0.03); // lame avant (côté bras)
    for (const sx of [-0.55, 0.55]) barre(bas, [sx, 0.55, 2.0], [sx * 0.7, 0.85, 1.45], 0.13, J);
    for (const sx of [-1, 1]) { barre(bas, [sx * 0.5, 0.95, -1.75], [sx * 1.1, 0.12, -2.05], 0.16, J); boite(bas, 0.42, 0.06, 0.42, M.acierSombre, sx * 1.12, 0.03, -2.08, 0.02); verin(bas, [sx * 0.35, 1.15, -1.6], [sx * 0.95, 0.45, -1.95], 0.05); } // stabilisateurs
    for (let i = 0; i < 3; i++) boite(bas, 0.5, 0.04, 0.2, M.acierSombre, 0.75, 0.5 + i * 0.3, -0.3, 0.01); // marchepieds
    cylindre(bas, 0.72, 0.2, M.noir, 'y', 0, 1.36, 0, 32);
  } else {
    for (const s2 of [-1, 1]) chenille(bas, s2 * (voie / 2 - patin / 2), longueurChenille - 0.8, 0.36, patin, { souple: chenillesSouples });
    boite(bas, voie - 2 * patin + 0.1, 0.45, 1.6, G, 0, 0.62, 0, 0.06); // châssis central
    cylindre(bas, 0.72, 0.22, M.noir, 'y', 0, 0.92, 0, 32); // couronne d'orientation
  }
  if (lame && porteur !== 'pneus') { // lame de remblayage devant (côté bras)
    boite(bas, voie + 0.05, 0.42, 0.14, J, 0, 0.3, longueurChenille / 2 + 0.25, 0.03);
    for (const s2 of [-0.5, 0.5]) barre(bas, [s2 * voie * 0.6, 0.45, longueurChenille / 2 + 0.2], [s2 * voie * 0.35, 0.6, longueurChenille / 2 - 0.4], 0.12, J);
  }
  const haut = new THREE.Group(); haut.position.set(0, hautTourelle, pivotZ); g.add(haut);
  // plateforme, capot moteur, contrepoids arrondi
  boite(haut, voie, 0.18, 3.0, G, 0, 0.09, -0.25, 0.03);
  profil(haut, [[-1.75, 0.18], [0.35, 0.18], [0.35, 1.05], [-0.6, 1.12], [-1.55, 1.08], [-1.85, 0.85]], voie - 0.15, J, -0.02, 0.06); // capot
  { // contrepoids : forme arrondie vue de dessus, extrudée vers le haut
    const f = new THREE.Shape(); const w = voie / 2;
    f.moveTo(-w, 0); f.lineTo(w, 0); f.lineTo(w, -0.45); f.quadraticCurveTo(w * 0.95, -1.05, 0, -1.12); f.quadraticCurveTo(-w * 0.95, -1.05, -w, -0.45); f.closePath();
    const geo = new THREE.ExtrudeGeometry(f, { depth: 0.85, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3 }); geo.rotateX(Math.PI / 2);
    const cp = ajouter(haut, geo, G, 0, 1.06, -1.55);
    void cp;
    plaqueTexte(haut, texte, 0.4, 0.22, voie / 2 + 0.03, 0.75, -1.9, Math.PI / 2, { fond: '#33373c', encre: BASE });
  }
  for (let i = 0; i < 7; i++) boite(haut, 0.75, 0.02, 0.05, M.noir, -0.55, 1.13, -0.95 + i * 0.12, 0.005); // grille du capot
  cylindre(haut, 0.06, 0.45, M.acier, 'y', -0.85, 1.35, -0.55, 12); // échappement
  for (let i = 0; i < 4; i++) barre(haut, [-voie / 2 + 0.04, 1.12, -1.3 + i * 0.45], [-voie / 2 + 0.04, 1.4, -1.3 + i * 0.45], 0.03, J, true);
  barre(haut, [-voie / 2 + 0.04, 1.4, -1.3], [-voie / 2 + 0.04, 1.4, 0.05], 0.035, J, true); // main courante
  // cabine à gauche devant (vue du conducteur : flèche à sa droite) : à x > 0 comme le bloc 2D
  cabineEngin(haut, 0.98, 1.62, 1.55, voie / 2 - 0.55, 0.18, 0.55);
  retroviseur(haut, voie / 2 - 0.05, 1.55, 1.25, 1);
  gyrophare(haut, voie / 2 - 0.55, 1.95, 0.25);
  // bras
  const pied = new THREE.Group(); pied.position.set(-0.12, 0.55, 0.55); haut.add(pied);
  const fl = new THREE.Group(); pied.add(fl);
  const angles = poseBras === 'creuse' ? [-0.62, 1.95, -1.0] : [-0.15, 1.75, -0.4];
  fl.rotation.x = angles[0];
  profil(fl, [[0, -0.32], [2.6, -0.48], [5.55, -0.3], [5.7, 0.18], [5.4, 0.32], [2.8, 0.52], [0, 0.32]], 0.52, J, 0, 0.05); // flèche coudée
  for (let i = 0; i < 2; i++) barre(fl, [0.29, 0.1, 0.5 + i * 0.1], [0.29, 0.25, 5.0], 0.035, M.noir, true); // flexibles
  boite(fl, 0.34, 0.12, 0.2, M.phare, 0, 0.42, 1.6, 0.02);
  const coude = new THREE.Group(); coude.position.set(0, 0, 5.6); fl.add(coude);
  const ba = new THREE.Group(); coude.add(ba); ba.rotation.x = angles[1];
  profil(ba, [[-0.35, -0.2], [2.95, -0.16], [3.0, 0.14], [0.2, 0.28], [-0.4, 0.25]], 0.42, J, 0, 0.04); // balancier
  const go = new THREE.Group(); go.position.set(0, 0, 2.95); ba.add(go); go.rotation.x = angles[2];
  { // godet : coque en U + dents
    const s = new THREE.Shape(); s.moveTo(0, 0.1); s.absarc(0.05, -0.45, 0.55, Math.PI * 0.52, -Math.PI * 0.62, true); s.lineTo(-0.2, -0.95); s.lineTo(-0.15, 0.05); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: 1.0, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02 }); geo.translate(0, 0, -0.5); geo.rotateY(-Math.PI / 2);
    ajouter(go, geo, peinture('#3d4247', { rugosite: 0.6, metal: 0.4, vernis: 0 }));
    for (let i = 0; i < 5; i++) { const d = ajouter(go, new THREE.ConeGeometry(0.045, 0.2, 6), M.acier, -0.4 + i * 0.2, -1.0, 0.27); d.rotation.x = Math.PI * 0.9; }
  }
  // vérins : 2 de flèche, 1 de balancier, 1 de godet
  const pt = (grp, v) => grp.localToWorld(new THREE.Vector3(...v)).toArray();
  g.updateMatrixWorld(true);
  const versHaut = (v) => haut.worldToLocal(new THREE.Vector3(...v)).toArray();
  for (const s of [-0.32, 0.32]) verin(haut, [-0.12 + s, 0.35, 1.0], versHaut(pt(fl, [s, -0.45, 2.6])), 0.075);
  verin(fl, [0, 0.6, 2.4], [0, 0.42, 5.95], 0.075);
  verin(ba, [0, 0.38, 0.3], [0, 0.3, 2.75], 0.06);
  g.scale.setScalar(echelle);
  return g;
}

// ------------------------------------------------------------------ Mini-pelle 5 t (symbole 2,00 × 4,86 m, bras vers −y = +z)
// D'après une 5 t courante : chenilles caoutchouc (voie 1,95 m), tourelle compacte à rayon court (arrière arrondi au seul
// contrepoids), capot moteur à droite, cabine fermée à gauche, chape d'orientation de flèche, lame de remblai devant.
function minipelle() {
  const g = new THREE.Group(), J = JAUNE(), G = GRIS_ENGIN();
  const bas = new THREE.Group(); bas.position.z = -1.1; g.add(bas);
  for (const sx of [-1, 1]) chenille(bas, sx * 0.79, 1.6, 0.25, 0.4, { souple: true, couleurChassis: J });
  boite(bas, 1.1, 0.34, 1.3, J, 0, 0.47, 0, 0.06);
  boite(bas, 1.98, 0.38, 0.12, J, 0, 0.27, 1.5, 0.03); // lame
  boite(bas, 1.98, 0.06, 0.18, M.acier, 0, 0.05, 1.53, 0.01);
  for (const sx of [-0.45, 0.45]) boite(bas, 0.12, 0.22, 0.7, J, sx, 0.45, 1.15, 0.03);
  verin(bas, [0, 0.55, 0.55], [0, 0.42, 1.35], 0.05);
  cylindre(bas, 0.5, 0.14, M.noir, 'y', 0, 0.68, 0, 28);
  const haut = new THREE.Group(); haut.position.set(0, 0.75, -1.1); g.add(haut);
  { // tourelle vue de dessus : avant droit, côtés droits, arrière en arc (rayon court), extrudée vers le haut
    const f = new THREE.Shape(), w = 0.97;
    f.moveTo(-w, 0.75); f.lineTo(w, 0.75); f.lineTo(w, -0.25); f.absarc(0, -0.25, w, 0, -Math.PI, true); f.lineTo(-w, 0.75);
    const geo = new THREE.ExtrudeGeometry(f, { depth: 0.12, bevelEnabled: false, curveSegments: 24 }); geo.rotateX(Math.PI / 2);
    ajouter(haut, geo, G, 0, 0.12, 0);
    const c = new THREE.Shape(); c.moveTo(-w, -0.25); c.lineTo(w, -0.25); c.absarc(0, -0.25, w, 0, -Math.PI, true);
    const gc = new THREE.ExtrudeGeometry(c, { depth: 0.62, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 24 }); gc.rotateX(Math.PI / 2);
    ajouter(haut, gc, G, 0, 0.78, 0); // contrepoids
  }
  profil(haut, [[-0.9, 0.12], [0.62, 0.12], [0.62, 0.62], [0.45, 0.92], [-0.75, 0.98], [-0.95, 0.75]], 0.78, J, -0.55, 0.06); // capot moteur (droite)
  for (let i = 0; i < 5; i++) boite(haut, 0.5, 0.02, 0.04, M.noir, -0.55, 0.99, -0.55 + i * 0.11, 0.005);
  cylindre(haut, 0.04, 0.3, M.acier, 'y', -0.85, 1.1, -0.65, 10);
  const cab = cabineEngin(haut, 1.0, 1.42, 1.25, 0.42, 0.12, 0.05);
  void cab;
  gyrophare(haut, 0.42, 1.68, -0.35);
  retroviseur(haut, 0.92, 1.25, 0.6, 1);
  // chape d'orientation + bras
  boite(haut, 0.45, 0.5, 0.35, J, -0.3, 0.4, 0.85, 0.05);
  const pied = new THREE.Group(); pied.position.set(-0.3, 0.6, 1.0); haut.add(pied);
  const fl = new THREE.Group(); pied.add(fl); fl.rotation.x = -0.7;
  profil(fl, [[0, -0.15], [1.35, -0.25], [2.4, -0.17], [2.5, 0.1], [2.3, 0.2], [1.25, 0.27], [0, 0.17]], 0.3, J, 0, 0.03);
  for (let i = 0; i < 2; i++) barre(fl, [0.17, 0.05, 0.3 + i * 0.08], [0.17, 0.15, 2.3], 0.025, M.noir, true);
  const ba = new THREE.Group(); ba.position.set(0, 0, 2.45); fl.add(ba); ba.rotation.x = 2.0;
  profil(ba, [[-0.22, -0.11], [1.45, -0.08], [1.5, 0.08], [0.1, 0.17], [-0.25, 0.14]], 0.24, J, 0, 0.03);
  const go = new THREE.Group(); go.position.set(0, 0, 1.47); ba.add(go); go.rotation.x = -1.0;
  { const gd = godet(go, 0.6, 0.5, 0.45, peinture('#3d4247', { metal: 0.4, vernis: 0 }), { dents: 4 }); gd.rotation.x = Math.PI * 0.55; gd.position.set(0, 0.05, -0.1); }
  verin(fl, [0, 0.32, 0.45], [0, 0.24, 2.55], 0.045);
  verin(haut, [-0.3, 0.35, 1.05], [-0.3, 1.05, 1.75], 0.055);
  verin(ba, [0, 0.2, 0.15], [0, 0.17, 1.3], 0.04);
  return g;
}

// ------------------------------------------------------------------ Pelle sur pneus (symbole 8,50 × 2,59 m, bras vers −x)
// Même tourelle moderne que la pelle sur chenilles, sur un porteur à pneus (2 essieux, roues jumelées, lame, stabilisateurs).
function pellePneus() {
  const g = new THREE.Group();
  const m = pelle({ porteur: 'pneus', pivotZ: -1.6, voie: 2.5, poseBras: 'creuse', texte: '15' });
  m.scale.setScalar(0.9);
  m.rotation.y = -Math.PI / 2; // le bras (+z du modèle) part vers −x, comme le bloc 2D
  g.add(m);
  return g;
}
// ------------------------------------------------------------------ Chargeuse compacte articulée (symbole 6,35 × 1,88 m, godet vers +x)
function chargeuse() {
  const g = new THREE.Group(), J = JAUNE(), G = GRIS_ENGIN();
  const e = new THREE.Group(); e.rotation.y = Math.PI / 2; g.add(e); // l'avant du modèle (+z) vers +x
  const R = 0.62, larg = 1.88;
  // arrière (moteur + cabine) : z de −3.1 à −0.2 ; avant (bras + godet) : z de −0.2 à +3.17
  for (const z of [-1.55, 1.05]) for (const s of [-1, 1]) roue(e, R, 0.42, s * (larg / 2 - 0.21), z, { crampons: 'chantier', cote: s });
  profil(e, [[-3.1, 0.55], [-0.35, 0.55], [-0.35, 1.25], [-2.4, 1.38], [-3.05, 1.25]], larg - 0.5, J, 0, 0.08); // capot moteur
  boite(e, larg - 0.45, 0.5, 0.25, G, 0, 0.9, -3.05, 0.06); // contrepoids arrière
  for (let i = 0; i < 6; i++) boite(e, 0.9, 0.02, 0.05, M.noir, 0, 1.39, -2.6 + i * 0.12, 0.005);
  cylindre(e, 0.05, 0.4, M.acier, 'y', -0.4, 1.6, -2.4, 10);
  for (const s of [-1, 1]) boite(e, 0.46, 0.08, 1.2, G, s * (larg / 2 - 0.21), R * 2 + 0.06, -1.55, 0.03); // garde-boue
  cabineEngin(e, 1.05, 1.5, 1.2, 0, 1.15, -0.95);
  gyrophare(e, 0, 2.75, -1.3);
  for (const s of [-1, 1]) boite(e, 0.1, 0.08, 0.1, M.feuRouge, s * 0.65, 1.2, -3.18, 0.02);
  // articulation et avant
  cylindre(e, 0.16, 0.5, G, 'y', 0, 0.8, -0.2, 16);
  boite(e, 0.65, 0.55, 1.7, J, 0, 0.82, 0.75, 0.06);
  for (const s of [-1, 1]) boite(e, 0.46, 0.08, 1.0, G, s * (larg / 2 - 0.21), R * 2 + 0.06, 1.05, 0.03);
  // bras de levage (2) + godet
  for (const s of [-1, 1]) profil(e, [[0.1, 1.25], [0.6, 1.45], [2.45, 0.75], [2.55, 0.55], [2.35, 0.5], [0.5, 1.15]], 0.16, J, s * 0.42, 0.02);
  verin(e, [0, 0.85, 0.3], [0, 1.25, 1.9], 0.07);
  { const gd = godet(e, larg, 0.95, 0.85, peinture('#3d4247', { metal: 0.45, vernis: 0 })); gd.position.set(0, 0.06, 2.2); }
  for (const s of [-1, 1]) boite(e, 0.16, 0.08, 0.06, M.phare, s * 0.5, 2.55, -0.35, 0.02);
  return g;
}

// ------------------------------------------------------------------ Dumper de chantier 6 t (symbole 2,06 × 4,27 m, benne vers −y = +z)
// D'après un dumper 6 t à benne frontale courant : 4 grosses roues égales, châssis articulé au milieu, benne haute à l'avant
// (bord avant plus bas), poste de conduite à l'arrière au-dessus du moteur, arceau de sécurité 2 montants, capot incliné.
function dumper({ plein = true } = {}) {
  const g = new THREE.Group(), J = JAUNE(), G = GRIS_ENGIN(), R = 0.66, voie = 1.54;
  // avant : roues, châssis, benne
  for (const sx of [-1, 1]) { roue(g, R, 0.5, sx * voie / 2, 1.2, { crampons: 'chantier', cote: sx }); roue(g, R, 0.5, sx * voie / 2, -1.25, { crampons: 'chantier', cote: sx }); }
  boite(g, 0.95, 0.42, 1.7, G, 0, 0.82, 0.95, 0.06);
  boite(g, 0.55, 0.45, 0.5, G, 0, 0.82, -0.05, 0.06); // articulation
  boite(g, 1.05, 0.5, 1.9, G, 0, 0.88, -1.15, 0.06);
  const benne = new THREE.Group(); benne.position.set(0, 1.12, 1.15); g.add(benne);
  { // benne : fond incliné, côtés en trapèze, bord avant plus bas, rebord renforcé
    const prof = [[-1.0, 0.05], [0.65, 0.0], [1.08, 0.55], [1.02, 0.72], [-0.9, 1.25], [-1.1, 1.2]];
    profil(benne, prof, 2.05, J, 0, 0.05);
    boite(benne, 2.1, 0.08, 0.1, JAUNE_SOMBRE(), 0, 0.72, 1.05, 0.02);
    for (const sx of [-1, 1]) boite(benne, 0.05, 0.12, 1.9, JAUNE_SOMBRE(), sx * 1.03, 0.95, -0.15, 0.01);
    verin(g, [0, 0.95, 0.35], [0, 1.5, 0.75], 0.07);
    if (plein) { const gr = peinture('#8a7d6e', { rugosite: 1, metal: 0, vernis: 0 }); for (let i = 0; i < 8; i++) { const b = ajouter(benne, new THREE.SphereGeometry(0.45, 12, 8), gr, -0.5 + (i % 3) * 0.5, 1.05, -0.65 + Math.floor(i / 3) * 0.6); b.scale.y = 0.5; } }
  }
  // arrière : capot moteur, poste de conduite, arceau, garde-boue
  profil(g, [[-2.13, 0.9], [-0.35, 0.9], [-0.3, 1.25], [-0.75, 1.35], [-1.95, 1.55], [-2.13, 1.4]], 1.4, J, 0, 0.08);
  for (let i = 0; i < 6; i++) boite(g, 0.8, 0.02, 0.05, M.noir, 0, 1.58 - i * 0.02, -1.85 + i * 0.1, 0.005);
  for (const sx of [-1, 1]) { profil(g, [[-1.85, 1.25], [-0.7, 1.25], [-0.75, 1.42], [-1.8, 1.42]], 0.55, J, sx * voie / 2, 0.03); boite(g, 0.12, 0.08, 0.04, M.feuRouge, sx * 0.55, 1.35, -2.15, 0.01); }
  boite(g, 0.6, 0.12, 0.55, M.noir, 0, 1.62, -0.75, 0.05); boite(g, 0.6, 0.62, 0.14, M.noir, 0, 1.98, -1.05, 0.05); // siège
  boite(g, 0.4, 0.55, 0.3, G, 0, 1.6, -0.2, 0.05); cylindre(g, 0.19, 0.035, M.noir, 'z', 0, 2.0, -0.28, 22).rotation.x = -0.6; // colonne + volant
  for (const sx of [-1, 1]) barre(g, [sx * 0.62, 1.4, -1.25], [sx * 0.62, 2.7, -1.25], 0.1, J, true);
  barre(g, [-0.62, 2.7, -1.25], [0.62, 2.7, -1.25], 0.1, J, true);
  for (const sx of [-1, 1]) barre(g, [sx * 0.62, 1.95, -1.25], [sx * 0.62, 1.45, -1.75], 0.06, J, true);
  gyrophare(g, 0, 2.75, -1.25);
  for (const sx of [-1, 1]) boite(g, 0.16, 0.08, 0.05, M.phare, sx * 0.4, 2.62, -1.2, 0.02);
  return g;
}

// ------------------------------------------------------------------ Camion 8 × 4 (symbole 3,24 × 8,37 m avec les rétroviseurs ; cabine à −y = +z)
// D'après la photo d'un Scania série P 8 × 4 benne (reçue le 01.12) : cabine courte et haute, pare-brise presque vertical à
// cadre noir, grande calandre noire sous le pare-brise, rampe de toit noire à 2 gyrophares, coins de cabine couleur carrosserie
// jusqu'au pare-chocs, pare-chocs acier noir (phares rectangulaires aux coins, marche au milieu), gros rétroviseurs noirs,
// entrée d'air noire derrière la cabine, réservoir alu et bac rouge (AdBlue) sur le châssis, jantes argent.
// Le côté vu sur la photo (réservoir, entrée d'air) est le côté +x du modèle. Pas de logo (forme seulement).
function cabineCamion(parent, couleur, avant) {
  const c = new THREE.Group(); c.position.z = avant; parent.add(c);
  const CAB = peinture(couleur, { rugosite: 0.22, vernis: 0.85 }), NOIRB = peinture('#1d2023', { rugosite: 0.45, vernis: 0.3 });
  const l = 2.48, Lc = 1.95, yb = 1.18, yh = 3.05;
  // caisse : face avant presque verticale (léger retrait vers le haut), toit plat, coins très arrondis
  profil(c, [[-Lc, yb], [-0.1, yb], [-0.06, 1.9], [-0.14, yh - 0.12], [-0.3, yh], [-Lc + 0.05, yh], [-Lc, yh - 0.15]], l, CAB, 0, 0.17);
  // pare-brise : cadre noir puis vitre, légèrement incliné
  boite(c, 2.3, 0.92, 0.04, NOIRB, 0, 2.43, 0.12, 0.06).rotation.x = -0.08;
  vitre(c, 2.2, 0.82, 0, 2.44, 0.15, 'z+', 0.08);
  for (const sx of [-1, 1]) barre(c, [sx * 1.0, 2.02, 0.18], [sx * 0.15, 2.7, 0.14], 0.025, M.noir, true); // essuie-glaces
  // calandre noire (toute la largeur entre les coins) avec lamelles et bandeau haut
  boite(c, 2.05, 0.8, 0.06, NOIRB, 0, 1.58, 0.13, 0.05);
  for (let i = 0; i < 6; i++) boite(c, 1.9, 0.025, 0.03, peinture('#33373b', { metal: 0.5, rugosite: 0.35 }), 0, 1.3 + i * 0.1, 0.17, 0.004);
  boite(c, 1.1, 0.1, 0.02, peinture('#2a2e32', { metal: 0.6 }), 0, 1.9, 0.17, 0.01); // emplacement du nom (sans logo)
  // coins de cabine couleur carrosserie qui descendent jusqu'au pare-chocs (devant les roues)
  for (const sx of [-1, 1]) profil(c, [[-0.55, 0.95], [-0.06, 0.95], [-0.06, 1.85], [-0.4, 1.85], [-0.55, 1.5]], 0.25, CAB, sx * (l / 2 - 0.125), 0.06);
  // pare-chocs acier noir : phares rectangulaires aux coins, antibrouillards, marche au milieu, crochet
  boite(c, l + 0.04, 0.42, 0.32, NOIRB, 0, 0.78, 0.04, 0.04);
  for (const sx of [-1, 1]) { boite(c, 0.5, 0.16, 0.04, M.phare, sx * 0.93, 0.86, 0.21, 0.03); boite(c, 0.16, 0.1, 0.04, M.phare, sx * 0.55, 0.7, 0.21, 0.02); boite(c, 0.1, 0.06, 0.04, M.clignotant, sx * 1.2, 0.72, 0.21, 0.01); }
  boite(c, 0.55, 0.05, 0.22, M.acierSombre, 0, 0.99, 0.12, 0.01); // marche
  boite(c, 1.7, 0.08, 0.55, M.acierSombre, 0, 0.55, -0.1, 0.02); // protection basse
  cylindre(c, 0.045, 0.14, M.acier, 'z', 0, 0.72, 0.25, 10);
  for (const sx of [-1, 1]) boite(c, 0.16, 0.12, 0.06, M.acierSombre, sx * 1.12, 0.5, 0.18, 0.01); // anneaux de remorquage
  // rampe de toit noire : 2 gyrophares, feux de position, phare de travail
  boite(c, 2.2, 0.08, 0.3, NOIRB, 0, yh + 0.06, -0.3, 0.02);
  for (const sx of [-1, 1]) { gyrophare(c, sx * 0.85, yh + 0.1, -0.3); boite(c, 0.12, 0.05, 0.05, M.clignotant, sx * 0.3, yh + 0.12, -0.17, 0.01); }
  boite(c, 0.35, 0.08, 0.04, M.phare, 0, yh + 0.12, -0.15, 0.01);
  // côtés : porte, vitre, petite vitre de porte, poignées, marches noires, gros rétroviseurs
  for (const sx of [-1, 1]) {
    const x = sx * (l / 2 + 0.005);
    vitre(c, 0.95, 0.75, x, 2.45, -0.72, sx > 0 ? 'x+' : 'x-');
    vitre(c, 0.3, 0.35, x, 1.62, -0.3, sx > 0 ? 'x+' : 'x-'); // vitre basse de porte (vue sur le trottoir)
    boite(c, 0.01, 1.75, 0.025, M.noir, x, 2.05, -1.32, 0.003); boite(c, 0.01, 0.025, 1.2, M.noir, x, 1.2, -0.72, 0.003);
    boite(c, 0.03, 0.035, 0.22, M.chrome, x + sx * 0.012, 1.9, -1.15, 0.01);
    for (let i = 0; i < 2; i++) boite(c, 0.08, 0.05, 0.45, NOIRB, x - sx * 0.04, 0.55 + i * 0.32, -0.75, 0.01); // marches
    barre(c, [x + sx * 0.03, 1.35, -0.05], [x + sx * 0.03, 2.35, -0.05], 0.04, M.noir, true); // poignée de montée
    barre(c, [x, 2.85, -0.05], [x + sx * 0.3, 2.85, 0.12], 0.04, NOIRB, true); barre(c, [x, 2.0, -0.05], [x + sx * 0.3, 2.2, 0.12], 0.035, NOIRB, true);
    boite(c, 0.12, 0.5, 0.26, NOIRB, x + sx * 0.33, 2.5, 0.12, 0.04); vitre(c, 0.2, 0.42, x + sx * 0.33, 2.5, 0.26, 'z+');
    boite(c, 0.12, 0.24, 0.24, NOIRB, x + sx * 0.33, 2.08, 0.12, 0.04); // grand angle
  }
  boite(c, 0.22, 0.2, 0.18, NOIRB, -1.05, yh - 0.05, 0.12, 0.03); // rétroviseur avant (côté passager)
  // derrière la cabine : entrée d'air noire (côté +x), cache des réservoirs d'air
  boite(c, 0.45, 1.3, 0.35, NOIRB, 0.95, 1.85, -Lc - 0.22, 0.06);
  return c;
}
function chassisCamion(g, L) {
  boite(g, 0.95, 0.3, L - 0.4, M.noir, 0, 0.88, -0.1, 0.02);
  const avant = L / 2, JANTE = peinture('#c8ccd0', { metal: 0.75, rugosite: 0.3 });
  const essieux = [avant - 1.35, avant - 3.05, avant - 6.1, avant - 7.45];
  essieux.forEach((z, i) => { for (const sx of [-1, 1]) roue(g, 0.54, i < 2 ? 0.38 : 0.34, sx * (i < 2 ? 1.02 : 0.92), z, { jumelee: i >= 2, cote: sx, jante: JANTE }); });
  // garde-boue noirs des essieux avant 2 et arrière, avec bavettes
  for (const sx of [-1, 1]) { profil(g, [[-0.6, 1.08], [0.6, 1.08], [0.45, 1.25], [-0.45, 1.25]], 0.42, M.noir, sx * 1.02, 0.02).position.z = avant - 3.05; boite(g, 0.62, 0.06, 2.0, M.noir, sx * 0.95, 1.18, avant - 6.78, 0.02); boite(g, 0.5, 0.4, 0.02, M.caoutchouc, sx * 0.95, 0.75, -L / 2 + 0.15, 0.005); }
  // côté +x : réservoir alu entre les essieux 2 et 3, bac AdBlue rouge ; côté −x : batteries et réservoirs d'air
  boite(g, 0.62, 0.62, 1.1, peinture('#d5d9dd', { metal: 0.85, rugosite: 0.25 }), 1.0, 0.95, avant - 4.4, 0.08);
  for (let i = 0; i < 3; i++) boite(g, 0.64, 0.03, 0.03, M.acierSombre, 1.0, 0.95, avant - 4.0 - i * 0.4, 0.005);
  boite(g, 0.45, 0.4, 0.4, peinture('#c41e24', { rugosite: 0.35, vernis: 0.5 }), 1.0, 1.2, avant - 3.65, 0.04);
  boite(g, 0.5, 0.5, 0.8, M.noir, -1.0, 0.95, avant - 4.3, 0.04);
  for (const z of [avant - 3.7, avant - 5.0]) cylindre(g, 0.13, 0.7, M.acierSombre, 'z', -0.75, 0.68, z, 14);
  for (const sx of [-1, 1]) { boite(g, 0.22, 0.14, 0.05, M.feuRouge, sx * 1.0, 0.95, -L / 2 - 0.02, 0.02); boite(g, 0.2, 0.06, 0.08, M.noir, sx * 1.0, 0.85, -L / 2 + 0.05, 0.01); }
  return avant;
}
function camionBenne({ plein = true } = {}) {
  const g = new THREE.Group(), L = 8.37;
  const avant = chassisCamion(g, L);
  cabineCamion(g, BASE, avant);
  // benne à fond arrondi : section extrudée sur la longueur ; paroi avant inclinée avec protection de cabine ; arrière ouvert
  const BEN = peinture(BASE, { rugosite: 0.32, vernis: 0.6 }), z1 = avant - 2.45, z0 = -L / 2 + 0.05, longueur = z1 - z0;
  const b = new THREE.Group(); b.position.z = z0; g.add(b);
  const sec = new THREE.Shape(), demi = 1.25, h = 1.55, ep = 0.05;
  sec.moveTo(-demi, h); sec.lineTo(-demi, 0.55); sec.quadraticCurveTo(-demi, 0, -0.55, 0); sec.lineTo(0.55, 0); sec.quadraticCurveTo(demi, 0, demi, 0.55); sec.lineTo(demi, h);
  sec.lineTo(demi - ep, h); sec.lineTo(demi - ep, 0.55); sec.quadraticCurveTo(demi - ep, ep, 0.55, ep); sec.lineTo(-0.55, ep); sec.quadraticCurveTo(-demi + ep, ep, -demi + ep, 0.55); sec.lineTo(-demi + ep, h); sec.closePath();
  const geo = new THREE.ExtrudeGeometry(sec, { depth: longueur, bevelEnabled: false, curveSegments: 14 });
  ajouter(b, geo, BEN, 0, 1.12, 0);
  for (const sx of [-1, 1]) { boite(b, 0.03, 0.06, longueur - 0.2, peinture('#9aa0a6', { metal: 0.6 }), sx * (demi + 0.005), 1.12 + 0.95, longueur / 2, 0.01); boite(b, 0.07, 0.07, longueur, JAUNE_SOMBRE(), sx * demi, 1.12 + h, longueur / 2, 0.02); }
  // paroi avant (plus haute) + protection de cabine qui avance au-dessus du toit
  profil(b, [[longueur - 0.12, 1.12], [longueur, 1.12], [longueur + 0.05, 2.95], [longueur + 0.95, 3.3], [longueur + 0.85, 3.38], [longueur - 0.12, 3.05]], 2.5, BEN, 0, 0.04);
  // longerons de benne sur le châssis, vérin, articulation arrière
  for (const sx of [-0.45, 0.45]) boite(b, 0.14, 0.14, longueur, M.noir, sx, 1.05, longueur / 2, 0.01);
  verin(g, [0, 0.95, z1 + 0.1], [0, 1.25, z1 - 0.3], 0.11);
  if (plein) { const gr = peinture('#8d8173', { rugosite: 1, metal: 0, vernis: 0 }); for (let i = 0; i < 14; i++) { const sph = ajouter(b, new THREE.SphereGeometry(0.85, 14, 9), gr, -0.55 + (i % 2) * 1.1, 1.12 + 1.3, 0.55 + Math.floor(i / 2) * ((longueur - 1.1) / 6)); sph.scale.set(0.82, 0.4, 0.95); } }
  return g;
}
function camionToupie() {
  const g = new THREE.Group(), L = 8.49;
  const avant = chassisCamion(g, L);
  cabineCamion(g, '#f1f2f0', avant); // toupies Perrin : blanc et bleu (demande du 01.12)
  const BL = peinture('#f3f4f2', { rugosite: 0.25, vernis: 0.7, metal: 0.2 }), BLEU = peinture('#2a55a8', { rugosite: 0.3, vernis: 0.6 });
  // tambour : profil tourné (lathe) incliné vers l'arrière, bandes et galets
  const pts = [[0.25, -2.4], [0.72, -2.25], [1.12, -1.4], [1.18, -0.6], [1.15, 0.3], [0.9, 1.4], [0.55, 2.1], [0.4, 2.25]].map(([r, y]) => new THREE.Vector2(r, y));
  const tb = new THREE.Group(); tb.position.set(0, 2.3, avant - 4.95); tb.rotation.x = -Math.PI / 2 + 0.24; g.add(tb);
  ajouter(tb, new THREE.LatheGeometry(pts, 48), BL);
  const bande = ajouter(tb, new THREE.CylinderGeometry(1.19, 1.19, 0.55, 48, 1, true), BLEU, 0, -0.3, 0); bande.material.side = THREE.DoubleSide;
  for (const y of [-1.6, 1.2]) ajouter(tb, new THREE.TorusGeometry(y > 0 ? 0.98 : 1.0, 0.04, 8, 48), M.acierSombre, 0, y, 0).rotation.x = Math.PI / 2;
  plaqueTexte(g, 'BÉTON', 1.2, 0.3, 1.2, 2.45, avant - 5.0, Math.PI / 2, { fond: '#2a55a8', encre: '#ffffff' });
  // trémie, goulotte, plate-forme, échelle, réservoir d'eau, boîte de transmission
  const zr = -L / 2 + 0.35;
  ajouter(g, new THREE.CylinderGeometry(0.5, 0.25, 0.6, 16, 1, true), M.acier, 0, 3.0, zr + 0.05).material.side = THREE.DoubleSide;
  barre(g, [0, 2.6, zr], [0, 1.5, zr - 0.7], 0.32, M.acier);
  boite(g, 1.2, 0.05, 0.6, M.acierSombre, 0.6, 2.75, zr + 0.5, 0.01);
  for (let i = 0; i < 9; i++) boite(g, 0.4, 0.03, 0.04, M.acier, 1.15, 0.9 + i * 0.22, zr + 0.25, 0.005);
  for (const s of [0.95, 1.35]) barre(g, [s, 0.8, zr + 0.25], [s, 2.8, zr + 0.25], 0.04, M.acier, true);
  cylindre(g, 0.42, 1.3, peinture('#cfd4d8', { metal: 0.8, rugosite: 0.3 }), 'z', 0, 1.55, avant - 2.95, 22);
  boite(g, 0.8, 0.8, 0.7, M.acierSombre, 0, 1.4, avant - 2.4, 0.05);
  return g;
}

// ------------------------------------------------------------------ Compacteur tandem (symbole 1,86 × 4,30 m)
// D'après un tandem articulé courant (~ 4 t) : 2 billes lisses de 1,70 m tenues par des cadres latéraux, capot moteur
// d'un côté, réservoir d'eau de l'autre, poste central avec siège, arceau et toit. Toutes les pièces se touchent.
function compacteurTandem() {
  const g = new THREE.Group(), J = JAUNE(), G = GRIS_ENGIN(), Rb = 0.58, Lb = 1.7, zb = 1.5;
  for (const z of [-zb, zb]) {
    cylindre(g, Rb, Lb, peinture('#7b8288', { metal: 0.75, rugosite: 0.4 }), 'x', 0, Rb, z, 40);
    for (const sx of [-1, 1]) { boite(g, 0.08, 0.95, 1.2, J, sx * 0.89, 0.7, z, 0.03); cylindre(g, 0.2, 0.08, M.noir, 'x', sx * 0.92, Rb, z, 20); }
    boite(g, 1.86, 0.08, 1.25, J, 0, 1.19, z, 0.03); // traverse au-dessus de la bille (relie les 2 cadres)
    boite(g, 1.7, 0.05, 0.08, M.acierSombre, 0, 0.62, z + (z > 0 ? 0.58 : -0.58), 0.01); // racloir posé contre la bille
    for (const sx of [-0.8, 0.8]) barre(g, [sx, 0.62, z + (z > 0 ? 0.58 : -0.58)], [sx, 1.15, z + (z > 0 ? 0.5 : -0.5)], 0.05, J);
  }
  // capot moteur (côté +z, au-dessus de la bille avant), réservoir d'eau (côté −z), plancher central
  profil(g, [[0.55, 1.2], [2.1, 1.2], [2.12, 1.45], [1.9, 1.7], [0.65, 1.75]], 1.6, J, 0, 0.08);
  for (let i = 0; i < 5; i++) boite(g, 0.9, 0.02, 0.05, M.noir, 0, 1.76 - i * 0.01, 1.0 + i * 0.12, 0.005);
  profil(g, [[-2.1, 1.2], [-0.55, 1.2], [-0.62, 1.6], [-1.9, 1.62], [-2.12, 1.45]], 1.6, J, 0, 0.08);
  plaqueTexte(g, 'H₂O', 0.3, 0.14, 0.81, 1.42, -1.3, Math.PI / 2, { fond: BASE, encre: '#1b1b1b' });
  boite(g, 1.5, 0.18, 1.2, G, 0, 1.2, 0, 0.04); // plancher
  boite(g, 0.5, 0.6, 0.5, G, 0, 0.85, 0, 0.05); // articulation sous le plancher
  boite(g, 0.5, 0.12, 0.5, M.noir, 0, 1.55, -0.15, 0.04); boite(g, 0.5, 0.5, 0.12, M.noir, 0, 1.82, -0.42, 0.04); // siège
  boite(g, 0.26, 0.55, 0.26, G, 0, 1.55, 0.38, 0.04); cylindre(g, 0.17, 0.03, M.noir, 'z', 0, 1.9, 0.3, 20).rotation.x = -0.7; // colonne + volant
  // arceau 4 montants posés sur le plancher, toit
  for (const sx of [-1, 1]) for (const z of [-0.52, 0.52]) barre(g, [sx * 0.68, 1.28, z], [sx * 0.68, 2.72, z], 0.07, M.noir, true);
  for (const sx of [-1, 1]) barre(g, [sx * 0.68, 2.72, -0.52], [sx * 0.68, 2.72, 0.52], 0.07, M.noir, true);
  boite(g, 1.5, 0.07, 1.4, J, 0, 2.78, 0, 0.04);
  gyrophare(g, 0, 2.82, -0.4);
  for (const sx of [-1, 1]) { boite(g, 0.14, 0.08, 0.05, M.phare, sx * 0.55, 2.7, 0.72, 0.02); boite(g, 0.1, 0.06, 0.04, M.feuRouge, sx * 0.6, 1.4, -2.13, 0.01); }
  return g;
}

/** Fabrique un modèle avec la couleur de base voulue (couleur du bloc, sinon jaune Perrin). */
const avecCouleur = (fabrique) => ({ couleur } = {}) => { BASE = couleur || COULEUR_PERRIN; try { return fabrique(); } finally { BASE = COULEUR_PERRIN; } };

export const MODELES_3D = {
  'base:Pelle Chenille 20T': { creer: avecCouleur(() => pelle()) },
  'base:Pelle Chenille 5t': { creer: avecCouleur(minipelle) },
  'base:Pelle Pneu': { creer: avecCouleur(pellePneus) },
  'base:Chargeuse': { creer: avecCouleur(chargeuse) },
  'base:Dumper plein': { creer: avecCouleur(() => dumper({ plein: true })) },
  'base:Camion Benne Plein': { creer: avecCouleur(() => camionBenne({ plein: true })) },
  'base:Camion Toupie': { creer: avecCouleur(camionToupie) },
  'base:Compact Tandem': { creer: avecCouleur(compacteurTandem) },
};
