import { coinsDeLImage } from './pdf-image.js';

// Recalage d'un plan DXF qui n'est pas en MN95 (coordonnées locales d'un plan d'architecte,
// d'un plan décalé…). Méthode validée par l'utilisateur (23.10.2026) : transformation de Helmert
// complète à 4 paramètres (déplacement Est et Nord, rotation, échelle), seulement en plan :
//   Est  = a·x − b·y + tEst
//   Nord = b·x + a·y + tNord
// avec x, y les coordonnées du DXF (m), échelle = √(a² + b²), rotation = atan2(b, a).
// Les altitudes ne changent pas.
// - 2 points de calage : la solution est exacte (aucun écart).
// - 3 points ou plus : moindres carrés ; l'écart de chaque point est donné, et on peut en
//   désactiver un (point douteux).
// Calcul par rapport au centre de gravité des points, pour garder de bons chiffres avec de
// grandes coordonnées (2 600 000 m).

/**
 * Paramètres de Helmert à partir des points de calage [{ x, y, est, nord, actif }] (m) ; seuls
 * les points actifs (actif !== false) comptent. Renvoie { a, b, tEst, tNord, echelle, rotation
 * (radians), ecarts: [{ dEst, dNord, distance } ou null pour un point désactivé], ecartType (m,
 * null avec 2 points) } ou { erreur } (moins de 2 points, points confondus).
 */
export function calculerHelmert(paires) {
  const actives = paires.filter((p) => p.actif !== false);
  if (actives.length < 2) return { erreur: 'il faut au moins 2 points de calage actifs' };
  const n = actives.length;
  const moyenne = (cle) => actives.reduce((somme, p) => somme + p[cle], 0) / n;
  const xm = moyenne('x');
  const ym = moyenne('y');
  const em = moyenne('est');
  const nm = moyenne('nord');
  let sommeCarres = 0;
  let sommeA = 0;
  let sommeB = 0;
  for (const p of actives) {
    const dx = p.x - xm;
    const dy = p.y - ym;
    const de = p.est - em;
    const dn = p.nord - nm;
    sommeCarres += dx * dx + dy * dy;
    sommeA += dx * de + dy * dn;
    sommeB += dx * dn - dy * de;
  }
  if (sommeCarres < 1e-9) return { erreur: 'les points de calage sont confondus sur le plan DXF' };
  const a = sommeA / sommeCarres;
  const b = sommeB / sommeCarres;
  const tEst = em - a * xm + b * ym;
  const tNord = nm - b * xm - a * ym;
  const parametres = { a, b, tEst, tNord, echelle: Math.hypot(a, b), rotation: Math.atan2(b, a) };

  // Écart de chaque point : coordonnées transformées − coordonnées MN95 données.
  let sommeEcarts = 0;
  const ecarts = paires.map((p) => {
    const { est, nord } = appliquerHelmert(parametres, p.x, p.y);
    const ecart = { dEst: est - p.est, dNord: nord - p.nord, distance: Math.hypot(est - p.est, nord - p.nord) };
    if (p.actif !== false) sommeEcarts += ecart.dEst ** 2 + ecart.dNord ** 2;
    return ecart;
  });
  // Écart-type d'une coordonnée : 2 équations par point, 4 inconnues.
  const ecartType = n > 2 ? Math.sqrt(sommeEcarts / (2 * n - 4)) : null;
  return { ...parametres, ecarts, ecartType };
}

/** Coordonnées MN95 { est, nord } d'un point du DXF (x, y en m). */
export function appliquerHelmert({ a, b, tEst, tNord }, x, y) {
  return { est: a * x - b * y + tEst, nord: b * x + a * y + tNord };
}

/**
 * Réglages d'une hachure après recalage (0.395.0) : le motif tourne et grandit avec le plan. angle et angles des lignes
 * du motif (°) + rotation ; échelle, décalages et tirets × échelle ; point de base transformé comme le dessin (Helmert).
 */
export function hachureRecalee(hach, parametres) {
  const { rotation = 0, echelle = 1 } = parametres;
  const degres = (rotation * 180) / Math.PI;
  const c = Math.cos(rotation);
  const s = Math.sin(rotation);
  const arrondi = (v) => Math.round(v * 1e6) / 1e6;
  return {
    ...hach,
    angle: arrondi((hach.angle ?? 0) + degres),
    echelle: arrondi((hach.echelle ?? 1) * echelle),
    motif: (hach.motif ?? []).map((m) => {
      const base = appliquerHelmert(parametres, m.bx, m.by);
      return {
        ...m,
        a: arrondi(m.a + degres),
        bx: arrondi(base.est),
        by: arrondi(base.nord),
        ox: arrondi((m.ox * c - m.oy * s) * echelle),
        oy: arrondi((m.ox * s + m.oy * c) * echelle),
        t: m.t.map((v) => arrondi(v * echelle)),
      };
    }),
  };
}

/** Rotation en gons (400 gon = un tour) et en degrés, pour l'affichage. */
export function rotationLisible(rotation) {
  return { gon: (rotation * 200) / Math.PI, degres: (rotation * 180) / Math.PI };
}

/**
 * Plan recalé : mêmes objets, coordonnées transformées (en plan seulement), rangés comme à la
 * lecture (voir topo/dxf-plan.js) : origine au mètre (coin sud-ouest), coordonnées au mm.
 * Rayons des cercles et hauteurs des textes multipliés par l'échelle, angles des textes tournés.
 * Renvoie { origine, bornes, contenu }.
 */
export function recalerContenu(plan, parametres) {
  const { origine, contenu = {} } = plan;
  const versMn95 = (x, y) => appliquerHelmert(parametres, origine.est + x, origine.nord + y);
  // 1. Tout en coordonnées absolues transformées.
  const transformerSuite = (p) => {
    const sortie = [];
    for (let i = 0; i < p.length; i += 2) {
      const { est, nord } = versMn95(p[i], p[i + 1]);
      sortie.push(est, nord);
    }
    return sortie;
  };
  const degres = (parametres.rotation * 180) / Math.PI;
  const absolu = {
    traits: (contenu.traits ?? []).map((t) => ({ ...t, p: transformerSuite(t.p) })),
    pleins: (contenu.pleins ?? []).map((t) => ({ ...t, p: transformerSuite(t.p), ...(t.hach ? { hach: hachureRecalee(t.hach, parametres) } : {}) })),
    cercles: (contenu.cercles ?? []).map((c) => ({ ...c, ...xy(versMn95(c.x, c.y)), r: c.r * parametres.echelle })),
    textes: (contenu.textes ?? []).map((t) => ({ ...t, ...xy(versMn95(t.x, t.y)), h: t.h * parametres.echelle, a: (t.a ?? 0) + degres })),
    points: (contenu.points ?? []).map((p) => ({ ...p, ...xy(versMn95(p.x, p.y)) })),
  };
  // 2. Bornes et nouvelle origine (coin sud-ouest arrondi au mètre).
  let estMin = Infinity;
  let nordMin = Infinity;
  let estMax = -Infinity;
  let nordMax = -Infinity;
  const borner = (e, n) => {
    estMin = Math.min(estMin, e);
    nordMin = Math.min(nordMin, n);
    estMax = Math.max(estMax, e);
    nordMax = Math.max(nordMax, n);
  };
  for (const liste of [absolu.traits, absolu.pleins]) for (const t of liste) for (let i = 0; i < t.p.length; i += 2) borner(t.p[i], t.p[i + 1]);
  for (const c of absolu.cercles) {
    borner(c.x - c.r, c.y - c.r);
    borner(c.x + c.r, c.y + c.r);
  }
  for (const objet of [...absolu.textes, ...absolu.points]) borner(objet.x, objet.y);
  // Image d'un PDF scanné (0.130.0) : ses 4 coins transformés comptent aussi.
  const imageAbsolue = contenu.image ? imageRecalee(contenu.image, origine, parametres) : null;
  if (imageAbsolue) for (const [e, n] of coinsDeLImage(imageAbsolue)) borner(e, n);
  if (!Number.isFinite(estMin)) return { origine: { ...origine }, bornes: plan.bornes, contenu };
  const nouvelle = { est: Math.floor(estMin), nord: Math.floor(nordMin) };
  // 3. Coordonnées par rapport à la nouvelle origine, au mm.
  const mm = (v) => Math.round(v * 1000) / 1000;
  const local = (p) => p.map((v, i) => mm(v - (i % 2 === 0 ? nouvelle.est : nouvelle.nord)));
  const relatif = (o) => ({ ...o, x: mm(o.x - nouvelle.est), y: mm(o.y - nouvelle.nord) });
  return {
    origine: nouvelle,
    bornes: { estMin, nordMin, estMax, nordMax },
    contenu: {
      traits: absolu.traits.map((t) => ({ ...t, p: local(t.p) })),
      pleins: absolu.pleins.map((t) => ({ ...t, p: local(t.p) })),
      cercles: absolu.cercles.map((c) => ({ ...relatif(c), r: mm(c.r) })),
      textes: absolu.textes.map((t) => ({ ...relatif(t), h: mm(t.h), a: Math.round(t.a * 100) / 100 })),
      points: absolu.points.map(relatif),
      ...(imageAbsolue ? { image: decalerImage(imageAbsolue, nouvelle) } : {}),
    },
  };
}

/**
 * Image d'un plan PDF scanné, recalée (0.130.0) : la transformation de Helmert devient une
 * matrice [a, b, c, d, e, f] (x' = a·x + c·y + e, y' = b·x + d·y + f) qui va du repère de l'image
 * (coin bas gauche en 0, 0, m) aux coordonnées MN95. Une matrice déjà présente est gardée (appliquée avant).
 */
export function imageRecalee(image, origine, { a, b, tEst, tNord }) {
  // Point de l'image (x, y) → plan lu : (origine + x, origine + y) → MN95 par Helmert.
  const helmert = [a, b, -b, a, a * origine.est - b * origine.nord + tEst, b * origine.est + a * origine.nord + tNord];
  return { ...image, matrice: image.matrice ? composerMatrices(helmert, image.matrice) : helmert };
}

/** Même image, dans le repère d'une autre origine (coordonnées par rapport à « origine »). */
function decalerImage(image, origine) {
  const m = image.matrice;
  return { ...image, matrice: [m[0], m[1], m[2], m[3], m[4] - origine.est, m[5] - origine.nord] };
}

/** Matrice qui applique d'abord « m2 » puis « m1 ». */
function composerMatrices(m1, m2) {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
}

const xy = ({ est, nord }) => ({ x: est, y: nord });

// Plans recalés déjà calculés (pour ne pas tout retransformer à chaque dessin).
const recales = new WeakMap();

/**
 * Plan à afficher et à utiliser (implantation, accroches, export) : le plan recalé s'il a un
 * recalage appliqué (plan.recalage = { paires, parametres, applique }), sinon le plan tel quel.
 * Le plan d'origine n'est pas modifié (le recalage s'annule). Le plan recalé lit tout le reste
 * (nom, calques, couleur, visible) sur le plan d'origine.
 */
export function planRecale(plan) {
  // Maquette IFC (0.263.0) : son recalage se fait sur la maquette elle-même (voir plan/coupe-ifc.js).
  if (plan.ifc) return plan;
  const parametres = plan.recalage?.applique ? plan.recalage.parametres : null;
  if (!parametres) return plan;
  const cle = JSON.stringify(parametres);
  const enCache = recales.get(plan);
  if (enCache?.cle === cle) return enCache.plan;
  const recale = Object.assign(Object.create(plan), recalerContenu(plan, parametres));
  recales.set(plan, { cle, plan: recale });
  return recale;
}

/**
 * Étape du recalage d'un plan DXF (0.92.0, demande du 29.10.2026) : 4 étapes pour 2 points, puis
 * 2 de plus par point de contrôle.
 * - étape impaire : toucher le point sur le DXF à recaler (accroche sur ce DXF) ;
 * - étape paire : donner sa position calée (point levé ou de contrôle, accroche d'un autre DXF, GNSS).
 * nbPaires : points de calage déjà faits ; choixFait : le point du DXF à recaler est touché.
 * Renvoie { numero, total, sorte ('dxf' ou 'cale'), rang (n° du point de calage), pret (≥ 2 points) }.
 */
export function etapeRecalage(nbPaires, choixFait) {
  const numero = 2 * nbPaires + (choixFait ? 2 : 1);
  return { numero, total: Math.max(4, numero), sorte: choixFait ? 'cale' : 'dxf', rang: nbPaires + 1, pret: nbPaires >= 2 };
}

// --- Calage par axes (0.152.0, Expert, demande du 07.11) ---------------------------------------
// Deux lignes sur le plan à caler et les deux mêmes lignes déjà en MN95 (autre plan, levé, dessin, ou
// ligne entre 2 points). Le croisement des 2 lignes du plan va sur le croisement des 2 lignes MN95 ;
// la rotation est prise sur la 1re ligne (choix de l'utilisateur) ; la 2e ligne sert de contrôle
// (écart d'angle montré). L'échelle n'est pas donnée par 2 lignes : 1, ou mise à l'échelle avant
// (2 points du plan et leur distance réelle). Une ligne n'a pas de sens : la rotation est connue à
// 180° près ; on prend celle qui tourne le moins, « Tourner de 180° » donne l'autre.

/** Croisement des droites (infinies) a1-b1 et a2-b2, points { x, y } : { x, y } ou null si parallèles. */
export function croisementDroites(a1, b1, a2, b2) {
  const rx = b1.x - a1.x;
  const ry = b1.y - a1.y;
  const sx = b2.x - a2.x;
  const sy = b2.y - a2.y;
  const det = rx * sy - ry * sx;
  const longueurs = Math.hypot(rx, ry) * Math.hypot(sx, sy);
  if (longueurs === 0 || Math.abs(det) / longueurs < Math.sin((0.5 * Math.PI) / 180)) return null; // moins de 0,5° : parallèles
  const t = ((a2.x - a1.x) * sy - (a2.y - a1.y) * sx) / det;
  return { x: a1.x + rx * t, y: a1.y + ry * t };
}

/** Angle ramené dans ]−π/2, π/2] (une droite n'a pas de sens). */
function angleDeDroite(angle) {
  let a = angle % Math.PI;
  if (a <= -Math.PI / 2) a += Math.PI;
  if (a > Math.PI / 2) a -= Math.PI;
  return a;
}

/**
 * Échelle d'un plan par 2 points (x, y du plan) et leur distance réelle (m) : distance ÷ longueur
 * sur le plan. Renvoie le facteur, ou null (points confondus, distance pas positive).
 */
export function echelleParDeuxPoints(p1, p2, distance) {
  const longueur = Math.hypot(p2.x - p1.x, p2.y - p1.y);
  if (!(longueur > 1e-6) || !(distance > 0)) return null;
  return distance / longueur;
}

/**
 * Calage par axes. lignesPlan : [l1, l2] et lignesCalees : [L1, L2], chaque ligne { a, b } avec des
 * points { x, y } (plan) ou { est, nord } (MN95). echelle : facteur (1 au départ) ; tourne : vrai pour
 * la rotation à 180° de l'autre. Renvoie les paramètres de Helmert { a, b, tEst, tNord, echelle,
 * rotation } (mêmes que calculerHelmert) avec ecartAngle (rad : angle MN95 de la 2e ligne − angle de la
 * 2e ligne du plan une fois tournée, ramené à ±90°), croisementPlan { x, y }, croisementCale
 * { est, nord }, ou { erreur }.
 */
export function calageParAxes(lignesPlan, lignesCalees, { echelle = 1, tourne = false } = {}) {
  const versXy = (p) => ('x' in p ? p : { x: p.est, y: p.nord });
  const [l1, l2] = lignesPlan.map((l) => ({ a: versXy(l.a), b: versXy(l.b) }));
  const [m1, m2] = lignesCalees.map((l) => ({ a: versXy(l.a), b: versXy(l.b) }));
  if (!l1 || !l2 || !m1 || !m2) return { erreur: 'il faut 2 lignes sur le plan et 2 lignes calées' };
  const P = croisementDroites(l1.a, l1.b, l2.a, l2.b);
  if (!P) return { erreur: 'les 2 lignes du plan à caler sont parallèles (ou presque) : pas de croisement' };
  const Q = croisementDroites(m1.a, m1.b, m2.a, m2.b);
  if (!Q) return { erreur: 'les 2 lignes calées sont parallèles (ou presque) : pas de croisement' };
  const angle = (l) => Math.atan2(l.b.y - l.a.y, l.b.x - l.a.x);
  const rotation = angleDeDroite(angle(m1) - angle(l1)) + (tourne ? Math.PI : 0);
  const ecartAngle = angleDeDroite(angle(m2) - (angle(l2) + rotation));
  const a = echelle * Math.cos(rotation);
  const b = echelle * Math.sin(rotation);
  const tEst = Q.x - (a * P.x - b * P.y);
  const tNord = Q.y - (b * P.x + a * P.y);
  return { a, b, tEst, tNord, echelle, rotation, ecartAngle, croisementPlan: P, croisementCale: { est: Q.x, nord: Q.y } };
}
