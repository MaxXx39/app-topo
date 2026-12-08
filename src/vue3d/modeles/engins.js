// Modèles 3D des engins et véhicules de Plans de chantier (0.380.0, demande du 01.12 : plus réalistes, fiches 2D / 3D à
// valider). Une entrée par clé de symbole : { creer() → THREE.Group } dans le repère des outils (outils3d.js : x = x du
// symbole, y = hauteur, z = −y du symbole). Même encombrement vu de dessus que le bloc 2D ; les formes et les proportions
// suivent des machines courantes (pelle 20 t, mini-pelle 5 t, pelle sur pneus, chargeuse compacte, dumper de chantier,
// camion 8 × 4, malaxeur, compacteur tandem) : dessins indicatifs, À VALIDER par l'utilisateur.
import * as THREE from 'three';
import { peinture, M, ajouter, boite, cylindre, barre, profil, vitre, roue, chenille, verin, gyrophare, retroviseur, plaqueTexte, godet } from './outils3d.js';

/** Couleur de base des engins au départ : celle du fichier entreprise ; un bloc peut en avoir une autre (couleurBase). */
import { couleursEntreprise } from '../../topo/entreprise.js';
// 0.406.0 (demande n° 42) : couleur de base = celle du fichier entreprise (jaune Perrin avec le fichier Perrin, gris sans fichier).
let BASE = couleursEntreprise().engins; // couleur de base du modèle en cours de fabrication (voir avecCouleur)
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
function chassisCamion(g, L, { deuxEssieux = false } = {}) {
  boite(g, 0.95, 0.3, L - 0.4, M.noir, 0, 0.88, -0.1, 0.02);
  const avant = L / 2, JANTE = peinture('#c8ccd0', { metal: 0.75, rugosite: 0.3 });
  const essieux = deuxEssieux ? [avant - 1.35, -L / 2 + 1.4] : [avant - 1.35, avant - 3.05, avant - 6.1, avant - 7.45];
  essieux.forEach((z, i) => { const ar = deuxEssieux ? i === 1 : i >= 2; for (const sx of [-1, 1]) roue(g, 0.54, ar ? 0.34 : 0.38, sx * (ar ? 0.92 : 1.02), z, { jumelee: ar, cote: sx, jante: JANTE }); });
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
function camionBenne({ plein = true, contenu = '#8d8173' } = {}) {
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
  if (plein) { const gr = peinture(contenu, { rugosite: 1, metal: 0, vernis: 0 }); for (let i = 0; i < 14; i++) { const sph = ajouter(b, new THREE.SphereGeometry(0.85, 14, 9), gr, -0.55 + (i % 2) * 1.1, 1.12 + 1.3, 0.55 + Math.floor(i / 2) * ((longueur - 1.1) / 6)); sph.scale.set(0.82, 0.4, 0.95); } }
  return g;
}
function camionToupie() {
  const g = new THREE.Group(), L = 8.49;
  const avant = chassisCamion(g, L);
  cabineCamion(g, '#f1f2f0', avant); // toupies blanches à bande bleue (décision du 01.12)
  // 0.472.0 (n° 148) : bande toujours bleue, comme le modèle réaliste (plus la couleur du fichier entreprise).
  const TOUPIE = '#3a62b0';
  const BL = peinture('#f3f4f2', { rugosite: 0.25, vernis: 0.7, metal: 0.2 }), BLEU = peinture(TOUPIE, { rugosite: 0.3, vernis: 0.6 });
  // tambour : profil tourné (lathe) incliné vers l'arrière, bandes et galets
  const pts = [[0.25, -2.4], [0.72, -2.25], [1.12, -1.4], [1.18, -0.6], [1.15, 0.3], [0.9, 1.4], [0.55, 2.1], [0.4, 2.25]].map(([r, y]) => new THREE.Vector2(r, y));
  const tb = new THREE.Group(); tb.position.set(0, 2.3, avant - 4.95); tb.rotation.x = -Math.PI / 2 + 0.24; g.add(tb);
  ajouter(tb, new THREE.LatheGeometry(pts, 48), BL);
  const bande = ajouter(tb, new THREE.CylinderGeometry(1.19, 1.19, 0.55, 48, 1, true), BLEU, 0, -0.3, 0); bande.material.side = THREE.DoubleSide;
  for (const y of [-1.6, 1.2]) ajouter(tb, new THREE.TorusGeometry(y > 0 ? 0.98 : 1.0, 0.04, 8, 48), M.acierSombre, 0, y, 0).rotation.x = Math.PI / 2;
  plaqueTexte(g, 'BÉTON', 1.2, 0.3, 1.2, 2.45, avant - 5.0, Math.PI / 2, { fond: TOUPIE, encre: '#ffffff' });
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
function compacteurTandem({ pneusAvant = false, pneusArriere = false } = {}) {
  const g = new THREE.Group(), J = JAUNE(), G = GRIS_ENGIN(), Rb = 0.58, Lb = 1.7, zb = 1.5;
  for (const z of [-zb, zb]) {
    const pneus = z > 0 ? pneusAvant : pneusArriere; // compacteur mixte / à pneus : une rangée de 4 pneus lisses à la place de la bille
    if (pneus) for (let i = 0; i < 4; i++) roue(g, 0.55, 0.36, -0.62 + i * 0.41, z, { crampons: 'route' });
    else cylindre(g, Rb, Lb, peinture('#7b8288', { metal: 0.75, rugosite: 0.4 }), 'x', 0, Rb, z, 40);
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


// ================================================================== 2e lot (0.381.0) : les autres engins et véhicules
// Sens des blocs 2D : camions, dumpers, niveleuse, nacelles, voitures : avant à −y (+z) ; finisseurs : trémie (avant) à +y ;
// raboteuses, chargeuse, dumper sur chenilles, compresseur : avant à +x ; Manuscop : flèche vers +y.
const tourner = (objet, angle) => { const h = new THREE.Group(); objet.rotation.y = angle; h.add(objet); return h; };
const VERS_X = Math.PI / 2; // un modèle fait avant +z, tourné pour regarder vers +x
const VERS_ARRIERE = Math.PI; // avant +z → avant −z (+y du symbole)

// ------------------------------------------------------------------ Petits engins
function betonniere() {
  const g = new THREE.Group(), J = JAUNE(), O = peinture('#e0702c', { rugosite: 0.35, vernis: 0.5 });
  for (const sx of [-1, 1]) { roue(g, 0.28, 0.14, sx * 0.55, -0.05, { cote: sx }); barre(g, [sx * 0.45, 0.28, -0.05], [sx * 0.25, 0.95, 0.05], 0.06, J); }
  barre(g, [-0.55, 0.28, -0.05], [0.55, 0.28, -0.05], 0.05, J, true);
  barre(g, [0, 0.35, 0], [-1.0, 0.25, 0], 0.06, J); cylindre(g, 0.05, 0.12, M.noir, 'y', -1.0, 0.2, 0, 10); // timon
  boite(g, 0.55, 0.45, 0.45, peinture('#2f6fb3'), 0.15, 0.95, 0.05, 0.04); // moteur
  const tb = new THREE.Group(); tb.position.set(0.15, 1.35, 0); tb.rotation.z = -0.55; g.add(tb);
  const pts = [[0.05, -0.55], [0.38, -0.5], [0.5, -0.15], [0.48, 0.15], [0.3, 0.45], [0.22, 0.55]].map(([r0, y]) => new THREE.Vector2(r0, y));
  ajouter(tb, new THREE.LatheGeometry(pts, 32), O).material.side = THREE.DoubleSide;
  ajouter(tb, new THREE.TorusGeometry(0.5, 0.04, 8, 32), peinture('#c2541a'), 0, -0.05, 0).rotation.x = Math.PI / 2;
  cylindre(g, 0.2, 0.06, M.noir, 'x', -0.32, 1.1, 0, 20); // volant de basculement
  return g;
}
function compresseur() { // compresseur de chantier tracté : caisson à capot arrondi, 2 roues, timon vers −x
  const g = new THREE.Group(), J = JAUNE();
  for (const sz of [-1, 1]) roue(g, 0.36, 0.2, 0, sz * 0.78, { cote: sz }).rotation.y = Math.PI / 2;
  boite(g, 2.5, 0.75, 1.3, J, 0.3, 0.95, 0, 0.12);
  boite(g, 2.4, 0.25, 1.22, J, 0.3, 1.38, 0, 0.12);
  boite(g, 2.6, 0.12, 1.35, M.noir, 0.3, 0.55, 0, 0.02);
  for (const sz of [-1, 1]) boite(g, 0.6, 0.08, 0.32, M.noir, 0, 0.75, sz * 0.78, 0.02); // garde-boue
  for (let i = 0; i < 10; i++) boite(g, 0.04, 0.42, 0.02, M.noir, -0.4 + i * 0.12, 1.0, 0.66, 0.005);
  barre(g, [-0.95, 0.65, 0], [-2.05, 0.5, 0], 0.08, J); cylindre(g, 0.07, 0.1, M.noir, 'y', -2.1, 0.48, 0, 12); boite(g, 0.08, 0.4, 0.08, M.noir, -1.75, 0.25, 0, 0.01);
  cylindre(g, 0.05, 0.3, M.acier, 'y', 1.0, 1.65, -0.3, 10);
  for (const sz of [-1, 1]) boite(g, 0.04, 0.12, 0.25, M.feuRouge, 1.56, 0.7, sz * 0.45, 0.01);
  plaqueTexte(g, 'COMPRESSEUR', 1.0, 0.18, 0.6, 1.15, 0.665, 0, { fond: BASE, encre: '#1b1b1b' });
  return g;
}
function dumperChenilles() { // mini-dumper sur chenilles caoutchouc, benne vers +x
  const g = new THREE.Group(), J = JAUNE(), G = GRIS_ENGIN();
  const e = new THREE.Group(); g.add(e);
  for (const sx of [-1, 1]) chenille(e, sx * 1.05, 3.4, 0.32, 0.55, { souple: true, couleurChassis: G });
  boite(e, 1.6, 0.4, 3.4, G, 0, 0.85, 0, 0.05);
  profil(e, [[0.1, 1.05], [2.0, 1.05], [2.4, 1.85], [2.35, 2.2], [0.0, 2.25], [-0.05, 1.3]], 2.6, J, 0, 0.05); // benne (avant +z)
  verin(e, [0, 1.0, 0.0], [0, 1.6, 0.5], 0.07);
  profil(e, [[-2.4, 1.05], [-0.2, 1.05], [-0.2, 1.6], [-2.2, 1.7]], 1.9, J, 0, 0.06); // moteur arrière
  cabineEngin(e, 1.05, 1.45, 1.0, -0.4, 1.7, -1.2, { couleur: J });
  return tourner(g, VERS_X);
}
function elevateurCiseaux() {
  const g = new THREE.Group(), J = JAUNE(), G = GRIS_ENGIN();
  boite(g, 2.4, 0.35, 1.2, G, 0, 0.35, 0, 0.04);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) roue(g, 0.18, 0.12, sx * 0.95, sz * 0.5, { cote: sz }).rotation.y = Math.PI / 2;
  for (let n = 0; n < 4; n++) for (const sz of [-1, 1]) { const y0 = 0.55 + n * 0.55; barre(g, [-1.0, y0, sz * 0.5], [1.0, y0 + 0.55, sz * 0.5], 0.08, J); barre(g, [1.0, y0, sz * 0.5], [-1.0, y0 + 0.55, sz * 0.5], 0.08, J); }
  boite(g, 2.5, 0.12, 1.3, J, 0, 2.8, 0, 0.02);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) barre(g, [sx * 1.2, 2.86, sz * 0.6], [sx * 1.2, 3.95, sz * 0.6], 0.04, J, true);
  for (const y of [3.45, 3.95]) { for (const sz of [-1, 1]) barre(g, [-1.2, y, sz * 0.6], [1.2, y, sz * 0.6], 0.04, J, true); for (const sx of [-1, 1]) barre(g, [sx * 1.2, y, -0.6], [sx * 1.2, y, 0.6], 0.04, J, true); }
  boite(g, 0.3, 0.35, 0.15, M.noir, 1.0, 3.3, 0.55, 0.02); gyrophare(g, -1.1, 0.7, 0.45);
  return g;
}
// ------------------------------------------------------------------ Finisseurs (trémie à +y, table à −y)
function finisseur({ petit = false } = {}) {
  const g = new THREE.Group(), J = JAUNE(), G = GRIS_ENGIN(), k = petit ? 0.82 : 1;
  const e = new THREE.Group(); e.scale.setScalar(k); g.add(e);
  for (const sx of [-1, 1]) chenille(e, sx * 1.05, 2.3, 0.3, 0.42, { souple: true });
  boite(e, 1.7, 0.6, 3.2, G, 0, 0.85, 0, 0.06);
  // trémie à l'avant (+z) avec ailes ouvertes
  boite(e, 1.4, 0.5, 1.5, J, 0, 1.0, 1.85, 0.03);
  for (const sx of [-1, 1]) { const aile = boite(e, 0.9, 0.06, 1.5, J, sx * 1.15, 1.2, 1.85, 0.02); aile.rotation.z = sx * -0.45; boite(e, 0.06, 0.55, 1.5, J, sx * 1.55, 1.45, 1.85, 0.02); }
  boite(e, 3.2, 0.5, 0.08, J, 0, 1.35, 2.62, 0.02); cylindre(e, 0.12, 2.9, M.noir, 'x', 0, 0.55, 2.7, 14); // rouleaux de poussée
  // moteur et poste de conduite
  profil(e, [[-0.6, 1.15], [0.95, 1.15], [0.95, 1.85], [-0.4, 1.95]], 1.9, J, 0, 0.06);
  boite(e, 2.6, 0.12, 1.1, G, 0, 1.35, -0.95, 0.03); // plancher du conducteur
  for (const sx of [-0.55, 0.55]) { boite(e, 0.5, 0.12, 0.5, M.noir, sx, 1.5, -0.95, 0.04); boite(e, 0.5, 0.5, 0.1, M.noir, sx, 1.8, -1.2, 0.04); }
  boite(e, 0.6, 0.6, 0.35, G, 0, 1.7, -0.45, 0.05);
  for (const sx of [-1, 1]) for (const sz of [-1.45, -0.2]) barre(e, [sx * 1.2, 1.4, sz], [sx * 1.2, 3.25, sz], 0.07, M.noir, true);
  boite(e, 2.7, 0.08, 1.6, J, 0, 3.3, -0.8, 0.04); gyrophare(e, 0, 3.36, -0.4);
  // table de répandage (screed) à l'arrière, vis répartitrices
  boite(e, 3.3, 0.55, 0.8, J, 0, 0.55, -2.2, 0.04); boite(e, 3.3, 0.15, 0.3, peinture('#4a5056', { metal: 0.6 }), 0, 0.12, -2.0, 0.01);
  for (const sx of [-1, 1]) { boite(e, 0.06, 0.6, 0.7, J, sx * 1.65, 0.45, -2.2, 0.02); cylindre(e, 0.18, 1.4, M.acierSombre, 'x', sx * 0.85, 0.3, -1.65, 16); }
  boite(e, 3.0, 0.3, 0.2, G, 0, 1.0, -2.65, 0.03); for (let i = 0; i < 2; i++) { boite(e, 0.6, 0.12, 0.35, M.noir, -1.1 + i * 2.2, 1.2, -2.65, 0.03); }
  return tourner(g, VERS_ARRIERE);
}
// ------------------------------------------------------------------ Manuscop (télescopique rotatif, flèche vers +y), couleur du 2D (rouge)
function manuscop() {
  const g = new THREE.Group(), R = JAUNE(), G = GRIS_ENGIN();
  const e = new THREE.Group(); g.add(e);
  boite(e, 2.3, 0.65, 4.5, G, 0, 0.95, 0, 0.06);
  for (const z of [-1.5, 1.5]) for (const sx of [-1, 1]) roue(e, 0.62, 0.45, sx * 1.0, z, { crampons: 'chantier', cote: sx });
  for (const sx of [-1, 1]) for (const z of [-1.95, 1.95]) { barre(e, [sx * 0.9, 1.0, z], [sx * 2.55, 0.2, z], 0.2, R); boite(e, 0.45, 0.08, 0.45, M.acierSombre, sx * 2.6, 0.04, z, 0.02); verin(e, [sx * 1.0, 1.2, z], [sx * 2.0, 0.55, z], 0.05); }
  cylindre(e, 0.95, 0.25, M.noir, 'y', 0, 1.4, 0, 30);
  const t = new THREE.Group(); t.position.y = 1.52; e.add(t);
  boite(t, 2.2, 0.85, 3.0, R, 0, 0.42, -0.4, 0.08);
  cabineEngin(t, 0.95, 1.6, 1.6, 0.6, 0.85, 0.3, { couleur: R });
  // flèche télescopique (4 éléments) vers +z, un peu relevée, tablier + fourches
  const fl = new THREE.Group(); fl.position.set(-0.45, 1.25, -1.6); fl.rotation.x = -0.12; t.add(fl);
  for (let i = 0; i < 4; i++) boite(fl, 0.62 - i * 0.08, 0.62 - i * 0.08, 2.8, i ? peinture('#8f949a', { metal: 0.6 }) : R, 0, 0, 1.4 + i * 2.2, 0.03);
  verin(t, [-0.45, 0.5, 0.2], [-0.45, 1.35, 1.6], 0.09);
  const tab = new THREE.Group(); tab.position.set(0, 0, 10.0); fl.add(tab); tab.rotation.x = 0.12;
  boite(tab, 1.3, 0.9, 0.12, G, 0, -0.1, 0, 0.02); for (const sx of [-0.4, 0.4]) boite(tab, 0.12, 0.06, 1.2, M.acierSombre, sx, -0.55, 0.6, 0.01);
  return g;
}
// ------------------------------------------------------------------ Nacelle articulée (avant −y = +z ; bras vers +y)
function nacelle({ deployee = false } = {}) {
  const g = new THREE.Group(), O = JAUNE(), G = GRIS_ENGIN();
  boite(g, 2.2, 0.75, 4.2, O, 0, 0.75, 0, 0.08);
  for (const z of [-1.35, 1.35]) for (const sx of [-1, 1]) roue(g, 0.42, 0.35, sx * 1.0, z, { crampons: 'chantier', cote: sx });
  cylindre(g, 0.8, 0.2, M.noir, 'y', 0, 1.22, 0.5, 28);
  const t = new THREE.Group(); t.position.set(0, 1.32, 0.5); g.add(t);
  boite(t, 2.0, 0.9, 2.2, O, 0, 0.45, 0.3, 0.08); boite(t, 1.6, 0.6, 0.6, G, 0, 0.3, 1.4, 0.06);
  const plateforme = (par) => { boite(par, 1.8, 0.1, 0.8, G, 0, 0, 0, 0.02); for (const sx of [-1, 1]) for (const sz of [-1, 1]) barre(par, [sx * 0.9, 0, sz * 0.4], [sx * 0.9, 1.1, sz * 0.4], 0.04, O, true); for (const sz of [-1, 1]) barre(par, [-0.9, 1.1, sz * 0.4], [0.9, 1.1, sz * 0.4], 0.04, O, true); for (const sx of [-1, 1]) barre(par, [sx * 0.9, 1.1, -0.4], [sx * 0.9, 1.1, 0.4], 0.04, O, true); boite(par, 0.4, 0.5, 0.2, M.noir, 0.5, 0.7, -0.4, 0.02); };
  const b1 = new THREE.Group(); b1.position.set(0, 0.7, -0.4); t.add(b1);
  if (!deployee) { // bras replié couché sur la machine, panier à l'arrière
    b1.rotation.x = 0.0;
    boite(b1, 0.35, 0.35, 4.5, G, 0, 0.35, -1.9, 0.03); boite(b1, 0.3, 0.3, 4.0, peinture('#8f949a', { metal: 0.6 }), 0, 0.72, -1.6, 0.03);
    const p = new THREE.Group(); p.position.set(0, 0.3, -4.0); b1.add(p); plateforme(p);
  } else {
    b1.rotation.x = 1.0; // 1er bras relevé
    boite(b1, 0.4, 0.4, 5.0, G, 0, 0, -2.5, 0.03);
    const b2 = new THREE.Group(); b2.position.set(0, 0, -5.0); b1.add(b2); b2.rotation.x = -0.75;
    boite(b2, 0.34, 0.34, 7.0, peinture('#8f949a', { metal: 0.6 }), 0, 0, -3.5, 0.03);
    const p = new THREE.Group(); p.position.set(0, 0, -7.0); b2.add(p); p.rotation.x = -0.25; plateforme(p);
    verin(t, [0, 0.4, -0.2], [0, 2.5, -1.8], 0.08);
  }
  gyrophare(g, 0.8, 1.15, -1.9);
  return g;
}
// ------------------------------------------------------------------ Niveleuse (avant −y = +z, ripper à l'arrière)
function niveleuse() {
  const g = new THREE.Group(), J = JAUNE(), G = GRIS_ENGIN();
  // essieu avant, long col de cygne, lame sous le châssis, cabine, moteur arrière sur tandem
  for (const sx of [-1, 1]) roue(g, 0.72, 0.5, sx * 1.15, 4.2, { crampons: 'chantier', cote: sx });
  boite(g, 2.1, 0.25, 0.4, G, 0, 0.72, 4.2, 0.04);
  profil(g, [[-1.0, 1.05], [4.3, 1.05], [4.5, 1.35], [4.3, 1.75], [3.6, 1.75], [-1.0, 1.6]], 0.55, J, 0, 0.05); // col de cygne
  const lame = new THREE.Group(); lame.position.set(0, 0.5, 1.4); lame.rotation.y = 0.55; g.add(lame);
  { const s = new THREE.Shape(); s.moveTo(0, -0.35); s.quadraticCurveTo(0.35, -0.3, 0.38, 0.35); s.lineTo(0.3, 0.35); s.quadraticCurveTo(0.25, -0.2, 0, -0.27); s.closePath(); const geo = new THREE.ExtrudeGeometry(s, { depth: 3.7, bevelEnabled: false }); geo.translate(0, 0, -1.85); geo.rotateY(Math.PI / 2); ajouter(lame, geo, peinture('#4a5056', { metal: 0.6 })); }
  ajouter(g, new THREE.TorusGeometry(0.75, 0.08, 8, 30), G, 0, 0.95, 1.6).rotation.x = Math.PI / 2; // couronne de lame
  for (const sx of [-0.5, 0.5]) verin(g, [sx, 1.6, 2.0], [sx * 2, 0.75, 1.5], 0.06);
  for (const z of [-2.35, -3.95]) for (const sx of [-1, 1]) roue(g, 0.72, 0.5, sx * 1.15, z, { crampons: 'chantier', cote: sx });
  for (const sx of [-1, 1]) boite(g, 0.3, 0.6, 2.3, G, sx * 1.15, 0.72, -3.15, 0.05); // tandems
  cabineEngin(g, 1.7, 1.8, 1.7, 0, 1.2, -0.4, { couleur: J });
  profil(g, [[-5.0, 1.0], [-1.3, 1.0], [-1.3, 2.0], [-4.6, 2.1], [-5.0, 1.8]], 2.0, J, 0, 0.08); // capot moteur
  for (let i = 0; i < 6; i++) boite(g, 1.4, 0.02, 0.06, M.noir, 0, 2.11, -2.2 - i * 0.3, 0.005);
  cylindre(g, 0.06, 0.5, M.acier, 'y', -0.5, 2.35, -2.0, 10); gyrophare(g, 0, 3.1, -0.6);
  // ripper arrière (dents)
  boite(g, 2.2, 0.25, 0.25, G, 0, 0.9, -5.15, 0.03); for (let i = 0; i < 5; i++) boite(g, 0.08, 0.7, 0.12, M.acier, -0.9 + i * 0.45, 0.45, -5.2, 0.01);
  return g;
}
// ------------------------------------------------------------------ Raboteuses (avant = convoyeur vers +x), couleur du 2D
function raboteuse({ longueur = 16, largeur = 3.0, petite = false } = {}) {
  const g = new THREE.Group(), C = JAUNE(), G = GRIS_ENGIN(), e = new THREE.Group(); g.add(e);
  const k = largeur / 3.0, L = petite ? 4.6 : longueur * 0.45; // longueur de la machine sans le convoyeur
  for (const z of [L * 0.35, -L * 0.35]) for (const sx of [-1, 1]) { if (petite) roue(e, 0.4, 0.3, sx * 0.75 * k, z, { crampons: 'route', cote: sx }); else chenille(e, sx * 1.05 * k, 1.2, 0.32, 0.4, { souple: true }); }
  boite(e, 2.4 * k, 1.1, L, G, 0, 1.2, 0, 0.08); // châssis (gris)
  profil(e, [[-L / 2, 1.75], [L / 2 - 0.3, 1.75], [L / 2, 2.2], [L / 2 - 0.3, 2.5], [-L / 2 + 0.2, 2.55]], 2.3 * k, C, 0, 0.08); // carrosserie (couleur du bloc)
  boite(e, 2.6 * k, 0.9, 1.4, peinture('#3a3f44', { metal: 0.5 }), 0, 0.5, L * 0.05, 0.03); // carter du rotor de fraisage
  // poste de conduite + toit
  boite(e, 1.6 * k, 0.12, 1.4, G, 0, 2.6, -L * 0.15, 0.03); boite(e, 0.6, 0.8, 0.5, M.noir, 0, 3.0, -L * 0.1, 0.05);
  for (const sx of [-1, 1]) for (const sz of [-0.6, 0.6]) barre(e, [sx * 0.85 * k, 2.6, -L * 0.15 + sz], [sx * 0.85 * k, 4.1, -L * 0.15 + sz], 0.06, M.noir, true);
  boite(e, 2.0 * k, 0.08, 1.6, C, 0, 4.15, -L * 0.15, 0.04); gyrophare(e, 0, 4.2, -L * 0.15 + 0.5);
  // convoyeur de chargement à l'avant, relevé
  const lc = longueur - L;
  const cv = new THREE.Group(); cv.position.set(0, 1.3, L / 2 - 0.2); cv.rotation.x = -0.28; e.add(cv);
  boite(cv, 0.9 * k, 0.5, lc, C, 0, 0, lc / 2, 0.03); boite(cv, 0.7 * k, 0.05, lc - 0.2, M.caoutchouc, 0, 0.27, lc / 2, 0.01);
  for (let i = 0; i < Math.floor(lc / 1.2); i++) barre(cv, [-0.45 * k, 0.25, i * 1.2 + 0.4], [0.45 * k, 0.25, i * 1.2 + 0.4], 0.04, M.acierSombre, true);
  return tourner(g, VERS_X);
}
// ------------------------------------------------------------------ Camions : variantes (couleur du 2D)
function camionCiterne({ L = 9.0, couleurCiterne = BASE, genre = 'citerne' } = {}) {
  const g = new THREE.Group();
  const avant = chassisCamion(g, L);
  cabineCamion(g, genre === 'citerne' ? '#e9ecef' : BASE, avant);
  const z1 = avant - 2.45, z0 = -L / 2 + 0.25, long = z1 - z0, C = peinture(couleurCiterne, { rugosite: 0.25, vernis: 0.8, metal: genre === 'citerne' ? 0.7 : 0.2 });
  const t = cylindre(g, 1.0, long, C, 'z', 0, 2.15, (z0 + z1) / 2, 32); t.scale.set(1.2, 1, 1); // citerne elliptique
  for (const z of [z0 + 0.05, z1 - 0.05]) { const f = ajouter(g, new THREE.SphereGeometry(1.0, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), C, 0, 2.15, z); f.scale.set(1.2, 1, 0.18); f.rotation.x = z < 0 ? -Math.PI / 2 : Math.PI / 2; }
  for (let i = 0; i < 3; i++) { cylindre(g, 0.25, 0.12, M.acier, 'y', 0, 3.2, z0 + long * (0.2 + i * 0.3), 18); } // trous d'homme
  barre(g, [0.9, 3.25, z0 + 0.4], [0.9, 3.25, z1 - 0.4], 0.04, M.acier, true);
  for (const z of [z0 + 0.6, z1 - 0.6]) barre(g, [0.9, 3.25, z], [0.9, 3.6, z], 0.04, M.acier, true);
  boite(g, 1.2, 0.8, 0.5, M.acierSombre, 1.0, 1.2, z0 + long * 0.55, 0.03); // armoire de pompe / compteur
  if (genre === 'bitume') { boite(g, 2.6, 0.2, 0.3, M.acierSombre, 0, 0.75, -L / 2 + 0.05, 0.02); for (let i = 0; i < 12; i++) cylindre(g, 0.03, 0.15, M.acier, 'y', -1.2 + i * 0.22, 0.62, -L / 2 + 0.05, 8); }
  const nom = { citerne: 'EAU', carburant: 'CARBURANT', bitume: 'ÉMULSION' }[genre];
  plaqueTexte(g, nom, 1.6, 0.4, 1.22, 2.15, (z0 + z1) / 2, Math.PI / 2, { fond: couleurCiterne, encre: genre === 'citerne' ? '#1b2b36' : '#ffffff' });
  return g;
}
function camionBalai() { // balayeuse : châssis 2 essieux, caisse à déchets, brosses latérales devant
  const g = new THREE.Group(), L = 6.45;
  const avant = chassisCamion(g, L, { deuxEssieux: true });
  cabineCamion(g, BASE, avant);
  const z1 = avant - 2.45, z0 = -L / 2 + 0.1, C = peinture(BASE, { rugosite: 0.3, vernis: 0.6 });
  profil(g, [[z0 - z1 + 0.2, 1.15], [0, 1.15], [0, 3.0], [z0 - z1 + 0.5, 3.0], [z0 - z1 + 0.15, 2.6]], 2.4, C, 0, 0.12).position.z = z1;
  for (const y of [1.6, 2.6]) boite(g, 2.42, 0.12, z1 - z0 - 0.3, peinture('#f4f4f0'), 0, y, (z0 + z1) / 2, 0.01);
  for (const sx of [-1, 1]) { const b = cylindre(g, 0.45, 0.12, peinture('#8a5a2b', { rugosite: 1 }), 'y', sx * 1.25, 0.08, avant - 0.6, 20); void b; barre(g, [sx * 0.8, 0.6, avant - 0.9], [sx * 1.2, 0.2, avant - 0.6], 0.06, M.acierSombre); }
  boite(g, 1.6, 0.3, 0.6, M.acierSombre, 0, 0.3, avant - 2.6, 0.03); // suceur
  gyrophare(g, 0, 3.05, (z0 + z1) / 2);
  return g;
}
function fourgonBenne() { // camionnette (type Iveco Daily) avec petite benne
  const g = new THREE.Group(), L = 5.63, BL = peinture('#f1f2f0', { rugosite: 0.25, vernis: 0.8 });
  boite(g, 0.85, 0.2, L - 0.3, M.noir, 0, 0.6, 0, 0.02);
  for (const [z, jum] of [[L / 2 - 0.9, false], [-L / 2 + 1.25, true]]) for (const sx of [-1, 1]) roue(g, 0.36, 0.22, sx * (jum ? 0.8 : 0.85), z, { jumelee: jum, cote: sx });
  const c = new THREE.Group(); c.position.z = L / 2; g.add(c);
  profil(c, [[-1.6, 0.6], [-0.05, 0.6], [0, 1.15], [-0.55, 1.65], [-0.75, 2.35], [-1.6, 2.38]], 2.0, BL, 0, 0.12);
  vitre(c, 1.8, 0.75, 0, 1.92, -0.66, 'z+', 0.75);
  for (const sx of [-1, 1]) { vitre(c, 0.8, 0.55, sx * 1.005, 1.85, -1.1, sx > 0 ? 'x+' : 'x-'); retroviseur(c, sx * 1.0, 1.7, -0.75, sx); boite(c, 0.3, 0.12, 0.04, M.phare, sx * 0.7, 1.05, -0.03, 0.02); }
  boite(c, 1.0, 0.25, 0.04, peinture('#24282c'), 0, 0.95, -0.01, 0.02); boite(c, 2.05, 0.22, 0.12, peinture('#2a2e33'), 0, 0.68, 0, 0.04);
  const b = new THREE.Group(); b.position.set(0, 0.85, -L / 2 + 0.05); g.add(b); const C = peinture('#9aa0a6', { metal: 0.6, rugosite: 0.4 });
  boite(b, 2.1, 0.08, 3.4, C, 0, 0, 1.7, 0.01);
  for (const sx of [-1, 1]) boite(b, 0.04, 0.42, 3.4, C, sx * 1.03, 0.25, 1.7, 0.01);
  boite(b, 2.1, 0.42, 0.04, C, 0, 0.25, 0, 0.01); boite(b, 2.1, 0.7, 0.04, C, 0, 0.4, 3.4, 0.01);
  for (const sx of [-1, 1]) boite(b, 0.14, 0.1, 0.04, M.feuRouge, sx * 0.9, -0.1, -0.03, 0.01);
  return g;
}
function camionToupieDepliee() { const g = camionToupie(); const ch = new THREE.Group(); ch.position.set(0, 1.6, -4.6); ch.rotation.x = -0.12; g.add(ch); for (let i = 0; i < 3; i++) { const s = new THREE.Shape(); s.moveTo(-0.22, 0.15); s.lineTo(-0.2, 0); s.lineTo(0.2, 0); s.lineTo(0.22, 0.15); s.lineTo(0.18, 0.15); s.lineTo(0.17, 0.04); s.lineTo(-0.17, 0.04); s.lineTo(-0.18, 0.15); s.closePath(); const geo = new THREE.ExtrudeGeometry(s, { depth: 2.2, bevelEnabled: false }); const m = ajouter(ch, geo, M.acier, 0, 0, -i * 2.25); m.rotation.y = Math.PI; } return g; }
function camionPompe(o = {}) { // camion pompe à béton : mât en 4 bras (déplié vers +y, longueur et rotation du bloc), stabilisateurs sortis
  const g = new THREE.Group(), L = 11.0, avant = chassisCamion(g, L);
  cabineCamion(g, '#f1f2f0', avant);
  const C = peinture(BASE, { rugosite: 0.3, vernis: 0.6 }), G = GRIS_ENGIN();
  for (const sz of [avant - 2.8, -L / 2 + 1.0]) for (const sx of [-1, 1]) { barre(g, [sx * 0.6, 1.1, sz], [sx * 3.6, 0.3, sz], 0.25, C); boite(g, 0.5, 0.08, 0.5, M.acierSombre, sx * 3.65, 0.04, sz, 0.02); }
  boite(g, 2.4, 0.9, 1.8, G, 0, 1.55, -L / 2 + 0.9, 0.05); // pompe et trémie à l'arrière
  ajouter(g, new THREE.CylinderGeometry(0.75, 0.45, 0.6, 16, 1, true), M.acier, 0, 2.3, -L / 2 + 0.7).material.side = THREE.DoubleSide;
  cylindre(g, 0.7, 0.6, C, 'y', 0, 1.8, avant - 3.2, 24);
  const deploye = o.deploye !== false, Lm = Math.max(16, Number(o.longueur) || 28), t = new THREE.Group(); t.position.set(0, 2.1, avant - 3.2); t.rotation.y = Math.PI + ((Number(o.tourelle) || 0) * Math.PI) / 180; g.add(t);
  const bras = deploye ? [[0.85, Lm * 0.28], [-0.25, Lm * 0.26], [-0.35, Lm * 0.24], [-0.3, Lm * 0.22]] : [[0.05, 7.5], [Math.PI - 0.05, 7.0], [-Math.PI + 0.08, 6.5], [Math.PI - 0.1, 4.0]];
  let par = t;
  bras.forEach(([a, l], i) => { const b2 = new THREE.Group(); if (i) b2.position.z = bras[i - 1][1]; b2.rotation.x = -a; par.add(b2); boite(b2, 0.32 - i * 0.04, 0.42 - i * 0.05, l, C, 0, 0, l / 2, 0.03); barre(b2, [0.2, 0.15, 0.2], [0.2, 0.15, l - 0.2], 0.12, M.acierSombre, true); par = b2; });
  if (deploye) { const tuyau = new THREE.Group(); tuyau.position.z = bras[3][1]; par.add(tuyau); barre(tuyau, [0, 0, 0], [0, -3.0, 0.2], 0.14, M.caoutchouc, true); }
  return g;
}
function tracteurBenne() { // tracteur agricole (avant −y = +z) + remorque benne verte (2D : vert)
  const g = new THREE.Group(), B = peinture('#2b56a6', { rugosite: 0.3, vernis: 0.7 }), V = peinture('#2e8b3e', { rugosite: 0.4, vernis: 0.4 });
  const tr = new THREE.Group(); tr.position.z = 3.8; g.add(tr);
  for (const sx of [-1, 1]) { roue(tr, 0.78, 0.5, sx * 0.95, -0.7, { crampons: 'chantier', cote: sx }); roue(tr, 0.5, 0.35, sx * 0.85, 1.6, { crampons: 'chantier', cote: sx }); }
  profil(tr, [[-0.4, 0.9], [2.3, 0.9], [2.35, 1.6], [2.0, 1.75], [-0.4, 1.8]], 1.0, B, 0, 0.08); // capot
  for (let i = 0; i < 5; i++) boite(tr, 0.7, 0.04, 0.03, M.noir, 0, 1.0 + i * 0.12, 2.36, 0.005);
  cabineEngin(tr, 1.5, 1.6, 1.5, 0, 1.2, -0.7, { couleur: B });
  for (const sx of [-1, 1]) boite(tr, 0.55, 0.06, 1.2, B, sx * 0.95, 1.6, -0.7, 0.02);
  cylindre(tr, 0.06, 0.6, M.acier, 'y', 0.35, 2.05, 1.6, 10); gyrophare(tr, 0, 2.86, -0.7);
  barre(g, [0, 0.7, 2.2], [0, 0.7, 1.6], 0.12, M.acierSombre); // attelage
  const rm = new THREE.Group(); rm.position.z = -1.6; g.add(rm);
  for (const z of [-0.6, 0.6]) for (const sx of [-1, 1]) roue(rm, 0.55, 0.4, sx * 1.05, z, { crampons: 'chantier', cote: sx });
  boite(rm, 1.0, 0.25, 4.8, M.noir, 0, 0.95, 0, 0.02); barre(rm, [0, 0.95, 2.4], [0, 0.7, 3.2], 0.14, M.noir);
  boite(rm, 2.4, 0.1, 5.0, V, 0, 1.2, 0, 0.02);
  for (const sx of [-1, 1]) { boite(rm, 0.06, 0.9, 5.0, V, sx * 1.18, 1.7, 0, 0.01); for (let i = 0; i < 6; i++) boite(rm, 0.04, 0.85, 0.06, peinture('#256f32'), sx * 1.21, 1.7, -2.3 + i * 0.92, 0.005); }
  for (const z of [-2.5, 2.5]) boite(rm, 2.4, 0.9, 0.06, V, 0, 1.7, z, 0.01);
  for (const sx of [-1, 1]) boite(rm, 0.16, 0.1, 0.04, M.feuRouge, sx * 1.0, 1.05, -2.55, 0.01);
  return g;
}
function voiture() { // berline / break compact (avant −y = +z), couleur du bloc
  const g = new THREE.Group(), C = peinture(BASE, { rugosite: 0.18, vernis: 1, metal: 0.4 }), L = 4.15, l = 1.8;
  profil(g, [[-L / 2, 0.32], [L / 2, 0.32], [L / 2 + 0.02, 0.62], [L / 2 - 0.25, 0.78], [L / 2 - 0.95, 0.9], [-L / 2 + 0.6, 0.95], [-L / 2, 0.82]], l, C, 0, 0.12);
  profil(g, [[L / 2 - 0.95, 0.88], [L / 2 - 1.75, 1.42], [-L / 2 + 0.55, 1.44], [-L / 2 + 0.2, 0.92]], l - 0.18, C, 0, 0.1);
  vitre(g, l - 0.35, 0.62, 0, 1.15, L / 2 - 1.33, 'z+', 0.95); vitre(g, l - 0.35, 0.48, 0, 1.17, -L / 2 + 0.36, 'z-', 0.55);
  for (const sx of [-1, 1]) { vitre(g, 2.0, 0.42, sx * (l / 2 - 0.085), 1.16, -0.25, sx > 0 ? 'x+' : 'x-'); boite(g, 0.03, 0.03, 0.15, M.chrome, sx * (l / 2 + 0.01), 0.82, 0.25, 0.01); boite(g, 0.03, 0.03, 0.15, M.chrome, sx * (l / 2 + 0.01), 0.82, -0.75, 0.01); boite(g, 0.1, 0.1, 0.15, C, sx * (l / 2 + 0.05), 1.0, L / 2 - 1.2, 0.03); }
  for (const z of [L / 2 - 0.8, -L / 2 + 0.75]) for (const sx of [-1, 1]) roue(g, 0.32, 0.22, sx * 0.78, z, { cote: sx, crampons: 'route' });
  for (const sx of [-1, 1]) { boite(g, 0.42, 0.12, 0.05, M.phare, sx * 0.6, 0.68, L / 2 - 0.02, 0.03); boite(g, 0.35, 0.1, 0.05, M.feuRouge, sx * 0.62, 0.82, -L / 2 + 0.02, 0.03); }
  boite(g, 0.9, 0.18, 0.04, peinture('#1d2023'), 0, 0.5, L / 2 + 0.005, 0.03); boite(g, 0.5, 0.12, 0.02, peinture('#f4f4f0'), 0, 0.42, -L / 2 - 0.01, 0.005);
  return g;
}
function benneBeton() { // benne à béton pour grue : cône, cadre, levier de vidange, anneau de levage
  const g = new THREE.Group(), C = peinture(BASE, { rugosite: 0.35, vernis: 0.5 });
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; barre(g, [Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55], [Math.cos(a) * 0.6, 0.55, Math.sin(a) * 0.6], 0.06, M.acierSombre); }
  ajouter(g, new THREE.CylinderGeometry(0.72, 0.2, 0.9, 24, 1, true), C, 0, 1.0, 0).material.side = THREE.DoubleSide;
  cylindre(g, 0.72, 0.55, C, 'y', 0, 1.72, 0, 24).material = new THREE.MeshPhysicalMaterial({ color: BASE, side: THREE.DoubleSide, roughness: 0.35 });
  ajouter(g, new THREE.TorusGeometry(0.72, 0.04, 8, 28), M.acierSombre, 0, 2.0, 0).rotation.x = Math.PI / 2;
  barre(g, [-0.72, 2.0, 0], [0, 2.6, 0], 0.05, M.acierSombre); barre(g, [0.72, 2.0, 0], [0, 2.6, 0], 0.05, M.acierSombre);
  ajouter(g, new THREE.TorusGeometry(0.1, 0.025, 6, 14), M.acier, 0, 2.7, 0);
  barre(g, [0.3, 0.6, 0], [0.95, 1.1, 0.2], 0.04, M.feuRouge, true); cylindre(g, 0.22, 0.25, M.acierSombre, 'y', 0, 0.45, 0, 16);
  return g;
}
// ------------------------------------------------------------------ Grues : à tour (flat-top, d'après la 172 EC-B), automontante, mobile
// 0.386.0 : crochet = { visible, rayon } (case « Crochet » du bandeau) : décoché = ni chariot, ni câbles, ni moufle.
function grueTour({ fleche = 40, hauteur = 30, contreFleche = 13.4, mat = 1.68, automontante = false, crochet = null, rotationFleche = 0 } = {}) {
  const g = new THREE.Group(), JA = peinture(BASE, { rugosite: 0.45, metal: 0.35 }), BETON = peinture('#9c9d98', { rugosite: 0.95, vernis: 0 });
  const W = mat, Hm = hauteur + 2.5;
  if (automontante) { boite(g, 4.5, 0.6, 4.5, JA, 0, 0.3, 0, 0.05); for (const [x, z] of [[1.6, 1.6], [-1.6, 1.6], [1.6, -1.6], [-1.6, -1.6]]) boite(g, 1.2, 1.1, 1.2, BETON, x, 1.15, z, 0.04); }
  else { for (const r0 of [0, Math.PI / 2]) boite(g, 3.8, 0.35, 0.4, JA, 0, 0.18, 0, 0.02).rotation.y = r0; for (const [x, z] of [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) boite(g, 1.0, 0.9, 1.0, BETON, x, 0.8, z, 0.03); }
  const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [(u * W) / 2, (v * W) / 2]);
  for (const [x, z] of c) barre(g, [x, 0.3, z], [x, Hm, z], 0.13, JA);
  for (let y = 0.3; y < Hm - 0.5; y += 3.9) for (let s2 = 0; s2 < 4; s2++) { const [x1, z1] = c[s2], [x2, z2] = c[(s2 + 1) % 4], mx = (x1 + x2) / 2, mz = (z1 + z2) / 2; barre(g, [x1, y, z1], [x2, y, z2], 0.07, JA); barre(g, [x1, y, z1], [mx, y + 1.95, mz], 0.06, JA); barre(g, [mx, y + 1.95, mz], [x2, y + 3.9, z2], 0.06, JA); barre(g, [x2, y, z2], [mx, y + 1.95, mz], 0.06, JA); barre(g, [mx, y + 1.95, mz], [x1, y + 3.9, z1], 0.06, JA); }
  const t = new THREE.Group(); t.position.y = Hm; t.rotation.y = ((Number(rotationFleche) || 0) * Math.PI) / 180; g.add(t); // 0.443.0 (n° 121) : seul le haut suit « Rotation flèche »
  cylindre(t, 1.2, 0.5, JA, 'y', 0, 0.25, 0, 28); boite(t, 5.5, 0.4, 2.3, JA, 0.4, 0.7, 0, 0.03);
  if (!automontante) { boite(t, 2.4, 2.3, 2.09, peinture('#f4f5f2', { rugosite: 0.4 }), 1.4, -0.65, 1.95, 0.05); vitre(t, 1.95, 1.5, 2.62, -0.45, 1.95, 'x+'); }
  boite(t, 2.3, 1.2, 2.0, peinture('#d9dcd8'), -2.2, 1.5, 0, 0.04); cylindre(t, 0.45, 1.6, M.acierSombre, 'z', -4.5, 1.45, 0, 20);
  const treillis = (x0, x1, h0, h1, larg) => { const n = Math.max(2, Math.round(Math.abs(x1 - x0) / 2)); const P = (i, s2) => { const x = x0 + ((x1 - x0) * i) / n, h = h0 + ((h1 - h0) * i) / n; return s2 === 0 ? [x, 0.9 + h, 0] : [x, 0.9, (s2 * larg) / 2]; }; for (const s2 of [-1, 1]) barre(t, P(0, s2), P(n, s2), 0.14, JA); barre(t, P(0, 0), P(n, 0), 0.14, JA); for (let i = 0; i <= n; i++) { barre(t, P(i, -1), P(i, 1), 0.06, JA); if (i < n) for (const s2 of [-1, 1]) { barre(t, P(i, s2), P(i + 1, 0), 0.07, JA); barre(t, P(i + 1, s2), P(i + 1, 0), 0.05, JA); } } };
  treillis(1.06, 1.06 + fleche, 2.3, 1.3, 1.2); treillis(-0.6, -contreFleche, 1.6, 1.0, 2.3);
  boite(t, contreFleche - 1.2, 0.05, 2.0, peinture('#7b8085', { metal: 0.6 }), -(contreFleche + 1.2) / 2, 0.95, 0, 0.01);
  [3.15, 3.15, 3.15, 3.15, 2.0].forEach((h, i) => boite(t, 0.28, h, 2.1, BETON, -contreFleche + 0.4 + i * 0.3, 1.0 - h / 2, 0, 0.01));
  if (crochet?.visible !== false) {
    const xc = Math.min(fleche, Math.max(3, crochet?.rayon ?? fleche * 0.55)); boite(t, 1.6, 0.35, 1.3, M.acierSombre, xc, 0.55, 0, 0.02);
    for (const sz of [-0.25, 0.25]) barre(t, [xc, 0.55, sz], [xc, -Hm + 9, sz], 0.025, M.noir, true);
    boite(t, 0.7, 0.9, 0.45, peinture('#c72b2b'), xc, -Hm + 8.6, 0, 0.03);
  }
  return g;
}
function grueMobile(o = {}) { // grue mobile tout-terrain : porteur 4 essieux, stabilisateurs, tourelle, flèche télescopique vers +x
  const g = new THREE.Group(), C = peinture(BASE, { rugosite: 0.3, vernis: 0.6 }), G = GRIS_ENGIN();
  const t0 = Number(o.tonnes) || 100, k = Math.max(0.7, Math.min(1.4, Math.sqrt(t0 / 100)));
  const e = new THREE.Group(); e.scale.setScalar(k); e.rotation.y = Math.PI / 2; g.add(e);
  boite(e, 2.5, 1.1, 12.5, C, 0, 1.25, 0, 0.08);
  for (const z of [4.2, 2.6, -2.6, -4.2]) for (const sx of [-1, 1]) roue(e, 0.65, 0.55, sx * 1.05, z, { crampons: 'chantier', cote: sx });
  const cab = new THREE.Group(); cab.position.set(-0.6, 1.3, 6.0); e.add(cab); boite(cab, 1.2, 1.6, 1.4, C, 0, 0.8, 0, 0.08); vitre(cab, 1.0, 0.9, 0, 1.1, 0.71, 'z+', 0.1);
  for (const z of [5.0, -5.0]) for (const sx of [-1, 1]) { barre(e, [sx * 1.2, 1.0, z], [sx * 3.6, 0.3, z], 0.3, C); boite(e, 0.6, 0.1, 0.6, M.acierSombre, sx * 3.6, 0.05, z, 0.02); }
  const t = new THREE.Group(); t.position.set(0, 1.8, -2.0); t.rotation.y = Math.PI - ((Number(o.tourelle) || 0) * Math.PI) / 180; e.add(t);
  boite(t, 2.5, 1.3, 4.5, C, 0, 0.65, 0.8, 0.08); boite(t, 2.6, 1.3, 1.2, G, 0, 0.65, 2.9, 0.05); // contrepoids
  boite(t, 0.9, 1.5, 1.3, C, 1.0, 1.35, -0.6, 0.06); vitre(t, 0.8, 0.9, 1.0, 1.6, -1.26, 'z-');
  const L = Math.max(15, Number(o.fleche) || 25), fl = new THREE.Group(); fl.position.set(-0.3, 1.5, 1.0); fl.rotation.x = Math.PI + 0.7; t.add(fl);
  for (let i = 0; i < 4; i++) boite(fl, 1.0 - i * 0.12, 1.1 - i * 0.12, L / 3.4, i ? peinture('#e4e6e8') : C, 0, 0, i * L / 4 + L / 6.8, 0.04);
  verin(t, [-0.3, 0.6, -0.5], [-0.3, 3.5, -3.0], 0.18);
  // 0.382.0 : le crochet pend à la verticale sous le bout de la flèche (il était dans le repère penché de la flèche)
  g.updateMatrixWorld(true);
  const bout = g.worldToLocal(fl.localToWorld(new THREE.Vector3(0, -0.4, L * 0.98)));
  if (o.crochet?.visible === false) return g; // 0.386.0 : crochet décoché
  const yC = Math.max(1.5, bout.y - 9);
  barre(g, [bout.x - 0.08, bout.y, bout.z], [bout.x - 0.08, yC + 0.5, bout.z], 0.03, M.noir, true); barre(g, [bout.x + 0.08, bout.y, bout.z], [bout.x + 0.08, yC + 0.5, bout.z], 0.03, M.noir, true);
  boite(g, 0.6, 0.8, 0.5, peinture('#c72b2b'), bout.x, yC, bout.z, 0.03);
  ajouter(g, new THREE.TorusGeometry(0.16, 0.05, 8, 16, Math.PI * 1.5), M.acier, bout.x, yC - 0.6, bout.z);
  return g;
}


// ================================================================== 3e lot (0.382.0) : d'après les photos du 01.12
// (Hamm HD 90i VV, HD 80i, HP 180i, HC 160i ; Wacker Neuson DW50 ; Morooka MST-110CR ; Vögele Super 800 / 1900 ;
// Wirtgen W 50 / W 100 / W 200 ; Iveco Daily plateau ; citadine / compacte type Clio / Mégane). Formes générales, sans logo.

/** Cadre latéral d'une bille Hamm (plaque épaisse autour du bout de la bille, grand trou rond qui laisse voir le moyeu). */
function cadreBille(parent, x, zc, R, J) {
  const s = new THREE.Shape();
  s.moveTo(zc - R - 0.12, 0.25); s.lineTo(zc - R - 0.12, R + 0.55); s.quadraticCurveTo(zc - R - 0.1, R * 2 + 0.25, zc - 0.2, R * 2 + 0.3);
  s.lineTo(zc + R + 0.05, R * 2 + 0.3); s.lineTo(zc + R + 0.15, R + 0.4); s.lineTo(zc + R + 0.15, 0.25); s.closePath();
  const trou = new THREE.Path(); trou.absarc(zc, R, R * 0.55, 0, Math.PI * 2, true); s.holes.push(trou);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 20 });
  geo.translate(0, 0, -0.045); geo.rotateY(-Math.PI / 2);
  ajouter(parent, geo, J, x, 0, 0);
  cylindre(parent, R * 0.42, 0.12, M.acierSombre, 'x', x, R, zc, 22); // moteur de translation dans la bille
}
/** Bille lisse (cylindre acier) avec racloir. */
function bille(parent, R, L, zc) { cylindre(parent, R, L, peinture('#8b9298', { metal: 0.8, rugosite: 0.35 }), 'x', 0, R, zc, 48); boite(parent, L, 0.05, 0.1, M.acierSombre, 0, R * 1.05, zc + (zc > 0 ? R * 0.95 : -R * 0.95), 0.01); }

/** Compacteur Hamm articulé (2D 1,86 × 4,30) : avant (+z) = bille ; arrière = bille (tandem) ou 4 pneus (mixte). */
function rouleauHamm({ arriere = 'bille', cabine = true } = {}) {
  const g = new THREE.Group(), J = JAUNE(), G = peinture('#3a3e43', { rugosite: 0.5, vernis: 0.2 }), R = 0.6, Lb = 1.68, zb = 1.45;
  bille(g, R, Lb, zb);
  for (const sx of [-1, 1]) cadreBille(g, sx * 0.9, zb, R, J);
  if (arriere === 'bille') { bille(g, R, Lb, -zb); for (const sx of [-1, 1]) cadreBille(g, sx * 0.9, -zb, R, J); }
  else { for (let i = 0; i < 4; i++) roue(g, 0.55, 0.38, -0.6 + i * 0.4, -zb, { crampons: 'route' }); for (const sx of [-1, 1]) boite(g, 0.09, 0.95, 1.4, J, sx * 0.9, 0.85, -zb, 0.03); boite(g, 1.86, 0.08, 1.35, J, 0, 1.3, -zb, 0.03); }
  // capots au-dessus des billes (gris foncé, inclinés vers l'extérieur) : réservoirs d'eau et moteur
  profil(g, [[0.55, 1.1], [zb + R + 0.1, 1.1], [zb + R + 0.15, 1.3], [zb + 0.1, 1.55], [0.55, 1.6]], 1.72, G, 0, 0.1);
  profil(g, [[-zb - R - 0.15, 1.1], [-0.55, 1.1], [-0.55, 1.65], [-zb, 1.6], [-zb - R - 0.15, 1.35]], 1.72, G, 0, 0.1);
  for (let i = 0; i < 6; i++) boite(g, 1.0, 0.02, 0.05, M.noir, 0, 1.62 - i * 0.012, -0.8 - i * 0.14, 0.004);
  // châssis central (articulation) et plate-forme
  boite(g, 1.2, 0.55, 1.1, J, 0, 0.85, 0, 0.06); boite(g, 1.5, 0.1, 1.2, G, 0, 1.15, 0, 0.03);
  for (const sx of [-1, 1]) { boite(g, 0.05, 0.4, 0.9, J, sx * 0.78, 0.85, 0, 0.02); boite(g, 0.03, 0.06, 0.6, M.noir, sx * 0.8, 0.95, 0, 0.005); }
  // poste : cabine vitrée ou siège + arceau
  if (cabine) { cabineEngin(g, 1.35, 1.55, 1.3, 0, 1.2, 0, { couleur: peinture('#e8eaec', { rugosite: 0.3 }) }); retroviseur(g, 0.7, 2.5, 0.6, 1); retroviseur(g, -0.7, 2.5, 0.6, -1); gyrophare(g, 0.4, 2.85, -0.4); }
  else { boite(g, 0.45, 0.1, 0.45, M.noir, 0, 1.3, -0.15, 0.04); boite(g, 0.45, 0.45, 0.1, M.noir, 0, 1.55, -0.38, 0.04); boite(g, 0.25, 0.5, 0.25, G, 0, 1.45, 0.35, 0.04); cylindre(g, 0.15, 0.03, M.noir, 'z', 0, 1.75, 0.28, 18).rotation.x = -0.7; for (const sx of [-1, 1]) barre(g, [sx * 0.6, 1.2, -0.55], [sx * 0.6, 2.2, -0.55], 0.06, M.noir, true); barre(g, [-0.6, 2.2, -0.55], [0.6, 2.2, -0.55], 0.06, M.noir, true); gyrophare(g, 0, 2.23, -0.55); }
  for (const sx of [-1, 1]) { boite(g, 0.16, 0.08, 0.04, M.phare, sx * 0.5, 1.45, zb + R + 0.17, 0.02); boite(g, 0.12, 0.06, 0.04, M.feuRouge, sx * 0.55, 1.35, -zb - R - 0.17, 0.01); }
  return g;
}
/** Petit tandem 2 t sans cabine (2D 1,15 × 2,32) : billes de 1,0 m, poste ouvert, arceau rabattable. */
function petitTandem() {
  const g = new THREE.Group(), J = JAUNE(), G = peinture('#3a3e43', { rugosite: 0.5 }), R = 0.3, Lb = 1.0, zb = 0.82;
  for (const z of [zb, -zb]) { bille(g, R, Lb, z); for (const sx of [-1, 1]) boite(g, 0.06, 0.55, 0.8, J, sx * 0.55, 0.45, z, 0.03); }
  profil(g, [[-1.15, 0.6], [1.15, 0.6], [1.12, 0.78], [0.5, 0.95], [-0.5, 0.95], [-1.12, 0.8]], 1.12, J, 0, 0.08);
  boite(g, 0.4, 0.1, 0.4, M.noir, 0, 1.0, -0.1, 0.04); boite(g, 0.4, 0.38, 0.08, M.noir, 0, 1.2, -0.3, 0.03);
  boite(g, 0.2, 0.35, 0.2, G, 0, 1.12, 0.3, 0.03); cylindre(g, 0.13, 0.03, M.noir, 'z', 0, 1.33, 0.24, 16).rotation.x = -0.7;
  for (const sx of [-1, 1]) barre(g, [sx * 0.5, 0.9, -0.45], [sx * 0.5, 1.8, -0.45], 0.05, M.noir, true);
  barre(g, [-0.5, 1.8, -0.45], [0.5, 1.8, -0.45], 0.05, M.noir, true);
  return g;
}
/** Compacteur à pneus Hamm HP 180i (2D 1,86 × 4,30) : caisson long, 4 pneus lisses devant et 4 derrière, cabine. */
function compacteurPneus() {
  const g = new THREE.Group(), J = JAUNE(), G = peinture('#3a3e43', { rugosite: 0.5 });
  for (const z of [1.45, -1.45]) for (let i = 0; i < 4; i++) roue(g, 0.55, 0.38, -0.6 + i * 0.4 + (z > 0 ? -0.05 : 0.05), z, { crampons: 'route', jante: M.acierSombre });
  profil(g, [[-2.1, 0.75], [2.1, 0.75], [2.15, 1.05], [1.9, 1.45], [-1.95, 1.5], [-2.15, 1.2]], 1.86, J, 0, 0.12); // caisson (lest et réservoirs)
  for (const z of [2.05, -2.05]) boite(g, 1.9, 0.35, 0.25, G, 0, 0.75, z, 0.05); // pare-chocs gris
  profil(g, [[0.6, 1.45], [1.95, 1.45], [2.0, 1.55], [0.7, 1.75]], 1.6, G, 0, 0.06); // capot avant gris
  for (const sx of [-1, 1]) { boite(g, 0.04, 0.5, 1.0, JAUNE_SOMBRE(), sx * 0.94, 1.1, -0.8, 0.01); for (let i = 0; i < 3; i++) boite(g, 0.03, 0.03, 0.4, M.noir, sx * 0.95, 1.0 + i * 0.12, 0.8, 0.005); }
  cabineEngin(g, 1.5, 1.55, 1.5, 0, 1.5, -0.35, { couleur: peinture('#e8eaec', { rugosite: 0.3 }) });
  retroviseur(g, 0.8, 2.75, 0.3, 1); retroviseur(g, -0.8, 2.75, 0.3, -1); gyrophare(g, 0.45, 3.1, -0.8);
  for (const sx of [-1, 1]) { boite(g, 0.18, 0.1, 0.04, M.phare, sx * 0.6, 1.25, 2.18, 0.02); boite(g, 0.14, 0.08, 0.04, M.feuRouge, sx * 0.65, 1.2, -2.18, 0.01); }
  return g;
}
/** Compacteur monocylindre (terrassement) type Hamm HC 160i : bille de 2,14 m devant dans un cadre, articulation, arrière à 2 gros pneus. */
export function compacteurMonocylindre() {
  const g = new THREE.Group(), J = JAUNE(), G = peinture('#3a3e43', { rugosite: 0.5 }), R = 0.76, zb = 1.75;
  bille(g, R, 2.14, zb);
  for (const sx of [-1, 1]) { boite(g, 0.12, 1.1, 1.7, J, sx * 1.14, 0.95, zb, 0.04); cylindre(g, 0.35, 0.16, M.acierSombre, 'x', sx * 1.18, R, zb, 20); }
  profil(g, [[zb - 0.95, 1.55], [zb + 0.9, 1.55], [zb + 0.95, 1.9], [zb - 0.85, 1.95]], 2.4, J, 0, 0.08); // traverse du cadre (capot de la bille)
  plaqueTexte(g, 'HC', 0.4, 0.2, 1.21, 1.2, zb, Math.PI / 2, { fond: BASE, encre: '#1b1b1b' });
  boite(g, 0.8, 0.6, 0.9, G, 0, 0.95, 0.55, 0.06); // articulation
  // arrière : châssis, 2 pneus à gros crampons, capot moteur incliné vers l'arrière, cabine au-dessus de l'essieu avant
  for (const sx of [-1, 1]) roue(g, 0.8, 0.6, sx * 0.85, -1.35, { crampons: 'chantier', cote: sx });
  profil(g, [[-2.45, 0.7], [0.15, 0.7], [0.15, 1.55], [-1.6, 1.7], [-2.45, 1.45]], 1.15, J, 0, 0.1);
  for (let i = 0; i < 6; i++) boite(g, 0.8, 0.02, 0.05, M.noir, 0, 1.68 - i * 0.03, -1.0 - i * 0.18, 0.005);
  for (const sx of [-1, 1]) boite(g, 0.65, 0.08, 1.6, J, sx * 0.85, 1.65, -1.35, 0.03); // garde-boue
  cabineEngin(g, 1.4, 1.65, 1.4, 0, 1.6, -0.2, { couleur: G });
  retroviseur(g, 0.75, 2.9, 0.4, 1); retroviseur(g, -0.75, 2.9, 0.4, -1); gyrophare(g, 0.45, 3.3, -0.6);
  for (const sx of [-1, 1]) boite(g, 0.14, 0.08, 0.04, M.feuRouge, sx * 0.45, 1.2, -2.48, 0.01);
  return g;
}
// ------------------------------------------------------------------ Dumper sur pneus 5 t type Wacker Neuson DW50 (benne avant +z)
function dumperDW50({ plein = true } = {}) {
  const g = new THREE.Group(), J = JAUNE(), G = peinture('#3a3e43', { rugosite: 0.5 }), R = 0.62;
  for (const sx of [-1, 1]) { roue(g, R, 0.48, sx * 0.79, 1.15, { crampons: 'chantier', cote: sx }); roue(g, R, 0.48, sx * 0.79, -1.2, { crampons: 'chantier', cote: sx }); }
  boite(g, 0.9, 0.45, 1.8, G, 0, 0.8, 0.9, 0.06); boite(g, 0.6, 0.5, 0.5, G, 0, 0.85, -0.1, 0.05); boite(g, 1.0, 0.5, 1.7, G, 0, 0.85, -1.1, 0.06);
  // benne frontale : fond arrondi, bord avant bas et renforcé, côtés hauts, protection au-dessus du poste
  const b = new THREE.Group(); b.position.set(0, 1.08, 1.05); g.add(b);
  { const s = new THREE.Shape(); s.moveTo(-0.95, 0.15); s.lineTo(0.55, 0.0); s.quadraticCurveTo(1.05, 0.05, 1.1, 0.6); s.lineTo(1.0, 0.72); s.lineTo(-0.85, 1.2); s.lineTo(-1.05, 1.1); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: 1.92, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 14 }); geo.translate(0, 0, -0.96); geo.rotateY(-Math.PI / 2); ajouter(b, geo, J); }
  boite(b, 2.05, 0.1, 0.12, JAUNE_SOMBRE(), 0, 0.68, 1.05, 0.02);
  for (const sx of [-1, 1]) for (const z of [-0.6, 0.0, 0.5]) boite(b, 0.04, 0.6, 0.08, JAUNE_SOMBRE(), sx * 1.0, 0.6 + (0.5 - z) * 0.25, z, 0.01);
  if (plein) { const gr = peinture('#8a7d6e', { rugosite: 1, metal: 0, vernis: 0 }); for (let i = 0; i < 8; i++) { const t = ajouter(b, new THREE.SphereGeometry(0.48, 12, 8), gr, -0.55 + (i % 3) * 0.55, 0.95, -0.55 + Math.floor(i / 3) * 0.55); t.scale.y = 0.5; } }
  verin(g, [0, 0.9, 0.3], [0, 1.4, 0.65], 0.07);
  // arrière : capot moteur arrondi, poste de conduite face à la benne, arceau 2 montants
  profil(g, [[-2.13, 0.95], [-0.45, 0.95], [-0.45, 1.4], [-1.2, 1.5], [-2.0, 1.45], [-2.15, 1.2]], 1.5, J, 0, 0.12);
  for (const sx of [-1, 1]) { boite(g, 0.6, 0.06, 1.1, G, sx * 0.79, 1.3, -1.2, 0.02); boite(g, 0.1, 0.07, 0.04, M.feuRouge, sx * 0.55, 1.15, -2.16, 0.01); }
  boite(g, 0.55, 0.12, 0.5, M.noir, 0, 1.55, -0.8, 0.05); boite(g, 0.55, 0.6, 0.14, M.noir, 0, 1.9, -1.08, 0.05);
  boite(g, 0.45, 0.6, 0.3, G, 0, 1.55, -0.25, 0.04); cylindre(g, 0.18, 0.035, M.noir, 'z', 0, 1.95, -0.32, 22).rotation.x = -0.65;
  for (const sx of [-1, 1]) barre(g, [sx * 0.68, 1.3, -1.3], [sx * 0.68, 2.65, -1.3], 0.1, G, true);
  barre(g, [-0.68, 2.65, -1.3], [0.68, 2.65, -1.3], 0.1, G, true); gyrophare(g, 0.4, 2.7, -1.3);
  for (const sx of [-1, 1]) boite(g, 0.14, 0.08, 0.05, M.phare, sx * 0.45, 2.5, -1.25, 0.02);
  return g;
}
// ------------------------------------------------------------------ Dumper sur chenilles type Morooka MST-110CR (benne +z, cabine −z)
function dumperMorooka() {
  const g = new THREE.Group(), J = JAUNE(), G = peinture('#33373b', { rugosite: 0.6 }), e = new THREE.Group(); g.add(e);
  // trains de chenilles caoutchouc avec bogies (6 galets doubles), barbotin avant, roue tendeur arrière
  for (const sx of [-1, 1]) { chenille(e, sx * 1.05, 3.7, 0.42, 0.7, { souple: true, couleurChassis: G }); for (let i = 0; i < 4; i++) { const z = -1.4 + i * 0.95; boite(e, 0.12, 0.22, 0.45, G, sx * 1.05 + sx * 0.38, 0.35, z, 0.02); } }
  boite(e, 1.4, 0.4, 4.2, G, 0, 1.1, 0, 0.05); cylindre(e, 0.9, 0.18, M.noir, 'y', 0, 1.38, 0, 28);
  const h = new THREE.Group(); h.position.y = 1.47; e.add(h);
  boite(h, 2.75, 0.2, 4.9, G, 0, 0.1, 0, 0.03); // plateau tournant
  // benne à l'arrière (+z) : grande caisse ouverte, côtés en trapèze avec une arête, bord haut renforcé
  { // benne ouverte : fond, 2 côtés en trapèze (avec une arête), paroi avant haute, arrière bas
    const cote2 = [[0.1, 0.2], [2.4, 0.2], [2.45, 1.0], [0.0, 1.55], [-0.1, 1.45]];
    for (const sx of [-1, 1]) profil(h, cote2, 0.06, J, sx * 1.35, 0.01);
    boite(h, 2.75, 0.06, 2.35, J, 0, 0.23, 1.25, 0.01);
    profil(h, [[-0.12, 0.2], [0.05, 0.2], [0.05, 1.55], [-0.12, 1.55]], 2.75, J, 0, 0.02);
    boite(h, 2.75, 0.75, 0.06, J, 0, 0.6, 2.42, 0.01);
    for (const sx of [-1, 1]) { boite(h, 0.04, 0.06, 2.4, JAUNE_SOMBRE(), sx * 1.39, 0.85, 1.25, 0.01); barre(h, [sx * 1.38, 1.55, 0.0], [sx * 1.38, 1.0, 2.45], 0.07, JAUNE_SOMBRE()); }
    const gr = peinture('#8a6d4b', { rugosite: 1, metal: 0, vernis: 0 }); for (let i = 0; i < 6; i++) { const t = ajouter(h, new THREE.SphereGeometry(0.6, 12, 8), gr, -0.6 + (i % 3) * 0.6, 0.65, 0.7 + Math.floor(i / 3) * 0.9); t.scale.y = 0.55; }
  }
  // capot moteur au milieu (grilles), cabine à l'avant droite, échelle
  boite(h, 1.6, 1.25, 1.6, J, -0.55, 0.82, -0.9, 0.06); for (let i = 0; i < 8; i++) boite(h, 0.02, 0.05, 0.9, M.noir, 0.26, 0.5 + i * 0.1, -0.9, 0.005);
  boite(h, 0.03, 0.7, 0.55, peinture('#2b2f33', { rugosite: 0.5 }), 0.26, 0.85, -1.45, 0.01);
  cylindre(h, 0.07, 0.4, M.acier, 'y', -0.9, 1.65, -0.5, 10);
  const cab = cabineEngin(h, 1.05, 1.75, 1.3, 0.85, 0.2, -1.75, { couleur: J }); void cab;
  for (let i = 0; i < 5; i++) boite(h, 0.35, 0.03, 0.04, J, 1.45, 0.0 - i * 0.25 + 0.9, -1.2, 0.005); // échelle
  barre(h, [1.6, -0.4, -1.1], [1.6, 1.1, -1.1], 0.04, J, true); barre(h, [1.3, -0.4, -1.1], [1.3, 1.1, -1.1], 0.04, J, true);
  retroviseur(h, 1.35, 1.6, -0.7, 1); gyrophare(h, 1.2, 2.1, -1.4); boite(h, 0.7, 0.08, 0.1, M.phare, 0.85, 2.0, -2.4, 0.02);
  return tourner(g, VERS_X);
}
// ------------------------------------------------------------------ Finisseurs Vögele (trémie +y, table −y) : Super 800 ouvert, Super 1900 avec toit
function finisseurVoegele({ grand = false } = {}) {
  const g = new THREE.Group(), J = JAUNE(), G = peinture('#4a5056', { rugosite: 0.5 }), k = grand ? 1 : 0.8, e = new THREE.Group(); e.scale.setScalar(k); g.add(e);
  for (const sx of [-1, 1]) chenille(e, sx * 1.0, 2.6, 0.3, 0.32, { souple: true, couleurChassis: G });
  boite(e, 1.75, 0.5, 3.6, G, 0, 0.75, 0.1, 0.05);
  // trémie à l'avant (+z) : fond, ailes rabattables inclinées, rouleaux de poussée
  boite(e, 1.4, 0.15, 1.8, J, 0, 0.95, 2.05, 0.02);
  for (const sx of [-1, 1]) { const a = boite(e, 0.9, 0.05, 1.8, J, sx * 1.05, 1.18, 2.05, 0.01); a.rotation.z = sx * -0.5; boite(e, 0.06, 0.55, 1.8, J, sx * 1.5, 1.25, 2.05, 0.01); boite(e, 0.85, 0.5, 0.06, J, sx * 1.12, 1.15, 2.95, 0.01); }
  boite(e, 3.0, 0.3, 0.12, G, 0, 0.55, 3.05, 0.02); for (const sx of [-0.55, 0.55]) cylindre(e, 0.11, 0.35, M.noir, 'z', sx, 0.55, 3.15, 12);
  // moteur et poste : capot gris au milieu, plate-forme, console(s), sièges
  profil(e, [[-0.7, 1.0], [1.15, 1.0], [1.15, 1.75], [0.95, 1.95], [-0.5, 2.0]], 1.5, G, 0, 0.08);
  for (const sx of [-1, 1]) boite(e, 0.15, 0.75, 1.6, J, sx * 0.85, 1.4, 0.2, 0.03); // flancs jaunes
  boite(e, 2.6, 0.1, 1.25, G, 0, 1.25, -0.95, 0.03);
  for (const sx of grand ? [-0.65, 0.65] : [0.45]) { boite(e, 0.5, 0.12, 0.5, M.noir, sx, 1.42, -1.05, 0.04); boite(e, 0.5, 0.5, 0.12, M.noir, sx, 1.72, -1.3, 0.04); boite(e, 0.55, 0.7, 0.3, G, sx, 1.6, -0.55, 0.04); }
  for (const sx of [-1, 1]) { barre(e, [sx * 1.3, 1.3, -1.6], [sx * 1.3, 2.3, -1.6], 0.04, M.acier, true); barre(e, [sx * 1.3, 2.3, -1.6], [sx * 1.3, 2.3, -0.4], 0.04, M.acier, true); }
  if (grand) { // toit (ErgoPlus) sur 4 montants, feux
    for (const sx of [-1, 1]) for (const z of [-1.55, -0.25]) barre(e, [sx * 1.25, 1.3, z], [sx * 1.25, 3.4, z], 0.07, M.noir, true);
    profil(e, [[-1.75, 3.4], [0.0, 3.4], [-0.1, 3.55], [-1.65, 3.55]], 2.7, J, 0, 0.04); gyrophare(e, 1.0, 3.58, -0.9); gyrophare(e, -1.0, 3.58, -0.9);
  }
  // table de répandage à l'arrière, vis répartitrices, marchepieds de la table
  boite(e, 3.0, 0.55, 0.75, J, 0, 0.5, -2.1, 0.04); boite(e, 3.0, 0.1, 0.25, peinture('#4a5056', { metal: 0.6 }), 0, 0.1, -1.85, 0.01);
  for (const sx of [-1, 1]) { boite(e, 0.06, 0.65, 0.7, J, sx * 1.53, 0.45, -2.1, 0.02); cylindre(e, 0.17, 1.2, M.acierSombre, 'x', sx * 0.75, 0.3, -1.6, 16); boite(e, 0.6, 0.5, 0.4, G, sx * 1.2, 1.0, -2.25, 0.03); }
  boite(e, 3.0, 0.05, 0.35, M.acier, 0, 0.82, -2.55, 0.005);
  return tourner(g, VERS_ARRIERE);
}
// ------------------------------------------------------------------ Fraiseuses Wirtgen (convoyeur à l'avant, vers +x) : W 50, W 100 (pneus), W 200 (chenilles, toit)
function fraiseuse({ modele = 'w100', longueur = 11.45, largeur = 2.38 } = {}) {
  const g = new THREE.Group(), C = JAUNE(), BL = peinture('#eef0f1', { rugosite: 0.35, vernis: 0.4 }), G = peinture('#4a5056', { rugosite: 0.5 }), e = new THREE.Group(); g.add(e);
  const k = largeur / 2.38, grand = modele === 'w200', petit = modele === 'w50';
  const L = grand ? 7.6 : petit ? 3.8 : 5.2; // machine sans le convoyeur (avant de la machine à +z)
  // train : pneus (W50 : 2 devant + 1 derrière ; W100 : 4) ou 4 chenilles (W200)
  if (grand) for (const z of [L * 0.33, -L * 0.36]) for (const sx of [-1, 1]) chenille(e, sx * 1.05 * k, 1.1, 0.3, 0.36, { souple: false });
  else { for (const sx of [-1, 1]) roue(e, petit ? 0.32 : 0.38, 0.32, sx * 0.72 * k, L * 0.34, { crampons: 'route', cote: sx }); if (petit) roue(e, 0.42, 0.42, 0.55 * k, -L * 0.36, { crampons: 'route', cote: 1 }); else for (const sx of [-1, 1]) roue(e, 0.45, 0.4, sx * 0.85 * k, -L * 0.36, { crampons: 'route', cote: sx }); }
  // caisse : châssis gris, carrosserie (couleur du bloc), grand capot moteur arrière avec grille, carter du rotor
  boite(e, 2.0 * k, 0.6, L, G, 0, 0.9, 0, 0.05);
  profil(e, [[-L / 2, 1.05], [L / 2 - 0.4, 1.05], [L / 2 - 0.2, 1.6], [L * 0.05, 1.75], [-L * 0.08, 2.55], [-L / 2 + 0.1, 2.55], [-L / 2, 2.3]], 2.25 * k, BL, 0, 0.12);
  boite(e, 2.1 * k, 0.12, 0.1, C, 0, 1.95, -L * 0.25, 0.01); for (const sx of [-1, 1]) boite(e, 0.02, 0.12, L * 0.55, C, sx * 1.13 * k, 2.0, -L * 0.15, 0.003); // bandes de couleur
  boite(e, 1.6 * k, 0.85, 0.04, G, 0, 1.85, -L / 2 - 0.01, 0.02); for (let i = 0; i < 7; i++) boite(e, 1.5 * k, 0.03, 0.03, M.noir, 0, 1.5 + i * 0.12, -L / 2 - 0.03, 0.003); // grille arrière
  for (const sx of [-1, 1]) boite(e, 0.12, 0.2, 0.04, M.feuRouge, sx * 0.9 * k, 1.25, -L / 2 - 0.02, 0.01);
  boite(e, (grand ? 2.4 : 2.2) * k, 0.85, 1.3, peinture('#3a3f44', { metal: 0.5 }), 0, 0.42, L * (petit ? -0.1 : 0.0), 0.03); // carter du rotor de fraisage
  // poste de conduite à l'avant, toit / pare-soleil
  boite(e, 1.9 * k, 0.12, 1.4, G, 0, 1.75, L * 0.3, 0.03); boite(e, 0.6, 0.8, 0.4, G, 0.3 * k, 2.2, L * 0.35, 0.04);
  for (const sx of [-1, 1]) for (const z of [L * 0.2, L * 0.42]) barre(e, [sx * 0.9 * k, 1.8, z], [sx * 0.9 * k, 3.6, z], 0.06, M.noir, true);
  profil(e, [[L * 0.15, 3.6], [L * 0.48, 3.6], [L * 0.46, 3.75], [L * 0.17, 3.75]], 2.0 * k, peinture('#3a3f44', { rugosite: 0.4 }), 0, 0.04);
  gyrophare(e, 0.7 * k, 3.78, L * 0.3); retroviseur(e, 0.95 * k, 2.9, L * 0.45, 1);
  // convoyeur de chargement replié / relevé à l'avant
  const lc = longueur - L, cv = new THREE.Group(); cv.position.set(0, 1.4, L / 2 - 0.1); cv.rotation.x = -0.3; e.add(cv);
  boite(cv, 0.85 * k, 0.45, lc, BL, 0, 0, lc / 2, 0.03); boite(cv, 0.65 * k, 0.05, lc - 0.2, M.caoutchouc, 0, 0.25, lc / 2, 0.01);
  for (let i = 0; i < Math.floor(lc / 1.1); i++) boite(cv, 0.9 * k, 0.06, 0.06, G, 0, -0.25, i * 1.1 + 0.5, 0.005);
  boite(cv, 0.9 * k, 0.6, 0.4, G, 0, 0.1, lc, 0.03);
  return tourner(g, VERS_X);
}
// ------------------------------------------------------------------ Iveco Daily plateau (2D 2,69 × 5,63, avant −y = +z) : cabine blanche, plateau alu
function ivecoPlateau() {
  const g = new THREE.Group(), L = 5.63, BL = peinture('#f3f4f2', { rugosite: 0.2, vernis: 0.9 }), NOIRB = peinture('#22262a', { rugosite: 0.5 });
  boite(g, 0.85, 0.2, L - 0.4, M.noir, 0, 0.62, -0.1, 0.02);
  roue(g, 0.37, 0.24, 0.85, L / 2 - 0.85, { cote: 1, jante: M.jante }); roue(g, 0.37, 0.24, -0.85, L / 2 - 0.85, { cote: -1, jante: M.jante });
  for (const sx of [-1, 1]) roue(g, 0.37, 0.2, sx * 0.78, -L / 2 + 1.35, { jumelee: true, cote: sx, jante: M.jante });
  // cabine : capot court incliné, grand pare-brise couché, toit, pare-chocs noir, calandre, phares étirés
  const c = new THREE.Group(); c.position.z = L / 2 + 0.05; g.add(c);
  profil(c, [[-1.75, 0.55], [-0.02, 0.55], [0.0, 0.95], [-0.2, 1.22], [-0.55, 1.35], [-0.95, 2.25], [-1.1, 2.4], [-1.75, 2.42]], 2.0, BL, 0, 0.13);
  vitre(c, 1.8, 0.85, 0, 1.82, -0.77, 'z+', 0.62);
  for (const sx of [-1, 1]) { vitre(c, 0.75, 0.55, sx * 1.005, 1.9, -1.25, sx > 0 ? 'x+' : 'x-'); boite(c, 0.01, 1.1, 0.02, M.noir, sx * 1.005, 1.25, -1.65, 0.003); boite(c, 0.03, 0.03, 0.18, M.noir, sx * 1.01, 1.45, -1.5, 0.005); retroviseur(c, sx * 1.0, 1.75, -0.8, sx); boite(c, 0.42, 0.16, 0.06, M.phare, sx * 0.68, 1.12, -0.1, 0.04).rotation.y = sx * 0.2; boite(c, 0.04, 0.06, 0.35, NOIRB, sx * 1.0, 0.95, -0.35, 0.01); }
  boite(c, 1.0, 0.28, 0.04, NOIRB, 0, 0.95, 0.0, 0.03); for (let i = 0; i < 3; i++) boite(c, 0.9, 0.025, 0.02, M.chrome, 0, 0.86 + i * 0.09, 0.02, 0.003);
  boite(c, 2.08, 0.35, 0.18, NOIRB, 0, 0.66, 0.02, 0.05);
  boite(c, 2.04, 0.08, 1.6, NOIRB, 0, 0.6, -0.9, 0.02); // bas de caisse noir
  // plateau : plancher, ridelles alu basses, ridelle avant haute noire (protection), marquage
  const p = new THREE.Group(); p.position.set(0, 0.85, -L / 2 + 0.05); g.add(p);
  const ALU = peinture('#c9cdd1', { metal: 0.85, rugosite: 0.3 }), lp = 3.45;
  boite(p, 2.1, 0.08, lp, ALU, 0, 0, lp / 2, 0.01);
  for (const sx of [-1, 1]) { boite(p, 0.04, 0.38, lp, ALU, sx * 1.04, 0.22, lp / 2, 0.01); for (let i = 0; i < 3; i++) boite(p, 0.05, 0.05, 0.05, M.acierSombre, sx * 1.06, 0.3, 0.6 + i * 1.1, 0.005); }
  boite(p, 2.1, 0.38, 0.04, ALU, 0, 0.22, 0.0, 0.01);
  boite(p, 2.1, 1.25, 0.06, NOIRB, 0, 0.65, lp, 0.01); for (let i = 0; i < 5; i++) boite(p, 0.04, 1.15, 0.07, peinture('#3a3f44'), -0.9 + i * 0.45, 0.65, lp, 0.005);
  for (const sx of [-1, 1]) boite(p, 0.16, 0.1, 0.04, M.feuRouge, sx * 0.85, -0.12, -0.03, 0.01);
  return g;
}
// ------------------------------------------------------------------ Voiture compacte type Clio (0.401.0, refaite : essai du 02.12
// « elles sont moches tes voitures, rapproche-toi d'une vraie voiture 3D »), avant +z.
// Cotes (comme la 0.386.0) : longueur 4,05 m, largeur 1,80 m, hauteur 1,44 m, empattement 2,58 m, porte-à-faux avant 0,80 /
// arrière 0,67 m, roues Ø 0,62 m. La caisse est faite de tranches le long de la voiture (comme un vrai modèle 3D) : flancs
// bombés, coins arrondis vus de dessus, passages de roues, vitrage qui rentre vers le toit. Vitres, phares, feux, joints et
// plastiques noirs sont peints sur la surface (une image calculée une fois par couleur de voiture).
const L_VOIT = 4.05, AV_VOIT = L_VOIT / 2 - 0.8, AR_VOIT = -L_VOIT / 2 + 0.67, R_ROUE_VOIT = 0.31;
/** Courbe douce sans vagues (Hermite monotone) passant par les points [[z, v]…] (z décroissant). */
function courbeDouce(tab) {
  const p = [...tab].reverse(), n = p.length, d = [];
  for (let i = 0; i + 1 < n; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  const m = p.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
  return (z) => {
    if (z <= p[0][0]) return p[0][1];
    if (z >= p[n - 1][0]) return p[n - 1][1];
    let i = 0; while (z > p[i + 1][0]) i++;
    const h = p[i + 1][0] - p[i][0], t = (z - p[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * p[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}
const ceintureVoit = courbeDouce([[2.03, 0.56], [1.97, 0.66], [1.8, 0.725], [1.4, 0.785], [0.95, 0.885], [0.0, 0.93], [-1.6, 0.985], [-1.9, 0.975], [-2.03, 0.88]]);
const toitVoit = courbeDouce([[0.97, 0.87], [0.55, 1.1], [0.1, 1.345], [-0.3, 1.435], [-1.05, 1.425], [-1.38, 1.385], [-1.6, 1.24], [-1.9, 0.97]]);
/** Rétrécissement vu de dessus (coins avant et arrière arrondis), selon z (m). */
const planVoit = (z) => 1 - 0.2 * Math.max(0, (z - 1.2) / 0.83) ** 2.2 - 0.12 * Math.max(0, (-1.4 - z) / 0.63) ** 2.2;
/** Bas de caisse en z : 0,27 m (0,24 au bouclier avant), relevé au-dessus des roues (passages de roues, 7,5 cm de jeu). */
const basVoit = (z) => { let y = z > 1.75 ? 0.24 : 0.27; for (const zc of [AV_VOIT, AR_VOIT]) { const d = Math.abs(z - zc), r = R_ROUE_VOIT + 0.075; if (d < r) y = Math.max(y, R_ROUE_VOIT + Math.sqrt(r * r - d * d)); } return y; };
/** Arrondi des deux bouts (nez, hayon) : 1 au milieu, vers 0 tout au bout. */
const boutVoit = (z) => { const r = z > 0 ? 0.2 : 0.14, d = Math.max(0, z - (L_VOIT / 2 - r), (-L_VOIT / 2 + r) - z) / r; return Math.sqrt(Math.max(0, 1 - Math.min(1, d) ** 2)); };
/** Point d'une tranche « super-ellipse » (angle a) : bords plus carrés (n grand) en bas, plus ronds en haut. */
const superVoit = (a, nHaut, nBas) => { const c = Math.cos(a), s = Math.sin(a), n = s > 0 ? nHaut : nBas; return [Math.sign(c) * Math.abs(c) ** (2 / n), Math.sign(s) * Math.abs(s) ** (2 / n)]; };
function mesuresBasse(z) {
  const e = boutVoit(z), yb = basVoit(z), yh = ceintureVoit(z);
  return { yc: (yb + yh) / 2 + (1 - e) * 0.02, hh: ((yh - yb) / 2) * (0.35 + 0.65 * e), demi: 0.9 * planVoit(z) * e };
}
/** Tranche de la caisse basse en z, angle a → [x, y] (flanc bombé : plus large vers le milieu de la hauteur). */
function trancheBasse(z, a) { const { yc, hh, demi } = mesuresBasse(z), [u, v] = superVoit(a, 2.6, 5); return [u * demi * (1 - 0.05 * v * v), yc + v * hh]; }
const demiVitrage = (y, z) => (0.84 - 0.2 * Math.min(1, Math.max(0, (y - 0.9) / 0.54))) * planVoit(z);
function trancheVitrage(z, a) {
  const yb = ceintureVoit(z) - 0.05, yh = Math.max(yb + 0.005, toitVoit(z)), [u, v] = superVoit(a, 3.2, 8), y = (yb + yh) / 2 + (v * (yh - yb)) / 2;
  return [u * demiVitrage(y, z), y];
}
/** Demi-largeur de la caisse basse à la hauteur y, en z (pour poser les détails sur le flanc). */
function flancVoit(y, z) {
  const { yc, hh, demi } = mesuresBasse(z), v = (y - yc) / hh;
  if (!(Math.abs(v) < 1)) return 0;
  const n = v > 0 ? 2.6 : 5, s = Math.abs(v) ** (n / 2), u = Math.sqrt(1 - s * s) ** (2 / n);
  return u * demi * (1 - 0.05 * v * v);
}
/** Place en z de la surface au nez (sens +1) ou au hayon (sens −1), à x, y : là où la caisse atteint la largeur |x|. */
function boutSurface(x, y, sens) { for (let z = (sens * L_VOIT) / 2; Math.abs(z) > 1; z -= sens * 0.003) if (flancVoit(y, z) >= Math.abs(x)) return z; return sens; }
/** Places en z, resserrées aux deux bouts (arrondis plus fins). */
const placesVoit = (z0, z1, n) => Array.from({ length: n + 1 }, (_, i) => z0 + ((z1 - z0) * (1 - Math.cos((Math.PI * i) / n))) / 2);

/**
 * Coque faite de tranches : zs (de l'avant à l'arrière), tranche(z, a) → [x, y], nA angles autour. Coordonnées de texture :
 * u = place le long de la voiture, v = angle autour. Les deux bouts sont fermés. Rend la géométrie.
 */
function coqueVoit(zs, tranche, nA) {
  const pos = [], uv = [], idx = [], nz = zs.length;
  zs.forEach((z, i) => { for (let k = 0; k <= nA; k++) { const [x, y] = tranche(z, -Math.PI / 2 + (k / nA) * Math.PI * 2); pos.push(x, y, z); uv.push(i / (nz - 1), k / nA); } });
  const centre = (i) => { let s = 0; for (let k = 0; k < nA; k++) s += tranche(zs[i], -Math.PI / 2 + (k / nA) * Math.PI * 2)[1]; pos.push(0, s / nA, zs[i]); uv.push(i / (nz - 1), 0.25); return pos.length / 3 - 1; };
  const c0 = centre(0), c1 = centre(nz - 1), r = nA + 1;
  for (let i = 0; i + 1 < nz; i++) for (let k = 0; k < nA; k++) { const a = i * r + k, b = a + 1, c = a + r, d = c + 1; idx.push(a, c, b, b, c, d); }
  for (let k = 0; k < nA; k++) { idx.push(c0, k + 1, k); idx.push(c1, (nz - 1) * r + k, (nz - 1) * r + k + 1); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  return geo;
}
/**
 * Peinture d'une coque : pour chaque point de l'image (u, v → z, angle), peindre(z, a, x, y) rend le nom de la finition
 * (FINITIONS_VOIT). Rend { couleur, lumiere, surface } (images : couleur, phares allumés, vernis / rugosité / métal).
 */
const FINITIONS_VOIT = {
  caisse: { rvb: null, vernis: 1, rugo: 0.16, metal: 0.35 }, vitre: { rvb: [18, 22, 26], vernis: 0.15, rugo: 0.14, metal: 0.05 },
  noir: { rvb: [28, 30, 33], vernis: 0, rugo: 0.75, metal: 0 }, noirBrillant: { rvb: [16, 17, 19], vernis: 1, rugo: 0.12, metal: 0.2 },
  joint: { rvb: [14, 15, 16], vernis: 0, rugo: 0.8, metal: 0 }, phare: { rvb: [214, 222, 230], vernis: 1, rugo: 0.05, metal: 0.6, allume: [120, 125, 130] },
  led: { rvb: [244, 248, 252], vernis: 1, rugo: 0.1, metal: 0, allume: [230, 240, 255] }, feu: { rvb: [170, 14, 22], vernis: 1, rugo: 0.12, metal: 0, allume: [110, 4, 8] },
  plaque: { rvb: [242, 242, 238], vernis: 0.3, rugo: 0.4, metal: 0 }, chrome: { rvb: [225, 228, 232], vernis: 0, rugo: 0.1, metal: 1 },
};
function peintureCoque(zs, tranche, peindre, base, W, H) {
  const coul = new Uint8Array(W * H * 4), lum = new Uint8Array(W * H * 4), surf = new Uint8Array(W * H * 4), rvbBase = (new THREE.Color(base).getHexString().match(/../g) ?? []).map((h) => parseInt(h, 16)); // en sRGB, comme la peinture des autres pièces
  const nz = zs.length;
  for (let j = 0; j < H; j++) {
    const a = -Math.PI / 2 + ((j + 0.5) / H) * Math.PI * 2;
    for (let i = 0; i < W; i++) {
      const f = ((i + 0.5) / W) * (nz - 1), i0 = Math.min(nz - 2, Math.floor(f)), z = zs[i0] + (zs[i0 + 1] - zs[i0]) * (f - i0), [x, y] = tranche(z, a);
      // sens de la surface (vers l'extérieur) : nv[2] > 0 = tournée vers l'avant
      const [xz, yz] = tranche(z + 0.002, a), [xa, ya] = tranche(z, a + 0.002), pz = [xz - x, yz - y, 0.002], pa = [xa - x, ya - y, 0];
      const nv = [pa[1] * pz[2] - pa[2] * pz[1], pa[2] * pz[0] - pa[0] * pz[2], pa[0] * pz[1] - pa[1] * pz[0]], ln = Math.hypot(...nv) || 1;
      const F = FINITIONS_VOIT[peindre(z, a, x, y, nv.map((c) => c / ln))] ?? FINITIONS_VOIT.caisse, k = (j * W + i) * 4, c = F.rvb ?? rvbBase, l = F.allume ?? [0, 0, 0];
      coul.set([c[0], c[1], c[2], 255], k); lum.set([l[0], l[1], l[2], 255], k); surf.set([Math.round(F.vernis * 255), Math.round(F.rugo * 255), Math.round(F.metal * 255), 255], k);
    }
  }
  const tex = (donnees, srgb) => { const t = new THREE.DataTexture(donnees, W, H); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
  const s = tex(surf); // rouge = vernis, vert = rugosité, bleu = métal (comme three.js les lit)
  return new THREE.MeshPhysicalMaterial({ map: tex(coul, true), emissiveMap: tex(lum, true), emissive: '#ffffff', emissiveIntensity: 0.9, clearcoatMap: s, roughnessMap: s, metalnessMap: s, clearcoat: 1, clearcoatRoughness: 0.25, roughness: 1, metalness: 1 });
}
/** Ce qui est peint sur la caisse basse (avant +z) : phares, feux de jour, calandres, feux arrière, plaque, plastiques, jours des portes. */
function peindreBasse(z, a, x, y, n) {
  const ax = Math.abs(x), dessous = Math.sin(a) < -0.2;
  if (z > 1.55 && n[2] > 0.3) { // avant (faces tournées vers l'avant)
    const t = Math.max(0, (ax - 0.34) / 0.44), yP = 0.645 - 0.06 * t ** 1.4, hP = 0.026 * (1 - 0.5 * t);
    if (ax > 0.32 && ax < 0.8 && Math.abs(y - yP) < hP) return 'phare'; // phare fin en amande, qui file vers le côté
    if (ax > 0.67 && ax < 0.705 && y > 0.48 && y < 0.6) return 'led'; // feu de jour : jambe du « C »
    if (ax > 0.55 && ax < 0.705 && y > 0.47 && y < 0.488) return 'led';
    if (ax < 0.32 && y > 0.645 && y < 0.7 && z > 1.9) return 'noirBrillant'; // calandre haute fine
    if (ax < 0.58 && y > 0.31 && y < 0.52 && z > 1.88) return (y - 0.31) % 0.05 < 0.012 ? 'noir' : 'noirBrillant'; // grande calandre basse
    if (ax > 0.55 && ax < 0.7 && y > 0.34 && y < 0.43 && z > 1.82) return 'noir'; // prises d'air
  }
  if (z < -1.75 && n[2] < -0.3) { // arrière (faces tournées vers l'arrière)
    const yF = 0.86 + 0.015 * Math.max(0, (ax - 0.45) / 0.35);
    if (ax > 0.45 && ax < 0.84 && Math.abs(y - yF) < 0.028) return 'feu'; // feux en « C » : barre haute
    if (ax > 0.7 && ax < 0.8 && y > 0.74 && y < 0.88) return 'feu'; // jambe du « C »
    if (ax < 0.27 && y > 0.57 && y < 0.68 && z < -1.97) return 'plaque';
    if (y < 0.42) return 'noir'; // bouclier bas, diffuseur
  }
  if (dessous && y < 0.34 && Math.abs(z) < 1.65) return 'noir'; // bas de caisse
  if (ax > 0.6 && !dessous) { // jours des portes (traits fins) sur le flanc
    for (const [z0, z1] of [[0.94, 1.03], [0.0, -0.02], [-1.0, -0.9]]) { const t = (0.92 - y) / 0.5; if (t >= 0 && t <= 1.15 && Math.abs(z - (z0 + (z1 - z0) * t)) < 0.005) return 'joint'; }
  }
  return 'caisse';
}
/** Ce qui est peint sur le vitrage : pare-brise, vitres de côté, lunette, montant milieu noir ; toit et montants couleur caisse. */
function peindreVitrage(z, a, x, y) {
  const haut = Math.sin(a) > 0.8, toit = toitVoit(z), ceint = ceintureVoit(z);
  if (haut) return z > 0.13 || z < -1.36 ? 'vitre' : 'caisse'; // pare-brise / lunette, sinon pavillon
  if (y < ceint + 0.012) return 'joint';
  if (y > toit - 0.07) return 'caisse';
  if (y < ceint + 0.03 || y > toit - 0.085) return 'joint'; // joints autour des vitres
  if (z < 0.06 && z > -0.07) return 'noirBrillant'; // montant milieu
  if (z > 0.9 - (y - 0.9) * 1.75) return 'caisse'; // montant avant (fin, juste derrière le pare-brise)
  const arriere = -1.42 + ((y - 0.95) / 0.38) * 0.3; // bord arrière (penché) de la vitre arrière de côté
  if (z < arriere - 0.015) return 'caisse';
  if (z < arriere) return 'joint';
  return 'vitre';
}
const CACHE_VOIT = { geo: null, mats: new Map() };
/** Les deux coques (caisse basse, vitrage) : géométries communes à toutes les voitures, matériaux par couleur. */
function coquesVoit(base) {
  const zB = placesVoit(L_VOIT / 2, -L_VOIT / 2, 150), zV = placesVoit(0.97, -1.9, 110);
  CACHE_VOIT.geo ??= { basse: coqueVoit(zB, trancheBasse, 72), vitrage: coqueVoit(zV, trancheVitrage, 72) };
  if (!CACHE_VOIT.mats.has(base)) CACHE_VOIT.mats.set(base, { basse: peintureCoque(zB, trancheBasse, peindreBasse, base, 1024, 512), vitrage: peintureCoque(zV, trancheVitrage, peindreVitrage, base, 1024, 512) });
  return { geo: CACHE_VOIT.geo, mat: CACHE_VOIT.mats.get(base) };
}
/** Roue de voiture : pneu bas arrondi, jante alu à 5 branches, axe x, centre (x, r, z). cote : +1 côté droit (x+). */
function roueVoiture(g, x, z, cote, jante) {
  const r = R_ROUE_VOIT, w = 0.2, ri = r * 0.68, rg = new THREE.Group(); rg.position.set(x, r, z); g.add(rg);
  const prof = [[ri, -w / 2], [r - 0.03, -w / 2], [r, -w / 2 + 0.03], [r, w / 2 - 0.03], [r - 0.03, w / 2], [ri, w / 2]].map(([a, b]) => new THREE.Vector2(a, b));
  ajouter(rg, new THREE.LatheGeometry(prof, 40), M.caoutchouc).rotation.z = Math.PI / 2;
  const e = cote * (w / 2 - 0.02);
  cylindre(rg, ri, 0.03, peinture('#2a2d31', { rugosite: 0.6 }), 'x', e - cote * 0.06, 0, 0, 32); // fond de jante sombre
  ajouter(rg, new THREE.TorusGeometry(ri - 0.012, 0.014, 6, 36), jante, e, 0, 0).rotation.y = Math.PI / 2; // bord de jante
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3; barre(rg, [e, Math.sin(a) * 0.05, Math.cos(a) * 0.05], [e - cote * 0.015, Math.sin(a) * (ri - 0.02), Math.cos(a) * (ri - 0.02)], 0.045, jante); }
  cylindre(rg, 0.055, 0.03, jante, 'x', e + cote * 0.005, 0, 0, 16);
  cylindre(rg, 0.13, 0.02, peinture('#9aa0a6', { metal: 0.8, rugosite: 0.4 }), 'x', e - cote * 0.07, 0, 0, 20); // disque de frein
}
function voitureCompacte() {
  const g = new THREE.Group(), C = peinture(BASE, { rugosite: 0.16, vernis: 1, metal: 0.35 }), NOIRB = peinture('#1d2023', { rugosite: 0.55 }), NOIRL = peinture('#141618', { rugosite: 0.15, vernis: 1 });
  const { geo, mat } = coquesVoit(BASE);
  for (const k of ['basse', 'vitrage']) { const m = new THREE.Mesh(geo[k], mat[k]); m.castShadow = true; m.receiveShadow = true; g.add(m); }
  const requin = new THREE.ConeGeometry(0.05, 0.1, 4); requin.scale(0.5, 1, 2.4); ajouter(g, requin, NOIRL, 0, toitVoit(-1.0) + 0.045, -1.0); // antenne
  // poignées, rétroviseurs
  for (const sx of [-1, 1]) {
    boite(g, 0.02, 0.03, 0.14, NOIRB, sx * (flancVoit(0.84, 0.18) + 0.01), 0.84, 0.18, 0.01); // poignée avant
    boite(g, 0.015, 0.06, 0.025, NOIRB, sx * (demiVitrage(1.08, -1.28) + 0.006), 1.08, -1.28, 0.004); // poignée arrière cachée dans le montant
    const ret = new THREE.Group(); ret.position.set(sx * (demiVitrage(0.95, 0.8) + 0.02), 0.97, 0.8); g.add(ret);
    boite(ret, 0.06, 0.05, 0.12, NOIRB, 0, -0.02, 0.02, 0.01); boite(ret, 0.2, 0.11, 0.12, C, sx * 0.12, 0.03, 0, 0.045).rotation.y = sx * 0.15;
  }
  // losanges (avant, hayon)
  for (const [y, sens] of [[0.672, 1], [0.8, -1]]) { const m = boite(g, 0.1, 0.1, 0.03, M.chrome, 0, y, boutSurface(0, y, sens), 0.006); m.rotation.z = Math.PI / 4; m.scale.set(0.85, 1.2, 1); }
  // roues, intérieur des passages de roues (noir mat : on ne voit pas dans la caisse), dessous sombre
  const J = peinture('#b9bec4', { metal: 0.85, rugosite: 0.28 });
  for (const z of [AV_VOIT, AR_VOIT]) for (const sx of [-1, 1]) roueVoiture(g, sx * 0.745, z, sx, J);
  for (const zc of [AV_VOIT, AR_VOIT]) { const p = ajouter(g, new THREE.CylinderGeometry(R_ROUE_VOIT + 0.07, R_ROUE_VOIT + 0.07, 1.78, 24, 1, true, 0, Math.PI), peinture('#0e0f10', { rugosite: 1, vernis: 0 }), 0, R_ROUE_VOIT, zc); p.rotation.z = Math.PI / 2; p.material.side = THREE.DoubleSide; }
  boite(g, 1.3, 0.1, L_VOIT - 0.8, NOIRB, 0, 0.28, 0, 0.02);
  return g;
}

/** Fabrique un modèle avec la couleur de base voulue (couleur du bloc, sinon jaune Perrin). */
const avecCouleur = (fabrique) => ({ couleur, pose } = {}) => { BASE = couleur || couleursEntreprise().engins; try { return fabrique(pose ?? {}); } finally { BASE = couleursEntreprise().engins; } };

export const MODELES_3D = {
  'base:Pelle Chenille 20T': { creer: avecCouleur(() => pelle()) },
  'base:Pelle Chenille 5t': { creer: avecCouleur(minipelle) },
  'base:Pelle Pneu': { creer: avecCouleur(pellePneus) },
  'base:Chargeuse': { creer: avecCouleur(chargeuse) },
  'base:Dumper plein': { creer: avecCouleur(() => dumperDW50({ plein: true })) },
  'base:Dumper Vide': { creer: avecCouleur(() => dumperDW50({ plein: false })) },
  'base:Dumper Chenille': { creer: avecCouleur(dumperMorooka) },
  'base:Compact Tandem': { creer: avecCouleur(() => rouleauHamm()) },
  'base:Compact Mixte': { creer: avecCouleur(() => rouleauHamm({ arriere: 'pneus' })) },
  'base:Compact pneu': { creer: avecCouleur(compacteurPneus) },
  'base:Compacteur monocylindre (terrassement)': { creer: avecCouleur(compacteurMonocylindre) },
  'base:Compacteur 2t': { creer: avecCouleur(petitTandem) },
  'base:Bétonnière': { creer: avecCouleur(betonniere) },
  'base:Compresseur': { creer: avecCouleur(compresseur) },
  'base:Élévateur à ciseaux': { creer: avecCouleur(elevateurCiseaux) },
  'base:Finisseur': { creer: avecCouleur(() => finisseurVoegele({ grand: true })) },
  'base:Finisseur Super 800': { creer: avecCouleur(() => finisseurVoegele()) },
  'base:Manuscop (télescopique rotatif)': { creer: avecCouleur(manuscop), couleurDu2D: true },
  'base:Nacelle articulée (déployée)': { creer: avecCouleur(() => nacelle({ deployee: true })), couleurDu2D: true },
  'base:Nacelle articulée (repliée)': { creer: avecCouleur(() => nacelle()), couleurDu2D: true },
  'base:Niveleuse': { creer: avecCouleur(niveleuse) },
  'base:Raboteuse W200': { creer: avecCouleur(() => fraiseuse({ modele: 'w200', longueur: 16, largeur: 3.0 })), couleurDu2D: true },
  'base:Raboteuse W100': { creer: avecCouleur(() => fraiseuse({ modele: 'w100', longueur: 11.45, largeur: 2.38 })), couleurDu2D: true },
  'base:Raboteuse W50': { creer: avecCouleur(() => fraiseuse({ modele: 'w50', longueur: 7.75, largeur: 1.68 })), couleurDu2D: true },
  'base:Camion Benne Plein': { creer: avecCouleur(() => camionBenne({ plein: true })), couleurDu2D: true },
  'base:Camion Benne Vide': { creer: avecCouleur(() => camionBenne({ plein: false })), couleurDu2D: true },
  'base:Camion Benne Enrobé': { creer: avecCouleur(() => camionBenne({ plein: true, contenu: '#2f3236' })), couleurDu2D: true },
  'base:Camion Toupie': { creer: avecCouleur(camionToupie) },
  'base:Camion toupie (goulotte dépliée)': { creer: avecCouleur(camionToupieDepliee) },
  'dyn:pompe': { creer: avecCouleur(camionPompe), couleurDu2D: true },
  'base:Camion citerne': { creer: avecCouleur(() => camionCiterne({ genre: 'citerne', couleurCiterne: '#c9ced3' })), couleurDu2D: true },
  'base:Camion carburant': { creer: avecCouleur(() => camionCiterne({ genre: 'carburant', couleurCiterne: BASE })), couleurDu2D: true },
  'base:Camion bitume': { creer: avecCouleur(() => camionCiterne({ genre: 'bitume', couleurCiterne: '#2b2e32', L: 9.22 })), couleurDu2D: true },
  'base:Camion balai': { creer: avecCouleur(camionBalai), couleurDu2D: true },
  'base:Fourgon benne': { creer: avecCouleur(ivecoPlateau) },
  'base:Tracteur + benne': { creer: avecCouleur(tracteurBenne), couleurDu2D: true },
  'base:Voiture Blanche': { creer: avecCouleur(voitureCompacte), couleurDefaut: '#eef0f2' }, // le blanc et le gris ne sont pas des couleurs « vives » du dessin
  'base:Voiture Grise': { creer: avecCouleur(voitureCompacte), couleurDefaut: '#8a9096' },
  'base:Voiture Rouge': { creer: avecCouleur(voitureCompacte), couleurDefaut: '#c23a48' },
  'base:Voiture Verte': { creer: avecCouleur(voitureCompacte), couleurDefaut: '#3f7f6e' }, // les vitres bleues couvrent plus que la carrosserie dans le 2D
  'base:Benne à béton (grue)': { creer: avecCouleur(benneBeton) },
  'grue:tour': { creer: avecCouleur((p) => grueTour({ fleche: Number(p.fleche) || 40, hauteur: 30, crochet: p.crochet, rotationFleche: p.rotationFleche })) },
  'grue:auto': { creer: avecCouleur((p) => grueTour({ fleche: Number(p.fleche) || 28, hauteur: 20, contreFleche: 6, mat: 1.2, automontante: true, crochet: p.crochet, rotationFleche: p.rotationFleche })) },
  'grue:mobile': { creer: avecCouleur(grueMobile) },
};
// Grues d'après fiche (Liebherr, Condecta…) : même grue à tour, avec la flèche et la hauteur de la pose
for (const id of ['liebherr-172-ecb', 'condecta-euro-4513', 'liebherr-81k1']) MODELES_3D[`grue:fiche:${id}`] = { creer: avecCouleur((p) => grueTour({ fleche: Number(p.fleche) || 40, hauteur: Number(p.hauteur) || 30, contreFleche: id === 'liebherr-81k1' ? 6 : 13.4, automontante: id === 'liebherr-81k1', crochet: p.crochet, rotationFleche: p.rotationFleche })) };
