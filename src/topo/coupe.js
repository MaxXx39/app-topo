// Coupes (profils en long) : altitude des surfaces le long d'une ligne tracée sur le plan.
//
// Une coupe va d'un point de début à un point de fin { est, nord } (m, MN95).
// Pour chaque triangle d'une surface, on cherche la partie de la ligne qui passe dedans :
// l'altitude y varie en ligne droite (le triangle est plat), donc les deux bouts suffisent.
// Unités : m.
import { altitudeSurTriangle } from './volume.js';

// Tolérance sur la position le long de la ligne (fraction de la longueur).
const PRECISION = 1e-9;

/** Longueur en plan d'une coupe (m). */
export function longueurCoupe(debut, fin) {
  return Math.hypot(fin.est - debut.est, fin.nord - debut.nord);
}

/**
 * Profil d'une surface le long de la coupe debut → fin.
 * - triangles : triangles de la surface (3 points { est, nord, altitude })
 * Renvoie la liste des morceaux de profil (là où la surface existe), chacun étant une liste de
 * points { distance (m depuis le début), altitude (m) }. Liste vide si la coupe ne traverse pas
 * la surface.
 */
export function profilSurface(triangles, debut, fin) {
  const longueur = longueurCoupe(debut, fin);
  if (longueur === 0) return [];
  const dEst = fin.est - debut.est;
  const dNord = fin.nord - debut.nord;
  const position = (t) => ({ est: debut.est + t * dEst, nord: debut.nord + t * dNord });

  // Partie de la ligne dans chaque triangle : [t0, t1] (0 = début, 1 = fin)
  const morceaux = [];
  for (const triangle of triangles) {
    const intervalle = partieDansTriangle(triangle, debut, dEst, dNord);
    if (!intervalle || intervalle[1] - intervalle[0] < PRECISION) continue;
    const [t0, t1] = intervalle;
    const p0 = position(t0);
    const p1 = position(t1);
    morceaux.push({
      t0,
      t1,
      a0: altitudeSurTriangle(triangle, p0.est, p0.nord),
      a1: altitudeSurTriangle(triangle, p1.est, p1.nord),
    });
  }
  morceaux.sort((a, b) => a.t0 - b.t0);

  // Les morceaux qui se suivent sont réunis en une seule ligne ; un trou (surface absente) coupe la ligne.
  const lignes = [];
  let ligne = null;
  let finPrecedente = -1;
  for (const { t0, t1, a0, a1 } of morceaux) {
    if (t1 <= finPrecedente + PRECISION) continue; // morceau déjà couvert (ligne le long d'une arête)
    if (!ligne || t0 > finPrecedente + 1e-6) {
      ligne = [{ distance: t0 * longueur, altitude: a0 }];
      lignes.push(ligne);
    }
    ligne.push({ distance: t1 * longueur, altitude: a1 });
    finPrecedente = t1;
  }
  return lignes;
}

/**
 * Partie de la ligne P(t) = debut + t × (dEst, dNord), t entre 0 et 1, qui est dans le triangle.
 * Renvoie [t0, t1] ou null. Le triangle est convexe : on coupe la ligne par chacun de ses côtés.
 */
function partieDansTriangle([a, b, c], debut, dEst, dNord) {
  let t0 = 0;
  let t1 = 1;
  for (const [p, q, autre] of [[a, b, c], [b, c, a], [c, a, b]]) {
    // Perpendiculaire au côté p-q, tournée vers l'intérieur (du côté du 3e sommet).
    let nEst = -(q.nord - p.nord);
    let nNord = q.est - p.est;
    if (nEst * (autre.est - p.est) + nNord * (autre.nord - p.nord) < 0) {
      nEst = -nEst;
      nNord = -nNord;
    }
    // Intérieur : n · (P(t) - p) >= 0, soit depart + t × pente >= 0
    const depart = nEst * (debut.est - p.est) + nNord * (debut.nord - p.nord);
    const pente = nEst * dEst + nNord * dNord;
    if (Math.abs(pente) < 1e-15) {
      if (depart < 0) return null; // ligne parallèle au côté, à l'extérieur
      continue;
    }
    const t = -depart / pente;
    if (pente > 0) t0 = Math.max(t0, t);
    else t1 = Math.min(t1, t);
    if (t0 > t1) return null;
  }
  return [t0, t1];
}

/** Distances des cotes de longueur : la coupe divisée en 5 (6 cotes, de 0 à la longueur), en m. */
export function cotesLongueur(longueur) {
  return [0, 1, 2, 3, 4, 5].map((i) => (longueur * i) / 5);
}

/** Altitudes de la petite échelle des hauteurs : point bas, point haut et 3 entre les deux (m). */
export function cotesAltitude(altitudeMin, altitudeMax) {
  return [0, 1, 2, 3, 4].map((i) => altitudeMin + ((altitudeMax - altitudeMin) * i) / 4);
}

/**
 * Profil décalé en hauteur (0.152.0, « delta Z » d'une surface en Implanter › Surface et Guidage) :
 * chaque altitude + delta (m, + = plus haut). morceaux : liste de listes de { distance, altitude }.
 */
export function decalerProfil(morceaux, delta) {
  if (!delta) return morceaux;
  return morceaux.map((m) => m.map((p) => ({ ...p, altitude: p.altitude + delta })));
}

/**
 * Points proches d'une coupe (0.368.0, fenêtre Coupe) : ceux dont la projection tombe entre le début et la fin
 * et qui sont à moins de "distanceMax" (m) de la ligne, en plan.
 * - points : [{ nom, est, nord, altitude }] (m, MN95)
 * Renvoie [{ nom, distance (m depuis le début), ecart (m, + à gauche de début → fin), altitude }], rangés par distance.
 */
export function pointsPresDeCoupe(points, debut, fin, distanceMax) {
  const longueur = longueurCoupe(debut, fin);
  if (longueur === 0 || !(distanceMax >= 0)) return [];
  const ux = (fin.est - debut.est) / longueur;
  const uy = (fin.nord - debut.nord) / longueur;
  const proches = [];
  for (const p of points ?? []) {
    if (!Number.isFinite(p?.est) || !Number.isFinite(p?.nord)) continue;
    const dx = p.est - debut.est;
    const dy = p.nord - debut.nord;
    const distance = dx * ux + dy * uy; // le long de la coupe
    const ecart = -dx * uy + dy * ux; // perpendiculaire (+ à gauche)
    if (distance < -PRECISION || distance > longueur + PRECISION || Math.abs(ecart) > distanceMax) continue;
    proches.push({ nom: p.nom, distance: Math.min(longueur, Math.max(0, distance)), ecart, altitude: p.altitude });
  }
  return proches.sort((a, b) => a.distance - b.distance);
}

/**
 * Nom de la coupe suivante (0.368.0, nombre libre) : A, B… Z, puis AA, AB… ; le premier nom libre.
 * noms : noms déjà pris.
 */
export function nomCoupeSuivant(noms) {
  const pris = new Set(noms ?? []);
  const lettres = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (const l of lettres) if (!pris.has(l)) return l;
  for (const a of lettres) for (const b of lettres) if (!pris.has(a + b)) return a + b;
  let n = 1;
  while (pris.has(`C${n}`)) n++;
  return `C${n}`;
}

/**
 * Sens du regard d'une coupe sur le plan (0.368.0) : on regarde la coupe avec le début (A) à gauche et la fin (A')
 * à droite, donc vers la gauche de la ligne début → fin. Renvoie le vecteur unitaire { est, nord } (null si la coupe est nulle).
 */
export function sensDuRegard(debut, fin) {
  const longueur = longueurCoupe(debut, fin);
  if (longueur === 0) return null;
  return { est: -(fin.nord - debut.nord) / longueur, nord: (fin.est - debut.est) / longueur };
}

/**
 * Lignes 2D croisées par la coupe (0.369.0 : limites du cadastre) : distance (m depuis le début) de chaque croisement.
 * - lignes : [{ points: [{ est, nord }] }] (voir lignesDesPlans)
 * Renvoie les distances rangées, sans doublon (à 1 mm près).
 */
export function croisementsAvecLignes(lignes, debut, fin) {
  const longueur = longueurCoupe(debut, fin);
  if (longueur === 0) return [];
  const [dx, dy] = [fin.est - debut.est, fin.nord - debut.nord];
  const distances = [];
  for (const ligne of lignes ?? []) {
    const pts = ligne.points ?? [];
    for (let i = 0; i + 1 < pts.length; i++) {
      const [a, b] = [pts[i], pts[i + 1]];
      const [ex, ey] = [b.est - a.est, b.nord - a.nord];
      const det = dx * ey - dy * ex;
      if (Math.abs(det) < 1e-12) continue; // parallèles
      const [ax, ay] = [a.est - debut.est, a.nord - debut.nord];
      const t = (ax * ey - ay * ex) / det; // le long de la coupe
      const u = (ax * dy - ay * dx) / det; // le long du segment
      if (t < -PRECISION || t > 1 + PRECISION || u < -PRECISION || u > 1 + PRECISION) continue;
      distances.push(Math.min(1, Math.max(0, t)) * longueur);
    }
  }
  distances.sort((a, b) => a - b);
  return distances.filter((d, i) => i === 0 || d - distances[i - 1] > 0.001);
}

/**
 * Profondeur de vue (0.369.0, « à tester ») : lignes parallèles à la coupe, derrière elle (du côté du regard), jusqu'à
 * "profondeur" m, tous les "pas" m au plus (10 lignes au plus). Renvoie [{ decalage (m), debut, fin }] (sans la coupe elle-même).
 */
export function lignesDeProfondeur(debut, fin, profondeur, pas = 1) {
  const regard = sensDuRegard(debut, fin);
  if (!regard || !(profondeur > 0)) return [];
  const n = Math.min(10, Math.max(1, Math.ceil(profondeur / pas)));
  const lignes = [];
  for (let k = 1; k <= n; k++) {
    const d = (profondeur * k) / n;
    const decale = (p) => ({ est: p.est + regard.est * d, nord: p.nord + regard.nord * d });
    lignes.push({ decalage: d, debut: decale(debut), fin: decale(fin) });
  }
  return lignes;
}

/**
 * Mesure entre deux points d'une coupe (0.369.0, outil « Mesurer » de la fenêtre Coupe).
 * a, b : { distance (m le long de la coupe), altitude (m) }.
 * Renvoie { horizontale (m), denivele (m, b − a), oblique (m), pente (%, null si horizontale nulle) }.
 */
export function mesureDansCoupe(a, b) {
  const horizontale = Math.abs(b.distance - a.distance);
  const denivele = b.altitude - a.altitude;
  return {
    horizontale,
    denivele,
    oblique: Math.hypot(horizontale, denivele),
    pente: horizontale > 1e-9 ? (denivele / horizontale) * 100 * Math.sign(b.distance - a.distance) : null,
  };
}

/**
 * Point du plan ramené sur une coupe (0.438.0, demande n° 112) : pied de la perpendiculaire sur la ligne début → fin.
 * point, debut, fin : { est, nord } (m, MN95).
 * Renvoie { distance (m depuis le début, entre 0 et la longueur), ecart (m, + à gauche de début → fin), est, nord (le pied) },
 * ou null si la coupe n'a pas de longueur.
 */
export function projeterSurCoupe(point, debut, fin) {
  const longueur = longueurCoupe(debut, fin);
  if (longueur === 0 || !Number.isFinite(point?.est) || !Number.isFinite(point?.nord)) return null;
  const [ux, uy] = [(fin.est - debut.est) / longueur, (fin.nord - debut.nord) / longueur];
  const [dx, dy] = [point.est - debut.est, point.nord - debut.nord];
  const distance = Math.min(longueur, Math.max(0, dx * ux + dy * uy));
  return { distance, ecart: -dx * uy + dy * ux, est: debut.est + ux * distance, nord: debut.nord + uy * distance };
}

/** Point du plan { est, nord } à "distance" (m) du début d'une coupe, sur la ligne début → fin (0.438.0). */
export function positionSurCoupe(debut, fin, distance) {
  const longueur = longueurCoupe(debut, fin) || 1;
  const t = distance / longueur;
  return { est: debut.est + t * (fin.est - debut.est), nord: debut.nord + t * (fin.nord - debut.nord) };
}

/**
 * Altitude d'un profil à une distance donnée (0.438.0) : interpolée entre les 2 sommets qui l'entourent.
 * lignes : morceaux du profil [[{ distance, altitude }]] (voir profilSurface) ; distance en m.
 * Renvoie l'altitude (m) ou null si le profil ne passe pas à cette distance (hors surface).
 */
export function altitudeDuProfil(lignes, distance) {
  for (const ligne of lignes ?? []) {
    for (let i = 1; i < ligne.length; i++) {
      const [a, b] = [ligne[i - 1], ligne[i]];
      const [min, max] = a.distance <= b.distance ? [a.distance, b.distance] : [b.distance, a.distance];
      if (distance < min - PRECISION || distance > max + PRECISION) continue;
      if (max - min < 1e-9) return Math.max(a.altitude, b.altitude); // marche verticale : le haut
      return a.altitude + ((distance - a.distance) / (b.distance - a.distance)) * (b.altitude - a.altitude);
    }
  }
  return null;
}
