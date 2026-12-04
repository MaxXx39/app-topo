// Matières de sol « réalistes » pour les zones et les tas de stock de Plans de chantier (demande du 04.12) : béton, enrobé,
// gravier, grave, béton concassé, sable, terre végétale, remblai, gazon. Chaque aspect = une image dessinée (qui se répète
// sans raccord visible) + son relief (les cailloux, les mottes ressortent à la lumière). Pas dans l'appli pour l'instant.
import * as THREE from 'three';
import { texture, suite } from './matieres.js';

/**
 * Aspects de sol : cle, nom, couleur moyenne (dessin 2D et secours sans image), tuile (m couverts par une image),
 * relief (force du relief), meuble (vrai = matière en vrac : bord en pente douce, surface bosselée), bosse (m).
 */
export const ASPECTS_SOL = [
  { cle: 'beton', nom: 'Béton', couleur: '#b9b7b0', tuile: 4, relief: 0.4, meuble: false, bosse: 0 },
  { cle: 'enrobe', nom: 'Enrobé', couleur: '#3b3f43', tuile: 2.5, relief: 0.6, meuble: false, bosse: 0 },
  { cle: 'gravier', nom: 'Gravier', couleur: '#a8a29a', tuile: 1.6, relief: 2.2, meuble: true, bosse: 0.03 },
  { cle: 'grave', nom: 'Grave 0/45', couleur: '#8c8c86', tuile: 2, relief: 1.6, meuble: true, bosse: 0.04 },
  { cle: 'concasse', nom: 'Béton concassé', couleur: '#9ca3a8', tuile: 2, relief: 2.2, meuble: true, bosse: 0.05 },
  { cle: 'sable', nom: 'Sable', couleur: '#d4b878', tuile: 3, relief: 0.5, meuble: true, bosse: 0.015 },
  { cle: 'terre', nom: 'Terre végétale', couleur: '#5a3f2a', tuile: 3, relief: 1.8, meuble: true, bosse: 0.09 },
  { cle: 'remblai', nom: 'Remblai / tout-venant', couleur: '#8a6d4b', tuile: 3, relief: 1.6, meuble: true, bosse: 0.07 },
  { cle: 'gazon', nom: 'Gazon', couleur: '#5d8f3c', tuile: 2.5, relief: 1.0, meuble: true, bosse: 0.04 },
  { cle: 'blocs', nom: 'Blocs', couleur: '#78716c', tuile: 3, relief: 1.5, meuble: true, bosse: 0.1 },
];
export const aspectSol = (cle) => ASPECTS_SOL.find((a) => a.cle === cle) ?? null;

const T = 512; // côté de l'image (px)
const gris = (v, a = 1) => `rgba(${v},${v},${v},${a})`;
/** Couleur c (#rrggbb) éclaircie (k > 1) ou assombrie (k < 1), avec une transparence. */
function ton(c, k, a = 1) {
  const v = [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * k))));
  return `rgba(${v[0]},${v[1]},${v[2]},${a})`;
}
/** Répète le dessin d'un élément placé en (x, y) de rayon r sur les bords, pour que l'image se raccorde à elle-même. */
function raccord(x, y, r, dessiner) {
  for (const dx of [-T, 0, T]) for (const dy of [-T, 0, T]) {
    if (x + dx + r < 0 || x + dx - r > T || y + dy + r < 0 || y + dy - r > T) continue;
    dessiner(x + dx, y + dy);
  }
}
/** Fond uni + grain fin (petits points clairs et sombres). */
function fondGrain(g, h, couleur, n, force = 0.25, taille = 2) {
  g.fillStyle = couleur; g.fillRect(0, 0, T, T);
  for (let i = 0; i < n; i++) { const v = h(); g.fillStyle = v > 0.5 ? `rgba(255,255,255,${(v - 0.5) * force})` : `rgba(0,0,0,${(0.5 - v) * force * 1.3})`; g.fillRect(h() * T, h() * T, 1 + h() * taille, 1 + h() * taille); }
}
/** Grandes taches douces (humidité, usure). */
function taches(g, h, n, couleur, rMin, rMax) {
  for (let i = 0; i < n; i++) {
    const x = h() * T, y = h() * T, r = rMin + h() * (rMax - rMin);
    raccord(x, y, r, (px, py) => { const d = g.createRadialGradient(px, py, 0, px, py, r); d.addColorStop(0, couleur); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(px - r, py - r, 2 * r, 2 * r); });
  }
}
/** Un caillou : forme arrondie (ronde = galet) ou anguleuse (concassé), ombre dessous, reflet dessus. relief : dessine sa hauteur en gris. */
function caillou(g, h, x, y, r, couleur, { anguleux = false, relief = false } = {}) {
  const n = anguleux ? 5 + Math.floor(h() * 3) : 9, a0 = h() * 6.28, pts = [];
  const ex = 0.75 + h() * 0.5;
  for (let i = 0; i < n; i++) { const a = a0 + (i * 6.283) / n, rr = r * (anguleux ? 0.65 + h() * 0.45 : 0.88 + h() * 0.18); pts.push([Math.cos(a) * rr * ex, Math.sin(a) * rr / ex]); }
  raccord(x, y, r * 1.6, (px, py) => {
    const chemin = (dx = 0, dy = 0) => {
      g.beginPath();
      if (anguleux) pts.forEach(([a, b], i) => (i ? g.lineTo(px + a + dx, py + b + dy) : g.moveTo(px + a + dx, py + b + dy)));
      else pts.forEach(([a, b], i) => { const [c, d] = pts[(i + 1) % n]; const mx = px + (a + c) / 2 + dx, my = py + (b + d) / 2 + dy; if (!i) g.moveTo(mx, my); const [e, f] = pts[(i + 1) % n], [e2, f2] = pts[(i + 2) % n]; g.quadraticCurveTo(px + e + dx, py + f + dy, px + (e + e2) / 2 + dx, py + (f + f2) / 2 + dy); });
      g.closePath();
    };
    if (relief) {
      const d = g.createRadialGradient(px, py, 0, px, py, r * 1.1); d.addColorStop(0, gris(235)); d.addColorStop(0.7, gris(170)); d.addColorStop(1, gris(90));
      chemin(); g.fillStyle = d; g.fill();
      return;
    }
    chemin(r * 0.14, r * 0.18); g.fillStyle = 'rgba(0,0,0,0.38)'; g.fill(); // ombre portée
    const d = g.createRadialGradient(px - r * 0.3, py - r * 0.35, r * 0.1, px, py, r * 1.2);
    d.addColorStop(0, ton(couleur, 1.22)); d.addColorStop(0.6, couleur); d.addColorStop(1, ton(couleur, 0.62));
    chemin(); g.fillStyle = d; g.fill();
  });
}
/** Semis de cailloux identique pour l'image de couleur et pour le relief (même graine). */
function semis(g, graine, n, rMin, rMax, couleurs, options) {
  const h = suite(graine);
  for (let i = 0; i < n; i++) {
    const x = h() * T, y = h() * T, r = rMin + h() * h() * (rMax - rMin), c = couleurs[Math.floor(h() * couleurs.length)];
    caillou(g, h, x, y, r, c, options);
  }
}

// ------------------------------------------------------------------ les dessins (couleur, puis relief en gris)
const DESSINS = {
  beton: {
    couleur(g) {
      const h = suite(3); fondGrain(g, h, '#9d9a92', 9000, 0.16, 1.5);
      taches(g, h, 14, 'rgba(100,98,90,0.12)', 40, 130); taches(g, h, 10, 'rgba(190,188,180,0.1)', 30, 110);
      g.strokeStyle = 'rgba(70,68,62,0.28)'; g.lineWidth = 0.8; // quelques microfissures
      for (let i = 0; i < 5; i++) { let x = h() * T, y = h() * T; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (h() - 0.5) * 34; y += (h() - 0.3) * 26; g.lineTo(x, y); } g.stroke(); }
      for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(60,58,54,0.35)'; g.beginPath(); g.arc(h() * T, h() * T, 0.6 + h() * 1.4, 0, 6.3); g.fill(); } // bulles
    },
    relief(g) { const h = suite(3); fondGrain(g, h, gris(128), 9000, 0.3, 1.5); },
  },
  enrobe: {
    couleur(g) {
      const h = suite(5); fondGrain(g, h, '#34383c', 5000, 0.2, 2);
      for (let i = 0; i < 2600; i++) { const v = 70 + Math.floor(h() * 110); g.fillStyle = gris(v, 0.55 + h() * 0.4); g.beginPath(); g.arc(h() * T, h() * T, 0.7 + h() * 1.9, 0, 6.3); g.fill(); }
      taches(g, h, 8, 'rgba(20,22,24,0.25)', 50, 140);
    },
    relief(g) { const h = suite(5); fondGrain(g, h, gris(110), 5000, 0.5, 2); for (let i = 0; i < 2600; i++) { g.fillStyle = gris(200, 0.7); g.beginPath(); g.arc(h() * T, h() * T, 0.7 + h() * 1.9, 0, 6.3); g.fill(); } },
  },
  gravier: {
    couleur(g) { const h = suite(7); fondGrain(g, h, '#5f5b55', 3000, 0.3); semis(g, 71, 1500, 5, 15, ['#9a948a', '#878279', '#a8a195', '#77736c', '#948a78', '#aea99f', '#807970']); },
    relief(g) { g.fillStyle = gris(40); g.fillRect(0, 0, T, T); semis(g, 71, 1500, 5, 15, ['#fff'], { relief: true }); },
  },
  grave: {
    couleur(g) { const h = suite(9); fondGrain(g, h, '#8d8a80', 14000, 0.4, 2.5); semis(g, 91, 420, 4, 20, ['#a5a199', '#8b8880', '#b5b0a4', '#77746d', '#9d9585'], { anguleux: true }); taches(g, h, 8, 'rgba(60,56,48,0.14)', 40, 120); },
    relief(g) { const h = suite(9); fondGrain(g, h, gris(80), 14000, 0.5, 2.5); semis(g, 91, 420, 4, 20, ['#fff'], { anguleux: true, relief: true }); },
  },
  concasse: {
    couleur(g) { const h = suite(11); fondGrain(g, h, '#74797d', 4000, 0.3); semis(g, 111, 900, 6, 22, ['#989ea2', '#83898e', '#a6abae', '#71777c', '#8f8a82', '#b3b6b7', '#9c7868'], { anguleux: true }); },
    relief(g) { g.fillStyle = gris(40); g.fillRect(0, 0, T, T); semis(g, 111, 900, 6, 22, ['#fff'], { anguleux: true, relief: true }); },
  },
  sable: {
    couleur(g) { const h = suite(13); fondGrain(g, h, '#bfa56c', 22000, 0.28, 1.2); taches(g, h, 12, 'rgba(160,125,65,0.16)', 40, 130); taches(g, h, 10, 'rgba(250,232,180,0.2)', 40, 120); },
    relief(g) { // rides douces du sable
      const h = suite(13); g.fillStyle = gris(128); g.fillRect(0, 0, T, T);
      for (let y = 0; y < T; y += 2) { for (let x = 0; x < T; x += 4) { const v = 128 + 60 * Math.sin((y / T) * 6.283 * 14 + 1.8 * Math.sin((x / T) * 6.283 * 3)); g.fillStyle = gris(Math.round(v)); g.fillRect(x, y, 4, 2); } }
      for (let i = 0; i < 6000; i++) { g.fillStyle = gris(h() > 0.5 ? 200 : 60, 0.25); g.fillRect(h() * T, h() * T, 1.5, 1.5); }
    },
  },
  terre: {
    couleur(g) {
      const h = suite(15); fondGrain(g, h, '#3f2e22', 12000, 0.4, 3);
      semis(g, 151, 520, 5, 24, ['#4a3626', '#3a2a1e', '#54402e', '#30231a', '#463326']); // mottes
      semis(g, 152, 60, 2, 6, ['#9b958a', '#7d776d']); // petits cailloux
      g.strokeStyle = 'rgba(190,160,110,0.5)'; g.lineWidth = 1.2; // brindilles et racines
      for (let i = 0; i < 26; i++) { const x = h() * T, y = h() * T, a = h() * 6.28, l = 8 + h() * 22; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (h() - 0.5) * 8, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    },
    relief(g) { const h = suite(15); fondGrain(g, h, gris(70), 12000, 0.5, 3); semis(g, 151, 520, 5, 24, ['#fff'], { relief: true }); },
  },
  remblai: {
    couleur(g) { const h = suite(17); fondGrain(g, h, '#8b6e4d', 14000, 0.38, 3); semis(g, 171, 260, 5, 20, ['#99795a', '#7a5f43', '#a58a6b']); semis(g, 172, 240, 3, 16, ['#a8a39a', '#8e8a82', '#bdb6a8', '#77726a'], { anguleux: true }); taches(g, h, 8, 'rgba(70,50,30,0.16)', 40, 120); },
    relief(g) { const h = suite(17); fondGrain(g, h, gris(80), 14000, 0.5, 3); semis(g, 171, 260, 5, 20, ['#fff'], { relief: true }); semis(g, 172, 240, 3, 16, ['#fff'], { anguleux: true, relief: true }); },
  },
  gazon: {
    couleur(g) {
      const h = suite(19); g.fillStyle = '#3d6128'; g.fillRect(0, 0, T, T);
      taches(g, h, 16, 'rgba(120,160,70,0.3)', 40, 120); taches(g, h, 10, 'rgba(40,80,30,0.3)', 40, 110);
      const verts = ['#587f36', '#48702d', '#668c40', '#375a24', '#76974c', '#30501f'];
      g.lineWidth = 1.3;
      for (let i = 0; i < 9000; i++) { const x = h() * T, y = h() * T, a = -1.57 + (h() - 0.5) * 1.6, l = 5 + h() * 9; g.strokeStyle = verts[Math.floor(h() * verts.length)]; raccord(x, y, l, (px, py) => { g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); g.stroke(); }); }
    },
    relief(g) { const h = suite(19); g.fillStyle = gris(90); g.fillRect(0, 0, T, T); g.lineWidth = 1.3; for (let i = 0; i < 9000; i++) { const x = h() * T, y = h() * T, a = -1.57 + (h() - 0.5) * 1.6, l = 5 + h() * 9; g.strokeStyle = gris(150 + Math.floor(h() * 100)); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } },
  },
  blocs: {
    couleur(g) { const h = suite(21); fondGrain(g, h, '#6f6963', 6000, 0.35, 2.5); taches(g, h, 14, 'rgba(40,38,34,0.2)', 30, 100); taches(g, h, 12, 'rgba(200,196,188,0.18)', 30, 90); g.strokeStyle = 'rgba(40,38,36,0.35)'; g.lineWidth = 1; for (let i = 0; i < 14; i++) { let x = h() * T, y = h() * T; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (h() - 0.5) * 60; y += (h() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); } },
    relief(g) { const h = suite(21); fondGrain(g, h, gris(120), 6000, 0.6, 2.5); },
  },
};

const memoire = new Map();
/**
 * Matière three.js d'un aspect de sol. Les coordonnées d'image (uv) des formes doivent être en MÈTRES : la répétition est
 * réglée ici d'après la taille de la tuile. Sans écran (tests) : simple couleur.
 */
export function matiereSol(cle) {
  const a = aspectSol(cle) ?? ASPECTS_SOL[0];
  if (memoire.has(a.cle)) return memoire.get(a.cle);
  const d = DESSINS[a.cle];
  const carte = texture(`sol|${a.cle}`, T, T, (g) => d.couleur(g), { repeter: true });
  const bosse = texture(`sol-relief|${a.cle}`, T, T, (g) => d.relief(g), { repeter: true, couleur: false });
  for (const t of [carte, bosse]) if (t) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / a.tuile, 1 / a.tuile); t.anisotropy = 8; }
  const m = new THREE.MeshStandardMaterial({ color: carte ? '#ffffff' : a.couleur, map: carte, bumpMap: bosse, bumpScale: a.relief, roughness: a.cle === 'beton' ? 0.85 : 0.97, metalness: 0 });
  m.userData.genre2D = 'peinture'; m.userData.couleur2D = a.couleur;
  memoire.set(a.cle, m);
  return m;
}
