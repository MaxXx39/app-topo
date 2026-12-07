// Lignes de Plans de chantier en 3D (0.381.0) : clôtures, barrières, glissières, échafaudage, palplanches, pieux, haie,
// réseaux (tuyau posé au sol, de la couleur du réseau), marquages au sol (flèches, signalisation, cheminement piéton).
// Une ligne = points [[x, y]…] en m (repère du plan) ; le groupe rendu est dans le repère des modèles (x, hauteur, −y).
import * as THREE from 'three';
import { LIGNES_3D } from './lignes.js';
import { peinture, M, ajouter, boite, barre, cylindre } from './outils3d.js';
import { imageLogo } from '../../topo/entreprise.js';
import { voieFerree3D } from './voie-3d.js';

/** Morceaux réguliers le long de la polyligne : [{ x, y, angle (rad, depuis +x), l (longueur du morceau) }] de longueur ~ pas. */
function morceaux(points, pas) {
  const res = [];
  for (let i = 0; i + 1 < points.length; i++) {
    const [ax, ay] = points[i], [bx, by] = points[i + 1], L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(L / pas)), a = Math.atan2(by - ay, bx - ax);
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; res.push({ x: ax + (bx - ax) * t, y: ay + (by - ay) * t, angle: a, l: L / n, debut: k === 0, i }); }
  }
  return res;
}
/** Groupe posé au centre d'un morceau, tourné dans son sens (son x local = le long de la ligne). */
function poser(parent, m) { const g = new THREE.Group(); g.position.set(m.x, 0, -m.y); g.rotation.y = m.angle; parent.add(g); return g; }
const grille = (pas, ep, couleur) => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.strokeStyle = couleur; x.lineWidth = ep; for (let i = 0; i <= 64; i += pas) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 64); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(64, i); x.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
// 0.386.0 : treillis sans reflet métallique (il prenait la couleur bleue du ciel), couleurs en sRGB.
const panneauGrille = (g, l, h, y, texture, rep, opts = {}) => { const t = texture.clone(); t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(l * rep, h * rep); t.needsUpdate = true; return ajouter(g, new THREE.PlaneGeometry(l, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.02, depthWrite: false, side: THREE.DoubleSide, metalness: 0, roughness: 0.7, ...opts }), 0, y, 0); };

// Logo sur les bâches (0.386.0, demande du 02.12 ; 0.406.0 : le logo par défaut du fichier entreprise, rien sans fichier) :
// une texture chargée une fois par image ; le rapport largeur / hauteur est lu sur l'image (406 / 104 en attendant).
let RAPPORT_LOGO = 406 / 104;
let textureLogo = null;
let imageDeLaTexture = null;
function logoBache() {
  const adresse = imageLogo('defaut');
  if (!adresse || typeof Image === 'undefined') return null;
  if (textureLogo && imageDeLaTexture === adresse) return textureLogo;
  const img = new Image();
  textureLogo = new THREE.Texture(img);
  textureLogo.colorSpace = THREE.SRGBColorSpace;
  imageDeLaTexture = adresse;
  img.onload = () => { if (img.naturalHeight) RAPPORT_LOGO = img.naturalWidth / img.naturalHeight; textureLogo.needsUpdate = true; };
  img.src = adresse;
  return textureLogo;
}
logoBache(); // chargée dès l'ouverture de la 3D : prête avant le 1er dessin des clôtures
/** Réglages du logo d'une clôture bâchée : { actif, largeur (m), frequence (1 = chaque panneau, 2 = un sur deux…) }. */
export function reglagesLogoBache(o = {}) {
  return {
    actif: Boolean(o.logoBache),
    largeur: Math.min(3.3, Math.max(0.3, Number(o.logoLargeur) || 1.5)),
    frequence: Math.min(20, Math.max(1, Math.round(Number(o.logoFrequence) || 1))),
  };
}

// --- Barrière Heras : panneaux 3,5 × 2,0 m, treillis, plots béton
const TREILLIS = grille(8, 1.2, 'rgba(176,181,186,1)');
// 0.384.0 (demande du 01.12) : clôture opaque au choix (o.cloture3d) : 'ajouree' (Heras, au départ), 'bachee' (Heras +
// bâche pleine) ou 'palissade' (panneaux pleins bois / tôle, 2 m) ; couleur de la bâche ou de la palissade : o.couleurOpaque.
export const CLOTURES_3D = [['ajouree', 'Heras ajourée'], ['bachee', 'Heras bâchée (opaque)'], ['palissade', 'Palissade pleine (opaque)']];
// 0.415.0 (demande n° 69) : bâche et palissade blanches au départ (couleur toujours modifiable).
export const COULEUR_OPAQUE = { bachee: '#f4f4f2', palissade: '#f4f4f2' };
LIGNES_3D.heras = (points, style, o = {}) => {
  if (o.cloture3d === 'palissade') return palissade(points, o.couleurOpaque || COULEUR_OPAQUE.palissade);
  const g = new THREE.Group(), CADRE = peinture(style.couleur === '#475569' ? '#aeb4ba' : style.couleur, { metal: 0.6, rugosite: 0.4 });
  const BACHE = o.cloture3d === 'bachee' ? peinture(o.couleurOpaque || COULEUR_OPAQUE.bachee, { rugosite: 0.85, vernis: 0 }) : null;
  const logo = BACHE ? reglagesLogoBache(o) : { actif: false };
  const matLogo = logo.actif && logoBache() ? new THREE.MeshStandardMaterial({ map: logoBache(), roughness: 0.8, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }) : null;
  let n = 0;
  for (const m of morceaux(points, 3.5)) {
    const p = poser(g, m);
    for (const y of [0.12, 2.0]) boite(p, m.l - 0.05, 0.04, 0.04, CADRE, 0, y, 0, 0.005);
    for (const s of [-1, 1]) boite(p, 0.045, 1.9, 0.045, CADRE, s * (m.l / 2 - 0.05), 1.07, 0, 0.005);
    panneauGrille(p, m.l - 0.1, 1.86, 1.07, TREILLIS, 4);
    if (BACHE) boite(p, m.l - 0.1, 1.8, 0.01, BACHE, 0, 1.07, 0.03, 0); // bâche tendue côté extérieur
    if (matLogo && n++ % logo.frequence === 0) { // logo des deux côtés de la bâche, au milieu du panneau
      const lg = Math.min(logo.largeur, m.l - 0.3), hg = lg / RAPPORT_LOGO;
      for (const [z, r] of [[0.037, 0], [0.023, Math.PI]]) ajouter(p, new THREE.PlaneGeometry(lg, hg), matLogo, 0, 1.2, z).rotation.y = r;
    }
    boite(p, 0.25, 0.14, 0.62, peinture('#3c3f42', { rugosite: 0.9 }), -m.l / 2, 0.07, 0, 0.02);
  }
  return g;
};
/** Palissade pleine : poteaux tous les 2,5 m, panneaux pleins de 2 m de haut. */
function palissade(points, couleur) {
  const g = new THREE.Group(), P = peinture(couleur, { rugosite: 0.8, vernis: 0 }), POTEAU = peinture('#5b4a38', { rugosite: 0.9 });
  for (const m of morceaux(points, 2.5)) {
    const p = poser(g, m);
    boite(p, m.l - 0.02, 2.0, 0.03, P, 0, 1.05, 0, 0);
    boite(p, 0.1, 2.15, 0.1, POTEAU, -m.l / 2, 1.075, -0.07, 0.01);
  }
  return g;
}
// --- Clôture de chantier : en 3D, des panneaux Heras (demande du 01.12), ajourés, bâchés ou palissade
LIGNES_3D.cloture = (points, style, o) => LIGNES_3D.heras(points, { ...style, couleur: '#475569' }, o);
// --- Filet de protection (vert, poteaux)
const FILET = grille(6, 1.2, 'rgba(47,158,85,1)');
LIGNES_3D.filet = (points) => { const g = new THREE.Group(); for (const m of morceaux(points, 3)) { const p = poser(g, m); panneauGrille(p, m.l, 1.6, 0.85, FILET, 5, { metalness: 0 }); cylindre(p, 0.03, 1.8, M.acier, 'y', -m.l / 2, 0.9, 0, 8); } return g; };
// --- Barrière 2 lattes rouge et blanc sur chevalets
const LATTE = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 8; const x = c.getContext('2d'); for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#f4f4f0' : '#d63a3a'; x.fillRect(i * 32, 0, 32, 8); } const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
LIGNES_3D.lattes = (points) => { const g = new THREE.Group(); for (const m of morceaux(points, 2.0)) { const p = poser(g, m); for (const y of [0.55, 0.95]) { const t = LATTE.clone(); t.repeat.set(m.l / 1.0, 1); t.needsUpdate = true; boite(p, m.l - 0.06, 0.15, 0.03, new THREE.MeshStandardMaterial({ map: t, roughness: 0.4 }), 0, y, 0.05, 0.005); } for (const s of [-1, 1]) { barre(p, [-m.l / 2 + 0.05, 0, s * 0.25], [-m.l / 2 + 0.05, 1.05, 0], 0.04, peinture('#e6e6e6', { metal: 0.5 }), true); } } return g; };
// --- Glissière béton (GBA) : éléments de 4 m, profil New Jersey
LIGNES_3D.gba = (points) => { const g = new THREE.Group(), B = peinture('#c4cad0', { rugosite: 0.9, vernis: 0 }); for (const m of morceaux(points, 4)) { const p = poser(g, m); const s = new THREE.Shape(); s.moveTo(-0.3, 0); s.lineTo(0.3, 0); s.lineTo(0.28, 0.08); s.lineTo(0.12, 0.25); s.lineTo(0.08, 0.81); s.lineTo(-0.08, 0.81); s.lineTo(-0.12, 0.25); s.lineTo(-0.28, 0.08); s.closePath(); const geo = new THREE.ExtrudeGeometry(s, { depth: m.l - 0.04, bevelEnabled: false }); geo.translate(0, 0, -(m.l - 0.04) / 2); geo.rotateY(Math.PI / 2); ajouter(p, geo, B); } return g; };
// --- Échafaudage de façade : travées de 2,5 m, 0,9 m de large, 3 niveaux, planchers, garde-corps, croisillons
LIGNES_3D.echafaudage = (points, style, o = {}) => { // o.etages : nombre d'étages de 3 m (3 au départ)
  const g = new THREE.Group(), T = peinture('#9aa1a8', { metal: 0.7, rugosite: 0.35 }), P = peinture('#b48a52', { rugosite: 0.9 }), n = Math.max(1, Math.min(20, Math.round(Number(o.etages) || 3))), H = n * 3;
  for (const m of morceaux(points, 2.5)) {
    const p = poser(g, m), l = m.l;
    for (const sx of [-1, 1]) for (const sz of [0, 0.9]) barre(p, [sx * l / 2, 0, -sz], [sx * l / 2, H + 1, -sz], 0.05, T, true);
    for (let k = 1; k <= n; k++) { const y = k * 3; boite(p, l, 0.05, 0.85, P, 0, y, -0.45, 0.005); for (const z of [0, -0.9]) { barre(p, [-l / 2, y + 1, z], [l / 2, y + 1, z], 0.04, T, true); barre(p, [-l / 2, y + 0.5, z], [l / 2, y + 0.5, z], 0.03, T, true); } }
    for (let k = 0; k < n; k++) barre(p, [-l / 2, k * 3 + 0.2, 0], [l / 2, k * 3 + 2.9, 0], 0.03, T, true);
  }
  return g;
};
// --- Cheminement piéton (bande verte au sol, pictogrammes) et marquages au sol
function bandeSol(points, largeur, couleur, { tirets = null, h = 0.015 } = {}) {
  const g = new THREE.Group(), mat = peinture(couleur, { rugosite: 0.8, vernis: 0 });
  for (let i = 0; i + 1 < points.length; i++) {
    const [ax, ay] = points[i], [bx, by] = points[i + 1], L = Math.hypot(bx - ax, by - ay), a = Math.atan2(by - ay, bx - ax);
    const parts = tirets ? Math.floor(L / (tirets[0] + tirets[1])) : 1;
    for (let k = 0; k < Math.max(1, parts); k++) { const l = tirets ? tirets[0] : L, d = tirets ? k * (tirets[0] + tirets[1]) + l / 2 : L / 2; const p = new THREE.Group(); p.position.set(ax + Math.cos(a) * d, 0, -(ay + Math.sin(a) * d)); p.rotation.y = a; g.add(p); boite(p, l, h, largeur, mat, 0, h / 2, 0, 0); }
  }
  return g;
}
LIGNES_3D.pieton = (points, style) => { const g = bandeSol(points, 1.2, '#7fcf8f'); g.add(bandeSol(points, 1.25, style.couleur, { h: 0.01 })); for (const m of morceaux(points, 3)) { const p = poser(g, m); boite(p, 0.15, 0.02, 0.15, peinture('#ffffff'), 0, 0.03, 0, 0); } return g; };
LIGNES_3D.signalisation = (points, style) => bandeSol(points, 0.15, style.couleur, { tirets: [1.5, 1.5] });
LIGNES_3D.libre = (points, style) => bandeSol(points, 0.08, style.couleur);
function flechesSol(points, style, double) { const g = bandeSol(points, 0.15, style.couleur); for (const m of morceaux(points, 6)) { const p = poser(g, m); for (const s of double ? [-1, 1] : [1]) { const f = new THREE.Shape(); f.moveTo(0, 0.5); f.lineTo(0.8 * s, 0); f.lineTo(0, -0.5); f.lineTo(0.25 * s, 0); f.closePath(); const geo = new THREE.ExtrudeGeometry(f, { depth: 0.02, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); ajouter(p, geo, peinture(style.couleur, { rugosite: 0.8 }), s * 0.3, 0.01, 0); } } return g; }
LIGNES_3D.flecheSimple = (points, style) => flechesSol(points, style, false);
LIGNES_3D.flecheDouble = (points, style) => flechesSol(points, style, true);
// --- Réseaux et conduite provisoire : tuyau / câble posé au sol, couleur du réseau, plaquettes de repérage
function reseau(points, style, rayon, texte) {
  const g = new THREE.Group(), C = peinture(style.couleur, { rugosite: 0.4, vernis: 0.3 });
  for (let i = 0; i + 1 < points.length; i++) barre(g, [points[i][0], rayon, -points[i][1]], [points[i + 1][0], rayon, -points[i + 1][1]], rayon * 2, C, true);
  if (texte) for (const m of morceaux(points, 8)) { const p = poser(g, m); cylindre(p, 0.02, 0.6, peinture('#e6e6e6'), 'y', 0, 0.3, 0.3, 6); boite(p, 0.25, 0.15, 0.02, C, 0, 0.6, 0.3, 0.005); }
  return g;
}
for (const [cle, r, t] of [['elec', 0.03, 'ELEC'], ['eau', 0.05, 'EAU'], ['gaz', 0.05, 'GAZ'], ['eu', 0.1, 'EU'], ['ec', 0.1, 'EC'], ['swisscom', 0.03, 'SC'], ['conduite', 0.08, '']]) LIGNES_3D[cle] = (points, style) => reseau(points, style, r, t);
// --- Haie : touffes vertes de 1,5 à 2 m
LIGNES_3D.haie = (points, style) => { const g = new THREE.Group(), verts = ['#4d8f3a', '#6fae4f', '#3a7a2e'].map((c) => peinture(c, { rugosite: 0.95, vernis: 0 })); const geo = new THREE.IcosahedronGeometry(1, 1); let k = 0; for (const m of morceaux(points, 0.9)) { const p = poser(g, m); const s = ajouter(p, geo, verts[k++ % 3], 0, 0.85, (k % 2 ? 0.12 : -0.12)); s.scale.set(0.65, 0.85 + (k % 3) * 0.12, 0.55); } void style; return g; };
// --- Travaux spéciaux : palplanches, paroi berlinoise, pieux sécants (hauteur visible 1,5 m au-dessus du sol)
const hp = (o) => Math.max(0.5, Math.min(40, Number(o?.hauteurParoi) || 3)); // hauteur des parois (m, 3 au départ)
LIGNES_3D.palplanches = (points, style, o) => { const H = hp(o), g = new THREE.Group(), C = peinture(style.couleur, { metal: 0.7, rugosite: 0.45 }); let k2 = 0; for (const m of morceaux(points, 0.6)) { const p = poser(g, m), z = (k2++ % 2) ? 0.17 : -0.17; boite(p, m.l * 0.55, H, 0.012, C, 0, H / 2, z, 0); for (const s of [-1, 1]) { const w = boite(p, 0.2, H, 0.012, C, s * m.l * 0.36, H / 2, 0, 0); w.rotation.y = s * (z > 0 ? 1 : -1) * 1.0; } } return g; };
LIGNES_3D.berlinoise = (points, style, o) => { const H = hp(o), g = new THREE.Group(), C = peinture(style.couleur, { metal: 0.7 }), B = peinture('#b88955', { rugosite: 0.9 }); for (const m of morceaux(points, 2)) { const p = poser(g, m); boite(p, 0.24, H + 0.3, 0.012, C, -m.l / 2, (H + 0.3) / 2, 0.12, 0); boite(p, 0.24, H + 0.3, 0.012, C, -m.l / 2, (H + 0.3) / 2, -0.12, 0); boite(p, 0.012, H + 0.3, 0.24, C, -m.l / 2, (H + 0.3) / 2, 0, 0); for (let i = 0; i < Math.floor(H / 0.21); i++) boite(p, m.l - 0.26, 0.2, 0.08, B, 0, 0.12 + i * 0.21, 0.05, 0.005); } return g; };
LIGNES_3D.pieux = (points, style, o) => { const H = hp(o), g = new THREE.Group(); let k = 0; for (const m of morceaux(points, 0.6)) { const p = poser(g, m); cylindre(p, 0.4, H, peinture(k++ % 2 ? '#a7adb3' : '#7d848b', { rugosite: 0.95, vernis: 0 }), 'y', 0, H / 2, 0, 20); } void style; return g; };
// --- Voie ferrée (0.442.0, demande n° 118) : construction commune dans voie-3d.js (modèle simple et réaliste)
LIGNES_3D.rail = (points, style) => voieFerree3D(points, {
  ballast: peinture('#a39b8f', { rugosite: 1, vernis: 0 }), beton: peinture('#b6b8b5', { rugosite: 0.9, vernis: 0 }), acier: peinture(style.couleur, { metal: 0.7, rugosite: 0.4 }),
});
