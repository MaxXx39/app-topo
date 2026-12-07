// Mise en page du dessin d'une coupe, en millimètres : la même pour l'écran (SVG) et le PDF.
//
// Le dessin a, de haut en bas : le titre, le profil des surfaces, les cotes de longueur.
// À gauche : la petite échelle des hauteurs (point bas, point haut et 3 altitudes entre les deux).
// Les longueurs sont à une échelle normalisée (1:200, 1:500...) ; les hauteurs à la même échelle
// (×1) ou deux fois plus grandes (×2).
import { ECHELLES } from '../export/echelle.js';
import { cotesLongueur, cotesAltitude, longueurCoupe, mesureDansCoupe } from '../topo/coupe.js';
import { formaterNombre } from '../topo/format.js';
import { echapper as echapperSvg } from '../outils/echapper.js';

// Couleur de chaque nature de surface dans les coupes (rouge, vert, bleu : [R, V, B]).
const COULEURS_NATURE = {
  stock: [180, 83, 9], // brun
  terrain: [21, 128, 61], // vert
  terrassement: [37, 99, 235], // bleu
  surface: [124, 58, 237], // violet (surface d'un dessin)
};
const COULEUR_AUTRE = [95, 109, 119]; // gris

/** Exagérations des hauteurs proposées dans la fenêtre Coupe (0.368.0 ; avant : ×1 ou ×2). */
export const EXAGERATIONS_COUPE = [1, 2, 5, 10];

/** Couleur d'une surface dans les coupes, d'après sa nature : [R, V, B]. */
export function couleurCoupe(nature) {
  return COULEURS_NATURE[nature] ?? COULEUR_AUTRE;
}

// Marges autour du profil (mm) : à gauche pour les altitudes, en haut pour le titre,
// en bas pour les cotes de longueur.
const MARGES = { gauche: 17, droite: 4, haut: 7, bas: 7 };

/**
 * Prépare le dessin d'une coupe dans un rectangle de largeur × hauteur (mm) au plus.
 * - coupe : { nom, debut, fin, exageration (1 ou 2) }
 * - profils : [{ nom, nature, lignes }] où lignes = résultat de profilSurface
 * Le cadre du profil est ajusté à la hauteur du relief : le dessin peut être moins haut que
 * "hauteur" (hauteurTotale, mm).
 * Renvoie null si aucune surface n'est traversée, sinon :
 * { titre, echelle, echelleHauteurs, hauteurTotale, cadre: { x, y, largeur, hauteur },
 *   courbes: [{ nom, couleur, lignes: [[{ x, y }]] }],
 *   cotesX: [{ x, texte }], cotesY: [{ y, texte }], extremites: [{ x, texte }] }
 */
export function preparerDessinCoupe(coupe, profils, largeur, hauteur, { points = [], objets = [], tuyaux = [], limites = [], arrieres = [], mesures = [] } = {}) {
  const traverses = profils.filter((p) => p.lignes.length > 0);
  // 0.368.0 : points proches de la coupe [{ nom, distance, altitude, posee }] (posee : posé sur la surface, son Z n'est pas utilisé).
  const pointsVus = points.filter((p) => Number.isFinite(p.altitude));
  // 0.369.0 : objets coupés (maquettes IFC, bâtiments swisstopo : [{ points: [{ x (m), z }], ferme, couleur, pale }]),
  // tuyaux des réseaux ([{ x, fe, diametre, etirement, couleur, forme }]), limites du cadastre ([{ distance, altitude }]),
  // profils de la profondeur de vue ([{ couleur, lignes }], estompés), mesures ([{ a, b }] en { distance, altitude }).
  const arrieresVus = arrieres.filter((p) => p.lignes.length > 0);
  const limitesVues = limites.filter((l) => Number.isFinite(l.altitude));
  if (traverses.length === 0 && pointsVus.length === 0 && objets.length === 0 && tuyaux.length === 0 && arrieresVus.length === 0) return null;
  const longueur = longueurCoupe(coupe.debut, coupe.fin);
  const exageration = EXAGERATIONS_COUPE.includes(coupe.exageration) ? coupe.exageration : 1;
  const altitudes = [
    ...traverses.flatMap((p) => p.lignes.flat().map((point) => point.altitude)),
    ...arrieresVus.flatMap((p) => p.lignes.flat().map((point) => point.altitude)),
    ...pointsVus.map((p) => p.altitude),
    ...objets.flatMap((o) => o.points.map((p) => p.z)),
    ...tuyaux.flatMap((t) => [t.fe, t.fe + (t.diametre ?? 0), ...(t.forme ?? []).map((p) => p.z)]),
    ...limitesVues.map((l) => l.altitude),
  ].filter(Number.isFinite);
  const altitudeMin = Math.min(...altitudes);
  // Coupe toute plate : on garde 1 m de hauteur pour l'échelle des hauteurs.
  const altitudeMax = Math.max(...altitudes) - altitudeMin < 0.01 ? altitudeMin + 1 : Math.max(...altitudes);
  const hauteurTerrain = altitudeMax - altitudeMin;

  // Échelle des longueurs : la plus détaillée où la coupe (et ses hauteurs) tient dans le cadre.
  const cadre = {
    x: MARGES.gauche,
    y: MARGES.haut,
    largeur: largeur - MARGES.gauche - MARGES.droite,
    hauteur: hauteur - MARGES.haut - MARGES.bas,
  };
  const echelle =
    ECHELLES.find((e) => (longueur * 1000) / e <= cadre.largeur && (hauteurTerrain * exageration * 1000) / e <= cadre.hauteur) ??
    ECHELLES.at(-1);
  const mmParMetre = 1000 / echelle;
  const mmParMetreHauteur = mmParMetre * exageration;
  // Cadre ajusté au relief (avec un peu de marge, et au moins 26 mm pour la petite échelle
  // des hauteurs), profil centré en hauteur dedans.
  const hauteurRelief = (altitudeMax - altitudeMin) * mmParMetreHauteur;
  cadre.hauteur = Math.min(cadre.hauteur, Math.max(hauteurRelief + 8, 26));
  const yBas = cadre.y + cadre.hauteur - (cadre.hauteur - hauteurRelief) / 2;
  const versX = (distance) => cadre.x + distance * mmParMetre;
  const versY = (altitude) => yBas - (altitude - altitudeMin) * mmParMetreHauteur;

  // Petite échelle des hauteurs : 5 altitudes, ou seulement le point bas et le point haut
  // si elles seraient trop serrées pour être lues (moins de 3 mm entre deux).
  const altitudesCotees = cotesAltitude(altitudeMin, altitudeMax);
  const cotesY = (hauteurRelief / 4 >= 3 ? altitudesCotees : [altitudesCotees[0], altitudesCotees[4]]).map((altitude) => ({
    y: versY(altitude),
    texte: formaterNombre(altitude),
  }));
  // Point bas et point haut très proches : on écarte un peu leurs textes.
  if (cotesY.length === 2 && hauteurRelief < 3) {
    cotesY[0].y += (3 - hauteurRelief) / 2;
    cotesY[1].y -= (3 - hauteurRelief) / 2;
  }

  return {
    titre: `Coupe ${coupe.nom} – ${coupe.nom}'`,
    echelle,
    echelleHauteurs: echelle / exageration,
    hauteurTotale: cadre.y + cadre.hauteur + MARGES.bas,
    cadre,
    courbes: traverses.map(({ nom, nature, lignes, couleur }) => ({
      nom,
      couleur: couleur ?? couleurCoupe(nature),
      lignes: lignes.map((ligne) => ligne.map((p) => ({ x: versX(p.distance), y: versY(p.altitude) }))),
    })),
    cotesX: cotesLongueur(longueur).map((distance) => ({ x: versX(distance), texte: formaterNombre(distance) })),
    cotesY,
    points: pointsVus.map((p) => ({ x: versX(p.distance), y: versY(p.altitude), nom: p.nom, posee: Boolean(p.posee) })),
    arrieres: arrieresVus.map(({ couleur, lignes }) => ({ couleur, lignes: lignes.map((ligne) => ligne.map((p) => ({ x: versX(p.distance), y: versY(p.altitude) }))) })),
    objets: objets.map((o) => ({ couleur: o.couleur, ferme: o.ferme, pale: Boolean(o.pale), points: o.points.map((p) => ({ x: versX(p.x), y: versY(p.z) })) })),
    // Tuyau : ellipse (coupé de biais, il paraît plus large) posée sur le FE ; tranchée si elle est connue.
    tuyaux: tuyaux.map((t) => {
      const diametre = t.diametre ?? 0;
      return {
        couleur: t.couleur,
        cx: versX(t.x),
        cy: versY(t.fe + diametre / 2),
        rx: Math.max(0.6, (diametre / 2) * (t.etirement ?? 1) * mmParMetre),
        ry: Math.max(0.6, (diametre / 2) * mmParMetreHauteur),
        forme: (t.forme ?? []).map((p) => ({ x: versX(p.x), y: versY(p.z) })),
      };
    }),
    limites: limitesVues.map((l) => ({ x: versX(l.distance), y: versY(l.altitude), couleur: l.couleur ?? null })),
    mesures: mesures.map(({ a, b }) => {
      const m = mesureDansCoupe(a, b);
      const texte = `${formaterNombre(m.horizontale)} m · Δh ${formaterNombre(m.denivele)} m${m.pente == null ? '' : ` · ${m.pente.toFixed(1)} %`}`;
      return { x1: versX(a.distance), y1: versY(a.altitude), x2: versX(b.distance), y2: versY(b.altitude), texte };
    }),
    // Retour du dessin vers la coupe (outil Mesurer) : distance (m) et altitude (m) d'un point du dessin (mm).
    versDistance: (x) => (x - cadre.x) / mmParMetre,
    versX, // 0.438.0 : distance (m) → x du dessin (mm), pour le curseur de la coupe
    versY, // 0.438.0 : altitude (m) → y du dessin (mm)
    versAltitude: (y) => altitudeMin + (yBas - y) / mmParMetreHauteur,
    longueur,
    extremites: [
      { x: versX(0), texte: coupe.nom },
      { x: versX(longueur), texte: `${coupe.nom}'` },
    ],
  };
}

/** Texte des échelles d'une coupe : « Longueurs 1:500 · hauteurs 1:250 (×2) ». */
export function texteEchellesCoupe(dessin) {
  const exageration = dessin.echelle / dessin.echelleHauteurs;
  return `Longueurs 1:${dessin.echelle} · hauteurs 1:${dessin.echelleHauteurs}${exageration > 1 ? ` (×${exageration})` : ''}`;
}

/** Dessin d'une coupe en SVG (pour l'écran), mesures en mm dans la viewBox. */
export function coupeEnSvg(dessin, largeur) {
  const hauteur = dessin.hauteurTotale;
  const rvb = ([r, v, b]) => `rgb(${r},${v},${b})`;
  const { cadre } = dessin;
  const xFin = dessin.cotesX.at(-1).x; // fin de la coupe (A')
  const morceaux = [];
  // Quadrillage léger aux cotes
  for (const { x } of dessin.cotesX) morceaux.push(`<line x1="${x}" y1="${cadre.y}" x2="${x}" y2="${cadre.y + cadre.hauteur}" class="grille" />`);
  for (const { y } of dessin.cotesY) morceaux.push(`<line x1="${cadre.x}" y1="${y}" x2="${xFin}" y2="${y}" class="grille" />`);
  // Axes, cotes et extrémités
  morceaux.push(`<path d="M${cadre.x} ${cadre.y} V${cadre.y + cadre.hauteur} H${xFin}" class="axe" />`);
  for (const { x, texte } of dessin.cotesX) {
    morceaux.push(`<text x="${x}" y="${cadre.y + cadre.hauteur + 3.6}" text-anchor="middle">${texte}</text>`);
  }
  for (const { y, texte } of dessin.cotesY) morceaux.push(`<text x="${cadre.x - 1}" y="${y + 0.9}" text-anchor="end">${texte}</text>`);
  for (const { x, texte } of dessin.extremites) {
    morceaux.push(`<text x="${x}" y="${cadre.y - 1.5}" text-anchor="middle" class="extremite">${texte}</text>`);
  }
  // 0.369.0 : profondeur de vue (estompée, derrière), objets coupés, tranchées et tuyaux, limites du cadastre.
  for (const { couleur, lignes } of dessin.arrieres ?? []) {
    for (const ligne of lignes) morceaux.push(`<polyline points="${ligne.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ')}" stroke="${rvb(couleur)}" class="profil arriere" />`);
  }
  for (const o of dessin.objets ?? []) {
    const pts = o.points.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
    morceaux.push(o.ferme
      ? `<polygon points="${pts}" class="${o.pale ? 'objet-coupe pale' : 'objet-coupe'}" style="stroke:${o.couleur};fill:${o.couleur}33" />`
      : `<polyline points="${pts}" class="${o.pale ? 'objet-coupe pale' : 'objet-coupe'}" style="stroke:${o.couleur}" />`);
  }
  for (const t of dessin.tuyaux ?? []) {
    if (t.forme.length > 1) morceaux.push(`<polyline points="${t.forme.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ')}" class="tranchee-coupe" />`);
    morceaux.push(`<ellipse cx="${t.cx.toFixed(2)}" cy="${t.cy.toFixed(2)}" rx="${t.rx.toFixed(2)}" ry="${t.ry.toFixed(2)}" class="tuyau-coupe" style="stroke:${t.couleur};fill:${t.couleur}55" />`);
  }
  for (const l of dessin.limites ?? []) {
    morceaux.push(`<line x1="${l.x.toFixed(2)}" y1="${(l.y - 3).toFixed(2)}" x2="${l.x.toFixed(2)}" y2="${(l.y + 1).toFixed(2)}" class="limite-coupe"${l.couleur ? ` style="stroke:${l.couleur}"` : ''} />`);
  }
  // Profils des surfaces
  for (const { couleur, lignes } of dessin.courbes) {
    for (const ligne of lignes) {
      morceaux.push(`<polyline points="${ligne.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ')}" stroke="${rvb(couleur)}" class="profil" />`);
    }
  }
  // 0.368.0 : points proches (rond plein ; rond vide s'il est posé sur la surface) et leur nom.
  for (const p of dessin.points ?? []) {
    morceaux.push(`<circle cx="${p.x.toFixed(2)}" cy="${p.y.toFixed(2)}" r="0.9" class="${p.posee ? 'point-coupe pose' : 'point-coupe'}" />`);
    morceaux.push(`<text x="${p.x.toFixed(2)}" y="${(p.y - 1.5).toFixed(2)}" text-anchor="middle" class="nom-point-coupe">${echapperSvg(p.nom)}</text>`);
  }
  // Mesures (cote et pente) : trait pointillé entre les 2 points, texte au milieu.
  for (const m of dessin.mesures ?? []) {
    morceaux.push(`<line x1="${m.x1.toFixed(2)}" y1="${m.y1.toFixed(2)}" x2="${m.x2.toFixed(2)}" y2="${m.y2.toFixed(2)}" class="mesure-coupe" />`);
    for (const [x, y] of [[m.x1, m.y1], [m.x2, m.y2]]) morceaux.push(`<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="0.7" class="bout-mesure-coupe" />`);
    morceaux.push(`<text x="${((m.x1 + m.x2) / 2).toFixed(2)}" y="${(Math.min(m.y1, m.y2) - 1.5).toFixed(2)}" text-anchor="middle" class="texte-mesure-coupe">${echapperSvg(m.texte)}</text>`);
  }
  return `<svg class="dessin-coupe" viewBox="0 0 ${largeur} ${hauteur}" role="img" aria-label="${dessin.titre}">${morceaux.join('')}</svg>`;
}

/**
 * Accroche de l'outil Mesurer et du curseur de la coupe (0.438.0, demande n° 112), en mm du dessin.
 * Ordre : sommet dessiné (profils, points, objets, tuyaux, limites) ou croisement de deux traits à moins de "rayon",
 * sinon point sur un trait (profil ou objet) à moins de "rayonLigne", sinon le point tel quel.
 * dessin : voir preparerDessinCoupe ; ici : { x, y }.
 * Renvoie { x, y, sorte: 'sommet' | 'croisement' | 'ligne' | 'libre' }.
 */
export function accrocheDansDessin(dessin, ici, { rayon = 2.5, rayonLigne = 2 } = {}) {
  const traits = [
    ...dessin.courbes.flatMap((c) => c.lignes),
    ...(dessin.objets ?? []).filter((o) => !o.pale).map((o) => (o.ferme ? [...o.points, o.points[0]] : o.points)),
  ];
  // Segments près du point seulement (les autres ne peuvent ni accrocher ni croiser près de lui).
  const segments = [];
  traits.forEach((trait, n) => {
    for (let i = 1; i < trait.length; i++) {
      const [a, b] = [trait[i - 1], trait[i]];
      if (Math.min(a.x, b.x) - rayon > ici.x || Math.max(a.x, b.x) + rayon < ici.x) continue;
      if (Math.min(a.y, b.y) - rayon > ici.y || Math.max(a.y, b.y) + rayon < ici.y) continue;
      segments.push({ a, b, n });
    }
  });
  const sommets = [
    ...segments.flatMap((s) => [s.a, s.b]),
    ...(dessin.points ?? []),
    ...(dessin.tuyaux ?? []).map((t) => ({ x: t.cx, y: t.cy + t.ry })),
    ...(dessin.limites ?? []),
  ].map((p) => ({ x: p.x, y: p.y, sorte: 'sommet' }));
  // Croisements entre deux traits différents (ex. terrain et projet).
  for (let i = 0; i < segments.length; i++) {
    for (let j = i + 1; j < segments.length; j++) {
      if (segments[i].n === segments[j].n) continue;
      const c = croisement(segments[i], segments[j]);
      if (c) sommets.push({ ...c, sorte: 'croisement' });
    }
  }
  let meilleur = null;
  let dMin = rayon;
  for (const p of sommets) {
    const d = Math.hypot(p.x - ici.x, p.y - ici.y);
    if (d < dMin) [dMin, meilleur] = [d, p];
  }
  if (meilleur) return meilleur;
  dMin = rayonLigne;
  for (const { a, b } of segments) {
    const p = piedSurSegment(ici, a, b);
    const d = Math.hypot(p.x - ici.x, p.y - ici.y);
    if (d < dMin) [dMin, meilleur] = [d, { ...p, sorte: 'ligne' }];
  }
  return meilleur ?? { x: ici.x, y: ici.y, sorte: 'libre' };
}

/** Point du segment a → b le plus proche de p (en mm du dessin). */
function piedSurSegment(p, a, b) {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const l2 = dx * dx + dy * dy;
  const t = l2 === 0 ? 0 : Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
  return { x: a.x + t * dx, y: a.y + t * dy };
}

/** Croisement de deux segments { a, b } (en mm du dessin), ou null s'ils ne se coupent pas. */
function croisement(s1, s2) {
  const [rx, ry, sx, sy] = [s1.b.x - s1.a.x, s1.b.y - s1.a.y, s2.b.x - s2.a.x, s2.b.y - s2.a.y];
  const det = rx * sy - ry * sx;
  if (Math.abs(det) < 1e-12) return null; // parallèles
  const [qx, qy] = [s2.a.x - s1.a.x, s2.a.y - s1.a.y];
  const t = (qx * sy - qy * sx) / det;
  const u = (qx * ry - qy * rx) / det;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return { x: s1.a.x + t * rx, y: s1.a.y + t * ry };
}
