// Pièces communes des signaux et panneaux réalistes : la face d'un panneau reprend le dessin 2D du bloc (le même signal que
// sur le plan), posée sur une vraie plaque en aluminium à bord tombé, avec ses rails et ses colliers au dos ; poteau en tube
// galvanisé de 60 mm ; pied de chantier en caoutchouc recyclé (plaque lourde de 80 × 40 cm, poignées, logement carré).
import * as THREE from 'three';
import { MAT, peinture, autocollant } from '../matieres.js';
import { groupe, boite, cylindre, face, plaque, dessus } from '../formes.js';
import { boitePrimitives } from '../plan-2d.js';
import { dessinerPrimitives } from '../../../plans-chantier/dessin.js';
import { entreesBibliotheque } from '../../../plans-chantier/bibliotheque.js';
import base from '../../../plans-chantier/symboles-base.json';

let entrees = null;
/** Entrée de la bibliothèque (son dessin 2D : entree.symbole.primitives). */
export function entreeBloc(cle) {
  entrees ??= entreesBibliotheque(base.symboles);
  return entrees.find((e) => e.cle === cle) ?? null;
}

/** Boîte [x0, y0, x1, y1] du dessin 2D d'un bloc (m). */
export function boiteBloc(cle) { return boitePrimitives(entreeBloc(cle)?.symbole?.primitives ?? []); }

/**
 * Matière portant le dessin 2D : primitives du bloc, découpées à la zone [x0, y0, x1, y1] (m, repère du bloc). Le reste de
 * l'image est transparent (la forme du signal est découpée). nom : clé de mémoire ; couleur2D : couleur sans écran (tests).
 */
export function matDessin(nom, primitives, zone, { couleur2D = '#ffffff', pxParM = 700 } = {}) {
  const [x0, y0, x1, y1] = zone, e = Math.min(pxParM, 1024 / Math.max(x1 - x0, y1 - y0));
  const l = Math.max(8, Math.round((x1 - x0) * e)), h = Math.max(8, Math.round((y1 - y0) * e));
  return autocollant(`dessin|${nom}|${zone.map((v) => v.toFixed(3)).join('|')}`, l, h, (g) => {
    g.save(); g.scale(l / (x1 - x0), -h / (y1 - y0)); g.translate(-x0, -y1);
    dessinerPrimitives(g, primitives, e, e * 0.2, { ombre: false });
    g.restore();
  }, { couleur2D, transparent: true, rugosite: 0.35 });
}

/** Contour d'une plaque : 'rond', 'triangle' (pointe en haut), 'carre' (coins arrondis), 'flecheD' / 'flecheG' ; l × h, centré, bas à −h / 2. */
function contour(forme, l, h) {
  if (forme === 'rond') return Array.from({ length: 44 }, (_, i) => [Math.cos((i / 44) * Math.PI * 2) * l / 2, Math.sin((i / 44) * Math.PI * 2) * h / 2]);
  if (forme === 'triangle') {
    const pts = [], r = 0.045 * l, coins = [[-l / 2, -h / 2], [l / 2, -h / 2], [0, h / 2]];
    coins.forEach(([x, y], i) => { // coins arrondis : petit arc autour d'un centre rentré
      const [ax, ay] = coins[(i + 2) % 3], [bx, by] = coins[(i + 1) % 3];
      const u = [ax - x, ay - y], v = [bx - x, by - y], lu = Math.hypot(...u), lv = Math.hypot(...v);
      const bis = [u[0] / lu + v[0] / lv, u[1] / lu + v[1] / lv], lb = Math.hypot(...bis), d = r / Math.sin(Math.PI / 6);
      const c = [x + (bis[0] / lb) * d, y + (bis[1] / lb) * d], a0 = Math.atan2(y - c[1], x - c[0]);
      for (let k = -2; k <= 2; k++) pts.push([c[0] + Math.cos(a0 + k * 0.5) * r, c[1] + Math.sin(a0 + k * 0.5) * r]);
    });
    return pts;
  }
  if (forme === 'flecheD' || forme === 'flecheG') { // rectangle terminé par une pointe (panneau de déviation)
    const k = forme === 'flecheD' ? 1 : -1, xp = l / 2 - h * 0.42;
    return (k > 0 ? [[-l / 2, -h / 2], [xp, -h / 2], [l / 2, 0], [xp, h / 2], [-l / 2, h / 2]] : [[l / 2, h / 2], [-xp, h / 2], [-l / 2, 0], [-xp, -h / 2], [l / 2, -h / 2]]);
  }
  const r = Math.min(l, h) * 0.06, pts = [];
  for (const [sx, sy, a] of [[1, -1, -Math.PI / 2], [1, 1, 0], [-1, 1, Math.PI / 2], [-1, -1, Math.PI]]) for (let k = 0; k <= 4; k++) pts.push([sx * (l / 2 - r) + Math.cos(a + (k / 4) * Math.PI / 2) * r, sy * (h / 2 - r) + Math.sin(a + (k / 4) * Math.PI / 2) * r]);
  return pts;
}

/**
 * Plaque de signal debout, face vers +z, centre (x, y, z) : tôle d'aluminium à bord tombé (forme), dessin sur la face, dos
 * gris avec 2 rails. mat : matière du dessin (matDessin) ; l × h : taille de la zone du dessin. Renvoie le groupe.
 */
export function plaqueSignal(parent, forme, l, h, mat, x, y, z, { rails = true } = {}) {
  const g = groupe(parent, x, y, z, 'signal');
  const ALU = peinture('#c9ced2', { rugosite: 0.38, vernis: 0.2, metal: 0.6, genre2D: 'metal' });
  const pts = contour(forme, l, h);
  face(g, pts, 0.018, ALU, { z: -0.011, arrondi: 0.004 }); // tôle et son bord tombé
  const fond = face(g, pts.map(([a, b]) => [a * 0.992, b * 0.992]), 0.002, peinture('#f3f3ef', { rugosite: 0.35, vernis: 0.4 }), { z: -0.0005, arrondi: 0 }); fond.userData.plan = false;
  const d = plaque(g, l, h, mat, 0, 0, 0.0016); d.userData.plan = false;
  if (rails) for (const s of [-1, 1]) { // rails de fixation au dos
    const yr = forme === 'triangle' ? (s < 0 ? -h * 0.36 : -h * 0.02) : s * h * 0.22, lr = forme === 'triangle' ? (s < 0 ? l * 0.7 : l * 0.36) : forme === 'rond' ? l * 0.72 : /^fleche/.test(forme) ? l * 0.6 : l * 0.86;
    boite(g, lr, 0.035, 0.022, ALU, 0, yr, -0.03, 0.004).userData.plan = false;
    g.userData[s < 0 ? 'railBas' : 'railHaut'] = yr;
  }
  return g;
}

/** Collier de fixation (bride + 2 boulons) d'une plaque sur un tube de rayon r, au point (x, y, z) du tube. */
export function collier(parent, x, y, z, r = 0.03) {
  const g = groupe(parent, x, y, z, 'collier');
  cylindre(g, r + 0.006, 0.04, MAT.galva, 'y', 0, 0, 0, { seg: 14 }).userData.plan = false;
  boite(g, 0.11, 0.04, 0.012, MAT.galva, 0, 0, r + 0.008, 0.003).userData.plan = false;
  for (const s of [-1, 1]) cylindre(g, 0.008, r * 2 + 0.05, MAT.acier, 'z', s * 0.045, 0, 0.0, { seg: 6 }).userData.plan = false;
  return g;
}

/** Pied de chantier en caoutchouc recyclé (plaque lourde l × p, haute de 11 cm), avec logement pour un tube ; centre (x, z). */
export function piedCaoutchouc(parent, x, z, { l = 0.8, p = 0.4, tube = 0.03 } = {}) {
  const g = groupe(parent, x, 0, z, 'pied');
  const N = peinture('#232427', { rugosite: 0.9, vernis: 0, genre2D: 'caoutchouc', salete: 0.05 });
  const c = 0.06, a = l / 2, b = p / 2;
  dessus(g, [[-a + c, -b], [a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c]], 0.095, N, { y: 0, arrondi: 0.02 });
  boite(g, 0.2, 0.03, 0.2, N, 0, 0.105, 0, 0.012); // bossage du logement
  for (const s of [-1, 1]) { // poignées creusées et bandes antidérapantes
    boite(g, 0.14, 0.02, 0.05, MAT.ombre, s * (a - 0.16), 0.088, 0, 0.01).userData.plan = false;
    for (const t of [-1, 1]) boite(g, 0.012, 0.006, p * 0.6, N, s * (a - 0.3) + t * 0.03, 0.098, 0, 0.002).userData.plan = false;
  }
  cylindre(g, tube + 0.012, 0.05, MAT.galva, 'y', 0, 0.13, 0, { seg: 14 }); // manchon de serrage
  cylindre(g, 0.007, 0.07, MAT.acier, 'x', tube + 0.03, 0.135, 0, { seg: 6 }).userData.plan = false; // vis de serrage
  return g;
}

/** Poteau : tube galvanisé de rayon r, du sol à la hauteur h, bouchon noir en haut. */
export function poteau(parent, x, z, h, r = 0.03) {
  const m = cylindre(parent, r, h - 0.02, MAT.galva, 'y', x, h / 2 + 0.01, z, { seg: 16 });
  cylindre(parent, r + 0.002, 0.02, MAT.caoutchouc, 'y', x, h - 0.006, z, { seg: 14 }).userData.plan = false;
  return m;
}
