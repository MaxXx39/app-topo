// Modèles 3D des engins et véhicules de Plans de chantier (0.380.0, demande du 01.12 : plus réalistes, fiches 2D / 3D à
// valider). Une entrée par clé de symbole : { creer() → THREE.Group } dans le repère des outils (outils3d.js : x = x du
// symbole, y = hauteur, z = −y du symbole). Même encombrement vu de dessus que le bloc 2D ; les formes et les proportions
// suivent des machines courantes (pelle 20 t, mini-pelle 5 t, pelle sur pneus, chargeuse compacte, dumper de chantier,
// camion 8 × 4, malaxeur, compacteur tandem) : dessins indicatifs, À VALIDER par l'utilisateur.
import * as THREE from 'three';
import { peinture, M, ajouter, boite, cylindre, barre, profil, vitre, roue, chenille, verin, gyrophare, retroviseur, plaqueTexte, godet } from './outils3d.js';

const JAUNE = () => peinture('#e8a200', { rugosite: 0.42, vernis: 0.2 });
const JAUNE_SOMBRE = () => peinture('#cf9400', { rugosite: 0.45, vernis: 0.3 });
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
function pelle({ echelle = 1, chenillesSouples = false, lame = false, longueurChenille = 4.1, voie = 2.5, patin = 0.6, pivotZ = -1.95, poseBras = 'creuse' } = {}) {
  const g = new THREE.Group(), J = JAUNE(), G = GRIS_ENGIN();
  const bas = new THREE.Group(); bas.position.z = pivotZ; g.add(bas);
  for (const s of [-1, 1]) chenille(bas, s * (voie / 2 - patin / 2), longueurChenille - 0.8, 0.36, patin, { souple: chenillesSouples });
  boite(bas, voie - 2 * patin + 0.1, 0.45, 1.6, G, 0, 0.62, 0, 0.06); // châssis central
  cylindre(bas, 0.72, 0.22, M.noir, 'y', 0, 0.92, 0, 32); // couronne d'orientation
  if (lame) { // lame de remblayage devant (côté bras)
    boite(bas, voie + 0.05, 0.42, 0.14, J, 0, 0.3, longueurChenille / 2 + 0.25, 0.03);
    for (const s of [-0.5, 0.5]) barre(bas, [s * voie * 0.6, 0.45, longueurChenille / 2 + 0.2], [s * voie * 0.35, 0.6, longueurChenille / 2 - 0.4], 0.12, J);
  }
  const haut = new THREE.Group(); haut.position.set(0, 1.03, pivotZ); g.add(haut);
  // plateforme, capot moteur, contrepoids arrondi
  boite(haut, voie, 0.18, 3.0, G, 0, 0.09, -0.25, 0.03);
  profil(haut, [[-1.75, 0.18], [0.35, 0.18], [0.35, 1.05], [-0.6, 1.12], [-1.55, 1.08], [-1.85, 0.85]], voie - 0.15, J, -0.02, 0.06); // capot
  { // contrepoids : forme arrondie vue de dessus, extrudée vers le haut
    const f = new THREE.Shape(); const w = voie / 2;
    f.moveTo(-w, 0); f.lineTo(w, 0); f.lineTo(w, -0.45); f.quadraticCurveTo(w * 0.95, -1.05, 0, -1.12); f.quadraticCurveTo(-w * 0.95, -1.05, -w, -0.45); f.closePath();
    const geo = new THREE.ExtrudeGeometry(f, { depth: 0.85, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3 }); geo.rotateX(Math.PI / 2);
    const cp = ajouter(haut, geo, G, 0, 1.06, -1.55);
    void cp;
    plaqueTexte(haut, '20', 0.4, 0.22, voie / 2 + 0.03, 0.75, -1.9, Math.PI / 2, { fond: '#33373c', encre: '#f2b300' });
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

// ------------------------------------------------------------------ Mini-pelle 5 t (symbole 2,00 × 4,86 m)
function minipelle() {
  const g = new THREE.Group(), J = JAUNE(), G = GRIS_ENGIN();
  const bas = new THREE.Group(); bas.position.z = -1.1; g.add(bas);
  for (const s of [-1, 1]) chenille(bas, s * 0.78, 1.65, 0.26, 0.4, { souple: true });
  boite(bas, 1.1, 0.32, 1.2, G, 0, 0.45, 0, 0.05);
  boite(bas, 2.0, 0.36, 0.14, J, 0, 0.26, 1.55, 0.03); // lame
  for (const s of [-0.4, 0.4]) barre(bas, [s, 0.35, 1.5], [s * 0.6, 0.5, 0.7], 0.1, J);
  cylindre(bas, 0.48, 0.15, M.noir, 'y', 0, 0.66, 0, 28);
  const haut = new THREE.Group(); haut.position.set(0, 0.74, -1.1); g.add(haut);
  { const f = new THREE.Shape(); f.absarc(0, 0, 0.95, 0, Math.PI * 2, false); const geo = new THREE.ExtrudeGeometry(f, { depth: 0.75, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3, curveSegments: 32 }); geo.rotateX(Math.PI / 2); ajouter(haut, geo, J, 0, 0.8, -0.1); }
  boite(haut, 1.7, 0.3, 0.6, G, 0, 0.62, -0.75, 0.08); // contrepoids
  cabineEngin(haut, 0.95, 1.45, 1.05, 0.38, 0.78, 0.05);
  gyrophare(haut, 0.38, 2.32, -0.2);
  // bras avec chape pivotante
  const pied = new THREE.Group(); pied.position.set(-0.3, 0.55, 0.8); haut.add(pied);
  boite(pied, 0.35, 0.4, 0.3, G, 0, 0, 0, 0.04);
  const fl = new THREE.Group(); pied.add(fl); fl.rotation.x = -0.75;
  profil(fl, [[0, -0.15], [1.4, -0.24], [2.45, -0.16], [2.55, 0.1], [1.3, 0.26], [0, 0.17]], 0.26, J, 0, 0.03);
  const ba = new THREE.Group(); ba.position.set(0, 0, 2.5); fl.add(ba); ba.rotation.x = 2.05;
  profil(ba, [[-0.2, -0.11], [1.45, -0.09], [1.5, 0.08], [0, 0.16], [-0.25, 0.14]], 0.22, J, 0, 0.03);
  const go = new THREE.Group(); go.position.set(0, 0, 1.47); ba.add(go); go.rotation.x = -0.9;
  { const s = new THREE.Shape(); s.moveTo(0, 0.05); s.absarc(0.02, -0.25, 0.3, Math.PI * 0.52, -Math.PI * 0.62, true); s.lineTo(-0.1, -0.52); s.lineTo(-0.08, 0.03); s.closePath(); const geo = new THREE.ExtrudeGeometry(s, { depth: 0.55, bevelEnabled: false }); geo.translate(0, 0, -0.275); geo.rotateY(-Math.PI / 2); ajouter(go, geo, peinture('#3d4247', { metal: 0.4, vernis: 0 })); }
  verin(fl, [0, 0.3, 0.4], [0, 0.22, 2.6], 0.05);
  verin(haut, [-0.3, 0.3, 0.95], [-0.3, 1.25, 1.55], 0.055);
  return g;
}

// ------------------------------------------------------------------ Pelle sur pneus (symbole 8,50 × 2,59 m, bras vers −x)
function pellePneus() {
  const g = new THREE.Group(), J = JAUNE(), G = GRIS_ENGIN();
  const engin = new THREE.Group(); engin.rotation.y = -Math.PI / 2; engin.position.x = 1.6; g.add(engin); // le bras (+z du modèle) part vers −x
  // châssis sur 2 essieux, roues jumelées, stabilisateurs / lame à l'arrière
  boite(engin, 1.0, 0.5, 3.6, G, 0, 0.85, -0.1, 0.06);
  for (const z of [-1.25, 1.25]) for (const s of [-1, 1]) roue(engin, 0.5, 0.3, s * 0.95, z, { crampons: 'chantier', jumelee: true, cote: s });
  for (const z of [-1.25, 1.25]) boite(engin, 2.0, 0.22, 0.4, G, 0, 0.55, z, 0.04);
  boite(engin, 2.59, 0.42, 0.14, J, 0, 0.35, -2.45, 0.03); // lame arrière
  for (const s of [-0.6, 0.6]) barre(engin, [s, 0.5, -2.4], [s * 0.6, 0.85, -1.6], 0.12, J);
  cylindre(engin, 0.68, 0.2, M.noir, 'y', 0, 1.18, 0, 30);
  const haut = new THREE.Group(); haut.position.set(0, 1.28, 0); engin.add(haut);
  boite(haut, 2.5, 0.18, 2.9, G, 0, 0.09, -0.3, 0.03);
  profil(haut, [[-1.6, 0.18], [0.25, 0.18], [0.25, 1.0], [-0.6, 1.08], [-1.45, 1.03], [-1.7, 0.8]], 2.4, J, -0.03, 0.06);
  boite(haut, 2.45, 0.85, 0.5, G, 0, 0.6, -1.7, 0.12);
  cabineEngin(haut, 0.98, 1.6, 1.5, 0.72, 0.18, 0.5);
  gyrophare(haut, 0.72, 1.92, 0.2);
  retroviseur(haut, 1.22, 1.5, 1.2, 1);
  const pied = new THREE.Group(); pied.position.set(-0.15, 0.55, 0.5); haut.add(pied);
  const fl = new THREE.Group(); pied.add(fl); fl.rotation.x = -0.3; // flèche biarticulée (deux parties)
  profil(fl, [[0, -0.28], [2.9, -0.32], [3.0, 0.2], [0, 0.3]], 0.48, J, 0, 0.05);
  const fl2 = new THREE.Group(); fl2.position.set(0, 0, 2.95); fl.add(fl2); fl2.rotation.x = 0.35;
  profil(fl2, [[0, -0.22], [2.4, -0.25], [2.5, 0.18], [0, 0.25]], 0.44, J, 0, 0.05);
  const ba = new THREE.Group(); ba.position.set(0, 0, 2.45); fl2.add(ba); ba.rotation.x = 1.55;
  profil(ba, [[-0.3, -0.18], [2.4, -0.14], [2.45, 0.12], [0, 0.24]], 0.38, J, 0, 0.04);
  const go = new THREE.Group(); go.position.set(0, 0, 2.4); ba.add(go); go.rotation.x = -0.9;
  { const s = new THREE.Shape(); s.moveTo(0, 0.08); s.absarc(0.04, -0.4, 0.48, Math.PI * 0.52, -Math.PI * 0.62, true); s.lineTo(-0.16, -0.85); s.lineTo(-0.12, 0.04); s.closePath(); const geo = new THREE.ExtrudeGeometry(s, { depth: 0.9, bevelEnabled: false }); geo.translate(0, 0, -0.45); geo.rotateY(-Math.PI / 2); ajouter(go, geo, peinture('#3d4247', { metal: 0.4, vernis: 0 })); }
  verin(fl, [0, -0.4, 0.4], [0, -0.35, 2.6], 0.07);
  verin(fl2, [0, 0.35, 0.2], [0, 0.3, 2.3], 0.06);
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
function dumper({ plein = true } = {}) {
  const g = new THREE.Group(), J = JAUNE(), G = GRIS_ENGIN(), R = 0.62;
  for (const z of [-1.25, 1.15]) for (const s of [-1, 1]) roue(g, R, 0.5, s * 0.77, z, { crampons: 'chantier', cote: s });
  boite(g, 0.9, 0.45, 3.4, G, 0, 0.75, 0, 0.06);
  // benne à l'avant (+z), basculante, en trapèze
  const bz = 1.1;
  profil(g, [[bz - 1.0, 0.95], [bz + 1.0, 0.95], [bz + 1.05, 1.15], [bz + 0.9, 1.95], [bz - 1.05, 1.95], [bz - 0.95, 1.25]], 2.0, J, 0, 0.05);
  if (plein) { const tas = new THREE.Group(); g.add(tas); const gr = peinture('#8a7d6e', { rugosite: 1, metal: 0, vernis: 0 }); for (let i = 0; i < 9; i++) { const b = ajouter(tas, new THREE.SphereGeometry(0.42, 12, 8), gr, -0.55 + (i % 3) * 0.55, 1.95, bz - 0.6 + Math.floor(i / 3) * 0.6); b.scale.y = 0.55; } }
  // arrière : moteur, siège sous arceau de sécurité
  profil(g, [[-2.1, 0.8], [-0.2, 0.8], [-0.2, 1.4], [-1.9, 1.45], [-2.13, 1.2]], 1.25, G, 0, 0.08);
  boite(g, 0.5, 0.12, 0.5, M.noir, 0, 1.6, -0.6, 0.04); boite(g, 0.5, 0.55, 0.12, M.noir, 0, 1.9, -0.85, 0.04); // siège
  cylindre(g, 0.18, 0.04, M.noir, 'z', 0, 1.95, -0.1, 20).rotation.x = -0.9; // volant
  for (const s of [-1, 1]) barre(g, [s * 0.65, 1.4, -1.0], [s * 0.65, 2.6, -1.0], 0.09, J, true);
  barre(g, [-0.65, 2.6, -1.0], [0.65, 2.6, -1.0], 0.09, J, true);
  gyrophare(g, 0, 2.66, -1.0);
  for (const s of [-1, 1]) { boite(g, 0.56, 0.08, 1.1, J, s * 0.77, R * 2 + 0.05, -1.25, 0.03); boite(g, 0.1, 0.06, 0.04, M.feuRouge, s * 0.45, 1.3, -2.14, 0.01); }
  return g;
}

// ------------------------------------------------------------------ Camion 8 × 4 (symbole 3,24 × 8,37 m avec les rétroviseurs ; cabine à −y = +z)
function cabineCamion(parent, couleur, avant) {
  const c = new THREE.Group(); c.position.z = avant; parent.add(c);
  const CAB = peinture(couleur, { rugosite: 0.25, vernis: 0.8 });
  // caisse de cabine : profil de côté (pare-brise incliné, toit haut), z vers l'avant depuis la face avant (z = 0)
  profil(c, [[-2.25, 1.05], [0, 1.05], [0.02, 2.0], [-0.12, 2.95], [-0.25, 3.12], [-2.15, 3.15], [-2.25, 2.9]], 2.5, CAB, 0, 0.14);
  profil(c, [[-1.55, 3.12], [-0.45, 3.12], [-0.9, 3.55], [-1.5, 3.58]], 2.2, CAB, 0, 0.08); // déflecteur de toit
  vitre(c, 2.2, 0.88, 0, 2.47, 0.1, 'z+', 0.15);
  boite(c, 2.36, 0.08, 0.06, M.noir, 0, 2.02, 0.05, 0.01); // joint bas du pare-brise
  barre(c, [-0.45, 2.1, 0.07], [0.05, 2.75, -0.02], 0.02, M.noir, true); barre(c, [0.5, 2.1, 0.07], [1.0, 2.75, -0.02], 0.02, M.noir, true); // essuie-glaces
  for (const s of [-1, 1]) {
    vitre(c, 1.1, 0.8, s * 1.265, 2.4, -0.75, s > 0 ? 'x+' : 'x-');
    boite(c, 0.02, 1.95, 0.025, M.noir, s * 1.265, 2.05, -1.35, 0.005); boite(c, 0.02, 0.025, 1.25, M.noir, s * 1.265, 1.25, -0.72, 0.005); // contour de la porte
    boite(c, 0.04, 0.04, 0.22, M.chrome, s * 1.28, 1.8, -1.15, 0.01); // poignée
    vitre(c, 0.5, 0.45, s * 1.265, 2.45, -1.75, s > 0 ? 'x+' : 'x-'); // vitre de couchette
  }
  boite(c, 2.35, 0.18, 0.4, CAB, 0, 3.0, -0.2, 0.06); // pare-soleil
  for (let i = 0; i < 5; i++) boite(c, 0.16, 0.08, 0.06, M.clignotant, -0.7 + i * 0.35, 3.25, -1.0, 0.02);
  boite(c, 1.7, 0.6, 0.05, peinture('#24282c', { rugosite: 0.5 }), 0, 1.6, 0.03, 0.02); // calandre
  for (let i = 0; i < 5; i++) boite(c, 1.6, 0.03, 0.06, M.chrome, 0, 1.36 + i * 0.12, 0.06, 0.005);
  boite(c, 2.5, 0.42, 0.18, peinture('#2a2e33', { rugosite: 0.55 }), 0, 0.88, 0.02, 0.05); // pare-chocs
  for (const s of [-1, 1]) { boite(c, 0.38, 0.17, 0.05, M.phare, s * 0.92, 1.05, 0.12, 0.03); boite(c, 0.12, 0.08, 0.05, M.clignotant, s * 1.18, 1.05, 0.12, 0.02); }
  for (const s of [-1, 1]) { boite(c, 0.4, 0.06, 0.25, M.acierSombre, s * 1.05, 0.62, -0.75, 0.01); boite(c, 0.4, 0.06, 0.25, M.acierSombre, s * 1.05, 0.88, -0.75, 0.01); } // marchepieds
  for (const s of [-1, 1]) retroviseur(c, s * 1.25, 2.4, -0.2, s);
  plaqueTexte(c, 'PERRIN', 0.9, 0.18, 0, 2.05, 0.05, 0, { fond: '#24282c', encre: '#f5c518' });
  return c;
}
function chassisCamion(g, L) {
  boite(g, 0.95, 0.3, L - 0.5, M.noir, 0, 0.85, -0.15, 0.02);
  const avant = L / 2;
  const essieux = [avant - 1.3, avant - 2.95, avant - 6.05, avant - 7.4];
  essieux.forEach((z, i) => { for (const s of [-1, 1]) roue(g, 0.53, i < 2 ? 0.38 : 0.34, s * (i < 2 ? 1.02 : 0.92), z, { jumelee: i >= 2, cote: s }); });
  for (const z of [avant - 2.1, avant - 6.72]) for (const s of [-1, 1]) boite(g, 0.6, 0.06, z > 0 ? 2.4 : 2.0, M.noir, s * 1.0, 1.12, z, 0.02);
  for (const s of [-1, 1]) { cylindre(g, 0.3, 0.9, peinture('#b8bec4', { metal: 0.8, rugosite: 0.3 }), 'z', s * 0.95, 0.85, avant - 3.9, 22); boite(g, 0.25, 0.45, 0.25, M.noir, s * 1.0, 0.85, avant - 4.6, 0.03); }
  for (const s of [-1, 1]) { boite(g, 0.2, 0.12, 0.05, M.feuRouge, s * 1.0, 0.9, -L / 2 - 0.02, 0.02); }
  return avant;
}
function camionBenne({ plein = true } = {}) {
  const g = new THREE.Group(), L = 8.37;
  const avant = chassisCamion(g, L);
  cabineCamion(g, '#f5c518', avant);
  // benne : z de avant − 2.55 à −L/2 + 0.05
  const z1 = avant - 2.5, z0 = -L / 2 + 0.05, BEN = peinture('#f5c518', { rugosite: 0.35, vernis: 0.5 });
  const b = new THREE.Group(); g.add(b);
  boite(b, 2.5, 0.12, z1 - z0, BEN, 0, 1.12, (z0 + z1) / 2, 0.02);
  for (const s of [-1, 1]) { boite(b, 0.07, 1.45, z1 - z0, BEN, s * 1.215, 1.85, (z0 + z1) / 2, 0.02); for (let i = 0; i < 8; i++) boite(b, 0.05, 1.3, 0.09, JAUNE_SOMBRE(), s * 1.26, 1.85, z0 + 0.3 + i * ((z1 - z0 - 0.6) / 7), 0.01); boite(b, 0.06, 0.1, z1 - z0, JAUNE_SOMBRE(), s * 1.26, 2.55, (z0 + z1) / 2, 0.01); }
  boite(b, 2.5, 1.85, 0.08, BEN, 0, 2.05, z1, 0.02); boite(b, 2.5, 0.55, 0.85, BEN, 0, 2.7, z1 + 0.3, 0.04); // protection de cabine
  boite(b, 2.5, 1.45, 0.08, BEN, 0, 1.85, z0, 0.02); for (const s of [-1, 1]) cylindre(b, 0.06, 0.12, M.acierSombre, 'x', s * 1.2, 2.55, z0, 10); // hayon
  verin(g, [0, 0.95, z1 + 0.05], [0, 1.15, z1 - 0.4], 0.1);
  cylindre(b, 0.07, 2.45, M.noir, 'x', 0, 2.62, z1 - 0.15, 12); // bâche roulée
  if (plein) { const gr = peinture('#8d8173', { rugosite: 1, metal: 0, vernis: 0 }); for (let i = 0; i < 16; i++) { const s = ajouter(b, new THREE.SphereGeometry(0.85, 14, 9), gr, -0.6 + (i % 2) * 1.2, 2.25, z0 + 0.6 + Math.floor(i / 2) * ((z1 - z0 - 1.2) / 7)); s.scale.set(0.8, 0.42, 0.9); } }
  return g;
}
function camionToupie() {
  const g = new THREE.Group(), L = 8.49;
  const avant = chassisCamion(g, L);
  cabineCamion(g, '#f1f2f0', avant);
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
function compacteurTandem() {
  const g = new THREE.Group(), J = JAUNE(), G = GRIS_ENGIN(), Rb = 0.6, Lb = 1.7;
  for (const z of [-1.55, 1.55]) {
    cylindre(g, Rb, Lb, peinture('#7b8288', { metal: 0.75, rugosite: 0.4 }), 'x', 0, Rb, z, 40);
    for (const s of [-1, 1]) { boite(g, 0.08, 0.7, 1.35, J, s * 0.9, Rb + 0.1, z, 0.03); cylindre(g, 0.22, 0.06, M.noir, 'x', s * 0.95, Rb, z, 20); }
    boite(g, 1.86, 0.08, 0.2, J, 0, Rb * 2 + 0.12, z + (z > 0 ? 0.55 : -0.55), 0.02); // racloirs / capots
  }
  profil(g, [[-1.05, 0.65], [1.05, 0.65], [1.0, 1.45], [0.2, 1.55], [-1.0, 1.5]], 1.5, J, 0, 0.08);
  boite(g, 0.4, 0.4, 0.5, G, 0, 0.75, 0, 0.05); // articulation
  // poste de conduite + arceau / toit
  boite(g, 0.5, 0.12, 0.5, M.noir, 0, 1.65, -0.2, 0.04); boite(g, 0.5, 0.5, 0.1, M.noir, 0, 1.95, -0.45, 0.04);
  boite(g, 0.6, 0.6, 0.35, G, 0, 1.85, 0.5, 0.05); cylindre(g, 0.16, 0.03, M.noir, 'z', 0, 2.2, 0.35, 18).rotation.x = -0.8;
  for (const sx of [-1, 1]) for (const z of [-0.65, 0.75]) barre(g, [sx * 0.7, 1.5, z], [sx * 0.7, 2.75, z * 0.9], 0.07, M.noir, true);
  boite(g, 1.55, 0.08, 1.55, J, 0, 2.8, 0.05, 0.05);
  gyrophare(g, 0, 2.86, -0.5);
  for (const s of [-1, 1]) { boite(g, 0.14, 0.08, 0.05, M.phare, s * 0.55, 2.75, 0.85, 0.02); boite(g, 0.1, 0.06, 0.04, M.feuRouge, s * 0.6, 1.3, -1.08, 0.01); }
  plaqueTexte(g, 'TANDEM', 0.6, 0.15, 0.76, 1.15, 0, Math.PI / 2, { fond: '#f2b300', encre: '#1b1b1b' });
  return g;
}

export const MODELES_3D = {
  'base:Pelle Chenille 20T': { creer: () => pelle() },
  'base:Pelle Chenille 5t': { creer: minipelle },
  'base:Pelle Pneu': { creer: pellePneus },
  'base:Chargeuse': { creer: chargeuse },
  'base:Dumper plein': { creer: () => dumper({ plein: true }) },
  'base:Camion Benne Plein': { creer: () => camionBenne({ plein: true }) },
  'base:Camion Toupie': { creer: camionToupie },
  'base:Compact Tandem': { creer: compacteurTandem },
};
