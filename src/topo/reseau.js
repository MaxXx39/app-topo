// Réseaux (canalisations) : une polyligne avec un fil d'eau (FE) à chaque sommet, un diamètre extérieur
// et, facultatif, une tranchée. Application « Réseaux » (0.235.0, Expert, test).
// Unités : m, MN95 (Est, Nord, altitude). Le FE est l'altitude du BAS EXTÉRIEUR du tuyau (choix du 14.11,
// pas d'épaisseur de paroi). Le côté « gauche » / « droite » est celui que l'on voit en allant vers la fin.
import { ligneParallele, altitudeSurLigne, penteDuSegment, longueurPolyligne, positionSurLigne, pointALAbscisse } from './ligne-implantation.js';
import { nouvelIdentifiant } from './surface.js';

/** Types de réseau de départ (couleur proposée, à valider avec l'utilisateur). */
export const TYPES_RESEAU = [
  { cle: 'Drainage', couleur: '#16a34a' },
  { cle: 'EU', couleur: '#92400e' },
  { cle: 'EC', couleur: '#2563eb' },
  { cle: 'AEP', couleur: '#0891b2' },
  { cle: 'Gaz', couleur: '#ca8a04' },
];

/** Couleur d'un type (gris si le type est inconnu). */
export function couleurDuType(type) {
  return TYPES_RESEAU.find((t) => t.cle === type)?.couleur ?? '#64748b';
}

/**
 * Couleur d'un réseau (0.414.0, demande n° 66) : celle gardée avec lui (type créé par l'utilisateur), sinon celle de son type.
 */
export function couleurDuReseau(reseau) {
  return reseau?.couleur || couleurDuType(reseau?.type);
}

/**
 * Types proposés : ceux de départ, puis ceux partagés par Drive (0.423.0, demande n° 13, pour tous les appareils et tous
 * les projets, marqués partage: true), puis ceux créés dans le projet (marqués ajoute: true). [{ cle, couleur }] ; un nom
 * déjà vu (sans tenir compte des majuscules) est ignoré.
 */
export function typesDuProjet(autres = [], partages = []) {
  const vus = new Set(TYPES_RESEAU.map((t) => t.cle.toLowerCase()));
  const res = [...TYPES_RESEAU];
  const ajouter = (liste, marque) => {
    for (const t of liste ?? []) {
      const cle = String(t?.cle ?? '').trim();
      if (!cle || vus.has(cle.toLowerCase())) continue;
      vus.add(cle.toLowerCase());
      res.push({ cle, couleur: t.couleur || '#64748b', ajoute: true, ...(marque ? { partage: true } : {}) });
    }
  };
  ajouter(partages, true);
  ajouter(autres, false);
  return res;
}

/** Types de réseau partagés remis en ordre : [{ cle, couleur }] avec un nom, couleur '#rrggbb', sans double. */
export function nettoyerTypesReseau(liste) {
  const vus = new Set();
  const res = [];
  for (const t of Array.isArray(liste) ? liste : []) {
    const cle = String(t?.cle ?? '').trim();
    if (!cle || vus.has(cle.toLowerCase())) continue;
    vus.add(cle.toLowerCase());
    res.push({ cle, couleur: /^#[0-9a-f]{6}$/i.test(String(t.couleur ?? '')) ? t.couleur : '#64748b' });
  }
  return res;
}

/**
 * Brouillon de l'écran « Créer » rempli avec un réseau déjà enregistré (0.423.0, demande n° 13 : modifier après coup).
 * Les textes sont ceux des champs (FE en m à 3 décimales, Ø en mm) ; un FE interpolé reste vide (il est recalculé).
 */
export function champsDuReseau(r) {
  const mmTexte = (m) => String(Math.round(m * 1000));
  return {
    type: r.type,
    nom: r.nom,
    diametre: mmTexte(r.diametre),
    sommets: r.sommets.map((s) => ({
      est: s.est, nord: s.nord, ...(s.nom != null ? { nom: s.nom } : {}),
      fe: s.interpole || !nombreOk(s.fe) ? '' : s.fe.toFixed(3),
      pente: '',
      ...(typeof s.diametre === 'number' && s.diametre > 0 ? { diametre: mmTexte(s.diametre) } : {}),
    })),
    surfaceId: r.surfaceId ?? '',
    tranchee: r.tranchee
      ? { actif: true, hauteur: r.tranchee.hauteur.toFixed(3), largeur: r.tranchee.largeur.toFixed(3), talus: r.tranchee.talus === 0 ? '' : r.tranchee.talus.toFixed(3), droit: r.tranchee.talus === 0 }
      : { actif: false, hauteur: '', largeur: '', talus: '', droit: false },
  };
}

/**
 * Diamètre extérieur (m) du segment n° i (du sommet i au sommet i + 1) (0.414.0, demande n° 66) : celui tapé pour ce
 * tronçon (gardé sur le sommet d'arrivée, comme la pente), sinon celui du réseau.
 */
export function diametreDuSegment(reseau, i) {
  const d = reseau.sommets[i + 1]?.diametre;
  return typeof d === 'number' && d > 0 ? d : reseau.diametre;
}

/** Diamètre (m) au sommet k : celui du segment qui y arrive (le 1er sommet : celui du 1er segment). */
export function diametreAuSommet(reseau, k) {
  return diametreDuSegment(reseau, Math.max(0, k - 1));
}

/** Diamètre (m) à "abscisse" m du début (le segment où l'on est). */
export function diametreALAbscisse(reseau, abscisse) {
  let cumul = 0;
  for (let i = 0; i + 1 < reseau.sommets.length; i++) {
    const [a, b] = [reseau.sommets[i], reseau.sommets[i + 1]];
    cumul += Math.hypot(b.est - a.est, b.nord - a.nord);
    if (abscisse <= cumul + 1e-9) return diametreDuSegment(reseau, i);
  }
  return diametreDuSegment(reseau, Math.max(0, reseau.sommets.length - 2));
}

/** Vrai si tous les tronçons n'ont pas le même diamètre. */
export function diametresVariables(reseau) {
  const liste = reseau.sommets.slice(1).map((_, i) => diametreDuSegment(reseau, i));
  return liste.some((d) => Math.abs(d - liste[0]) > 1e-9);
}

/** Abscisse (m depuis le début) de chaque sommet du réseau. */
export function abscissesDesSommets(reseau) {
  const res = [0];
  for (let k = 1; k < reseau.sommets.length; k++) res.push(res[k - 1] + Math.hypot(reseau.sommets[k].est - reseau.sommets[k - 1].est, reseau.sommets[k].nord - reseau.sommets[k - 1].nord));
  return res;
}

const nombreOk = (v) => typeof v === 'number' && Number.isFinite(v);

/**
 * Nouveau réseau. tranchee : null ou { hauteur (m, du fond de la tranchée au FE), largeur (m, au fond),
 * talus (H/V : 0.5 = 0,5 m de large pour 1 m de haut ; 0 = bords droits, blindage) }.
 * sommets : [{ est, nord, fe, nom? }].
 */
export function nouveauReseau({ type, nom, diametre, sommets, tranchee = null, surfaceId = null, source = 'points' }) {
  return {
    id: nouvelIdentifiant(),
    type,
    nom,
    diametre,
    sommets: sommets.map((s) => ({ ...s })),
    tranchee: tranchee ? { ...tranchee } : null,
    surfaceId,
    source,
  };
}

/** Texte de l'erreur qui empêche d'enregistrer ce réseau, ou null s'il est correct. */
export function erreurReseau(reseau) {
  if (!reseau.nom || !String(reseau.nom).trim()) return 'Le réseau n\'a pas de nom.';
  if (!(reseau.sommets?.length >= 2)) return 'Il faut au moins 2 points.';
  if (!nombreOk(reseau.diametre) || reseau.diametre <= 0) return 'Le diamètre extérieur doit être plus grand que 0.';
  const sansFe = reseau.sommets.findIndex((s) => !nombreOk(s.fe));
  if (sansFe >= 0) return `Le fil d'eau du point ${sansFe + 1} manque.`;
  if (longueurPolyligne(reseau.sommets) === 0) return 'Les points sont tous au même endroit.';
  const mauvaisDiametre = reseau.sommets.findIndex((s) => s.diametre != null && !(nombreOk(s.diametre) && s.diametre > 0));
  if (mauvaisDiametre >= 0) return `Le diamètre du tronçon ${mauvaisDiametre} → ${mauvaisDiametre + 1} doit être plus grand que 0.`;
  const t = reseau.tranchee;
  if (t) {
    if (!nombreOk(t.hauteur) || t.hauteur < 0) return 'Tranchée : la hauteur sous le fil d\'eau doit être 0 ou plus.';
    if (!nombreOk(t.largeur) || t.largeur <= 0) return 'Tranchée : la largeur au fond doit être plus grande que 0.';
    if (!nombreOk(t.talus) || t.talus < 0) return 'Tranchée : la pente du talus doit être 0 (bords droits) ou plus.';
  }
  return null;
}

/** Sommets avec « altitude » = fil d'eau (pour les calculs de ligne). */
export function sommetsFe(reseau) {
  return reseau.sommets.map((s) => ({ est: s.est, nord: s.nord, altitude: s.fe }));
}

/** Longueur en plan du réseau (m). */
export function longueurReseau(reseau) {
  return longueurPolyligne(reseau.sommets);
}

/** Pente de chaque segment (%, positive en montant vers la fin) : dénivelé ÷ longueur en plan × 100. */
export function pentesDesSegments(reseau) {
  const s = sommetsFe(reseau);
  return s.slice(0, -1).map((_, i) => penteDuSegment(i, s));
}

/** Fil d'eau à "abscisse" m du début (null avant le début ou après la fin). */
export function feALAbscisse(reseau, abscisse) {
  return altitudeSurLigne(abscisse, sommetsFe(reseau));
}

/**
 * Bords du fond de la tranchée, à gauche et à droite (comme L1 / L2 du Guidage) : la polyligne décalée de
 * ± largeur / 2, à l'altitude « FE − hauteur ». null sans tranchée. Chaque bord : [{ est, nord, altitude }].
 */
export function bordsFondTranchee(reseau) {
  const t = reseau.tranchee;
  if (!t) return null;
  const base = reseau.sommets.map((s) => ({ est: s.est, nord: s.nord, altitude: s.fe - t.hauteur }));
  return { gauche: ligneParallele(base, -t.largeur / 2), droit: ligneParallele(base, t.largeur / 2) };
}

/**
 * Coupe en travers (perpendiculaire au réseau) à "abscisse" m du début, de "demiLargeur" m de chaque côté :
 * { debut, fin (extrémités de la ligne de coupe, gauche → droite), centre, tuyaux }.
 * tuyaux : tous les réseaux de la liste que la ligne de coupe croise, { reseau, x (m depuis le bord gauche
 * de la coupe), fe }, le réseau choisi au milieu. null si l'abscisse est hors du réseau.
 */
export function coupeEnTravers(reseaux, reseauId, abscisse, demiLargeur = 4) {
  const choisi = reseaux.find((r) => r.id === reseauId);
  if (!choisi) return null;
  if (!(abscisse >= 0 && abscisse <= longueurPolyligne(choisi.sommets))) return null;
  const pied = pointALAbscisse(choisi.sommets, abscisse);
  if (!pied) return null;
  const sur = positionSurLigne(pied, choisi.sommets);
  const droite = sur.droite;
  const debut = { est: pied.est - droite.est * demiLargeur, nord: pied.nord - droite.nord * demiLargeur };
  const fin = { est: pied.est + droite.est * demiLargeur, nord: pied.nord + droite.nord * demiLargeur };
  const tuyaux = [];
  for (const r of reseaux) {
    if (r.id === choisi.id) {
      tuyaux.push({ reseau: r, x: demiLargeur, fe: feALAbscisse(r, abscisse) ?? r.sommets[0].fe, diametre: diametreALAbscisse(r, abscisse) });
      continue;
    }
    for (let i = 0; i + 1 < r.sommets.length; i++) {
      const croise = croisementSegments(debut, fin, r.sommets[i], r.sommets[i + 1]);
      if (!croise) continue;
      const fe = r.sommets[i].fe + (r.sommets[i + 1].fe - r.sommets[i].fe) * croise.u;
      tuyaux.push({ reseau: r, x: croise.t * 2 * demiLargeur, fe, diametre: diametreDuSegment(r, i) });
    }
  }
  return { debut, fin, centre: pied, demiLargeur, tuyaux };
}

/** Croisement des segments p→q et a→b : { t (sur p→q), u (sur a→b) } entre 0 et 1, ou null. */
export function croisementSegments(p, q, a, b) {
  const dx = q.est - p.est;
  const dy = q.nord - p.nord;
  const ex = b.est - a.est;
  const ey = b.nord - a.nord;
  const d = dx * ey - dy * ex;
  if (Math.abs(d) < 1e-12) return null; // parallèles
  const t = ((a.est - p.est) * ey - (a.nord - p.nord) * ex) / d;
  const u = ((a.est - p.est) * dy - (a.nord - p.nord) * dx) / d;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return { t, u };
}

/** Hauteur au-dessus du FE où l'on arrête la tranchée quand il n'y a pas de surface de référence (m). */
export const HAUTEUR_SANS_SURFACE = 1.5;

/**
 * Forme de la tranchée dans une coupe en travers : [{ x, z }] (haut gauche, fond gauche, fond droit, haut droit).
 * xCentre : place du tuyau (m) ; fe : fil d'eau ; terrain(x) : altitude du terrain (ou null s'il n'y a pas de
 * surface : la tranchée s'arrête alors à FE + HAUTEUR_SANS_SURFACE). Talus 0 = bords droits (blindage).
 */
export function formeTranchee(xCentre, fe, tranchee, terrain = null) {
  const zFond = fe - tranchee.hauteur;
  const demi = tranchee.largeur / 2;
  const haut = (cote) => {
    let x = xCentre + cote * demi;
    let z = fe + HAUTEUR_SANS_SURFACE;
    if (terrain) {
      // Le talus monte jusqu'au terrain : on cherche où il le touche (quelques passes suffisent).
      for (let i = 0; i < 6; i++) {
        const zt = terrain(x);
        if (zt == null) break;
        z = zt;
        x = xCentre + cote * (demi + tranchee.talus * Math.max(0, z - zFond));
      }
    } else {
      x = xCentre + cote * (demi + tranchee.talus * (z - zFond));
    }
    return { x, z };
  };
  const g = haut(-1);
  const d = haut(1);
  return [g, { x: xCentre - demi, z: zFond }, { x: xCentre + demi, z: zFond }, d];
}

/**
 * Les autres réseaux qui croisent (en plan) le réseau choisi : [{ reseau, d (m depuis le début du réseau choisi), fe }].
 * Sert à les montrer dans la coupe dans l'axe.
 */
export function croisementsSurAxe(reseaux, reseauId) {
  const choisi = reseaux.find((r) => r.id === reseauId);
  if (!choisi) return [];
  const liste = [];
  for (const autre of reseaux) {
    if (autre.id === choisi.id) continue;
    let cumul = 0;
    for (let i = 0; i + 1 < choisi.sommets.length; i++) {
      const a = choisi.sommets[i];
      const b = choisi.sommets[i + 1];
      const l = Math.hypot(b.est - a.est, b.nord - a.nord);
      for (let j = 0; j + 1 < autre.sommets.length; j++) {
        const croise = croisementSegments(a, b, autre.sommets[j], autre.sommets[j + 1]);
        if (!croise) continue;
        liste.push({ reseau: autre, d: cumul + croise.t * l, fe: autre.sommets[j].fe + (autre.sommets[j + 1].fe - autre.sommets[j].fe) * croise.u, diametre: diametreDuSegment(autre, j) });
      }
      cumul += l;
    }
  }
  return liste.sort((x, y) => x.d - y.d);
}

/**
 * Réseaux croisés par une droite de coupe debut → fin (coupes d'Implanter › Surface, case « Cana »).
 * Pour chacun : { reseau, x (m depuis le début de la coupe), fe, etirement (1 / sin de l'angle entre la coupe et le réseau :
 * un tuyau coupé de biais paraît plus large), forme (tranchée [{ x, z }] ou null) }. terrainEn(x) : altitude du terrain ou null.
 */
export function tuyauxSurCoupe(reseaux, debut, fin, terrainEn = null) {
  const longueur = Math.hypot(fin.est - debut.est, fin.nord - debut.nord);
  if (longueur === 0) return [];
  const liste = [];
  for (const r of reseaux) {
    for (let i = 0; i + 1 < r.sommets.length; i++) {
      const [a, b] = [r.sommets[i], r.sommets[i + 1]];
      const croise = croisementSegments(debut, fin, a, b);
      if (!croise) continue;
      const lSegment = Math.hypot(b.est - a.est, b.nord - a.nord);
      const sinus = Math.abs((fin.est - debut.est) * (b.nord - a.nord) - (fin.nord - debut.nord) * (b.est - a.est)) / (longueur * lSegment);
      const etirement = 1 / Math.max(sinus, 0.1);
      const x = croise.t * longueur;
      const fe = a.fe + (b.fe - a.fe) * croise.u;
      const forme = r.tranchee
        ? formeTranchee(x, fe, r.tranchee, terrainEn).map((p) => ({ x: x + (p.x - x) * etirement, z: p.z }))
        : null;
      liste.push({ reseau: r, x, fe, etirement, forme, diametre: diametreDuSegment(r, i) });
    }
  }
  return liste.sort((p, q) => p.x - q.x);
}

/** Ce qu'on peut implanter sur un réseau : la ligne (axe ou bords du fond de tranchée) et l'altitude visée. */
export const CIBLES_RESEAU = [['axe', 'Axe du tuyau'], ['bordG', 'Bord G du fond'], ['bordD', 'Bord D du fond']];
export const ALTITUDES_RESEAU = [['fe', 'Fil d\'eau'], ['dessus', 'Dessus du tuyau'], ['fond', 'Fond de tranchée']];

/**
 * Ligne à implanter d'un réseau (même forme que celle d'Implanter › Ligne) : { nom, sommets [{ est, nord, altitude }], decalage }.
 * cible : 'axe', 'bordG' ou 'bordD' (bords du fond de tranchée : la ligne décalée de ± largeur / 2, comme L1 / L2 du Guidage) ;
 * altitude : 'fe' (le FE), 'dessus' (FE + diamètre) ou 'fond' (FE − hauteur de la tranchée). null si la tranchée manque pour ce choix.
 */
export function ligneAImplanterDuReseau(reseau, cible = 'axe', altitude = 'fe') {
  const t = reseau.tranchee;
  if ((cible !== 'axe' || altitude === 'fond') && !t) return null;
  const z = { fe: (s) => s.fe, dessus: (s, k) => s.fe + diametreAuSommet(reseau, k), fond: (s) => s.fe - t.hauteur }[altitude];
  if (!z) return null;
  const decalage = cible === 'bordG' ? -t.largeur / 2 : cible === 'bordD' ? t.largeur / 2 : 0;
  const quoi = { axe: 'axe', bordG: 'bord G du fond', bordD: 'bord D du fond' }[cible];
  const lib = { fe: 'FE', dessus: 'dessus', fond: 'fond' }[altitude];
  return {
    nom: `${reseau.nom} · ${quoi} · ${lib}`,
    sommets: reseau.sommets.map((s, k) => ({ est: s.est, nord: s.nord, altitude: z(s, k) })),
    decalage,
  };
}

/**
 * Fils d'eau interpolés (0.266.0, demande du 17.11) : un point sans FE, entre deux points qui en ont un, reçoit le FE
 * interpolé selon la longueur le long du tracé (en plan : entre deux FE la pente est constante, la longueur le long
 * du tuyau donne donc la même proportion). Avant le premier FE ou après le dernier : rien (à taper).
 * - sommets : [{ est, nord, fe }] (fe : nombre, ou null / vide)
 * Renvoie un tableau de la même longueur : { fe (m, au mm, ou null), interpole (vrai si calculé) }.
 */
export function fesInterpoles(sommets) {
  const fe = sommets.map((s) => (nombreOk(s.fe) ? s.fe : null));
  const cumul = [0];
  for (let k = 1; k < sommets.length; k++) cumul.push(cumul[k - 1] + Math.hypot(sommets[k].est - sommets[k - 1].est, sommets[k].nord - sommets[k - 1].nord));
  return fe.map((valeur, k) => {
    if (valeur != null) return { fe: valeur, interpole: false };
    let a = k - 1;
    while (a >= 0 && fe[a] == null) a--;
    let b = k + 1;
    while (b < fe.length && fe[b] == null) b++;
    if (a < 0 || b >= fe.length || cumul[b] === cumul[a]) return { fe: null, interpole: false };
    const r = (cumul[k] - cumul[a]) / (cumul[b] - cumul[a]);
    return { fe: Math.round((fe[a] + r * (fe[b] - fe[a])) * 1000) / 1000, interpole: true };
  });
}

/**
 * Diamètre et type lus dans le nom d'un calque DXF (0.266.0) : le nom peut être écrit n'importe comment
 * (« perrin-ec-200 » = EC, 200 mm ; « Aaa-800 » = 800 mm, type inconnu ; « C-EC_PVC_200 »).
 * Diamètre = premier nombre de 2 à 4 chiffres (mm) ; type = EC, EU, AEP, Gaz ou Drainage écrit comme un mot
 * (sans tenir compte des majuscules, aussi collé au nombre : « EC200 »).
 * Renvoie { diametre (mm, ou null), type (clé de TYPES_RESEAU, ou null) }.
 */
export function lireNomCalque(nom) {
  const texte = String(nom ?? '');
  const morceaux = texte.split(/[^A-Za-z0-9]+/).filter(Boolean);
  let diametre = null;
  let type = null;
  for (const morceau of morceaux) {
    const colle = morceau.match(/^([A-Za-z]+)(\d{2,4})$/); // « EC200 »
    const mot = colle ? colle[1] : morceau;
    const chiffres = colle ? colle[2] : /^\d{2,4}$/.test(morceau) ? morceau : null;
    if (diametre == null && chiffres) diametre = Number(chiffres);
    if (type == null) type = TYPES_RESEAU.find((t) => t.cle.toLowerCase() === mot.toLowerCase())?.cle ?? null;
  }
  return { diametre, type };
}

/**
 * Lignes d'un calque mises en tronçons (0.266.0, « Par calque ») : les lignes qui se touchent bout à bout (à 1 cm près)
 * sont mises ensemble, dans le bon sens ; un embranchement (3 lignes au même bout) arrête le tronçon.
 * - lignes : [[{ est, nord, altitude }]] ; renvoie [[{ est, nord, altitude }]] (un tableau de points par tronçon).
 */
export function tronconsDeLignes(lignes, tolerance = 0.01) {
  const restantes = lignes.filter((l) => l.length >= 2).map((l) => [...l]);
  const proche = (p, q) => Math.hypot(p.est - q.est, p.nord - q.nord) <= tolerance;
  // Nombre de bouts de lignes à cet endroit (pour voir les embranchements).
  const bouts = (p) => lignes.reduce((n, l) => n + (l.length >= 2 && proche(l[0], p) ? 1 : 0) + (l.length >= 2 && proche(l.at(-1), p) ? 1 : 0), 0);
  const troncons = [];
  while (restantes.length > 0) {
    let troncon = restantes.shift();
    for (let sens = 0; sens < 2; sens++) {
      for (;;) {
        const bout = troncon.at(-1);
        if (bouts(bout) !== 2) break; // bout libre ou embranchement
        const k = restantes.findIndex((l) => proche(l[0], bout) || proche(l.at(-1), bout));
        if (k < 0) break;
        const suite = restantes.splice(k, 1)[0];
        const dansLeSens = proche(suite[0], bout) ? suite : [...suite].reverse();
        troncon = [...troncon, ...dansLeSens.slice(1)];
      }
      troncon = troncon.reverse(); // puis on prolonge par l'autre bout
    }
    troncons.push(troncon);
  }
  return troncons;
}

/**
 * Fils d'eau de tout le tracé (0.267.0) : tapés, calculés par une pente tapée, ou interpolés.
 * - sommets : [{ est, nord, fe, pente }] (nombres, ou null) ; pente en % du point d'avant vers ce point, dans le sens du
 *   tracé (−2 = descend), rapportée à la longueur en plan (décidé le 17.11) : FE = FE d'avant + pente / 100 × longueur.
 * Un FE tapé passe avant une pente tapée. Les points restés sans FE entre deux FE connus sont interpolés (fesInterpoles).
 * Renvoie [{ fe (m, au mm, ou null), source: 'tape' | 'pente' | 'interpole' | null, pente (% du segment qui arrive, ou null) }].
 */
export function fesDuTrace(sommets) {
  const n = sommets.length;
  const fe = new Array(n).fill(null);
  const source = new Array(n).fill(null);
  const longueur = (k) => Math.hypot(sommets[k].est - sommets[k - 1].est, sommets[k].nord - sommets[k - 1].nord);
  const parPentes = () => {
    for (let k = 0; k < n; k++) {
      if (fe[k] != null) continue;
      if (nombreOk(sommets[k].fe)) {
        fe[k] = sommets[k].fe;
        source[k] = 'tape';
      } else if (k > 0 && nombreOk(sommets[k].pente) && fe[k - 1] != null) {
        fe[k] = Math.round((fe[k - 1] + (sommets[k].pente / 100) * longueur(k)) * 1000) / 1000;
        source[k] = 'pente';
      }
    }
  };
  parPentes();
  // Interpolation entre FE connus, puis les pentes qui suivent un point interpolé.
  const interpoles = fesInterpoles(sommets.map((s, k) => ({ est: s.est, nord: s.nord, fe: fe[k] })));
  interpoles.forEach((r, k) => {
    if (r.interpole) {
      fe[k] = r.fe;
      source[k] = 'interpole';
    }
  });
  parPentes();
  return fe.map((valeur, k) => {
    const l = k > 0 ? longueur(k) : 0;
    const pente = k > 0 && valeur != null && fe[k - 1] != null && l > 0 ? Math.round(((valeur - fe[k - 1]) / l) * 100 * 1000) / 1000 : null;
    return { fe: valeur, source: source[k], pente };
  });
}

/** Nom proposé pour un nouveau réseau (0.267.0) : « type-n », le premier numéro libre parmi les noms pris (EU-1, EU-2…). */
export function nomProposeReseau(type, nomsPris, deja = 0) {
  const pris = new Set(nomsPris);
  let n = 1;
  let restants = deja;
  for (;;) {
    const nom = `${type}-${n}`;
    if (!pris.has(nom)) {
      if (restants === 0) return nom;
      restants--;
    }
    n++;
  }
}

/**
 * Coupe en travers à l'endroit touché sur le plan (0.414.0, demande n° 66 : « voir la coupe n'importe où ») :
 * le réseau le plus proche du doigt (à moins de "tolerance" m), sinon le réseau choisi ; l'abscisse est le pied de la
 * perpendiculaire, ramené entre le début et la fin. Renvoie { reseauId, abscisse } ou null s'il n'y a pas de réseau.
 */
export function coupeAuToucher(reseaux, selectionId, position, tolerance) {
  let meilleur = null;
  for (const r of reseaux) {
    if (!(r.sommets?.length >= 2)) continue;
    const sur = positionSurLigne(position, r.sommets);
    if (!sur) continue;
    const L = longueurPolyligne(r.sommets);
    const abscisse = Math.min(Math.max(sur.abscisse, 0), L);
    const pied = pointALAbscisse(r.sommets, abscisse);
    const distance = pied ? Math.hypot(position.est - pied.est, position.nord - pied.nord) : Infinity;
    if (!meilleur || distance < meilleur.distance) meilleur = { reseauId: r.id, abscisse, distance };
  }
  if (meilleur && meilleur.distance <= tolerance) return { reseauId: meilleur.reseauId, abscisse: meilleur.abscisse };
  const choisi = reseaux.find((r) => r.id === selectionId) ?? reseaux[0];
  if (!choisi || !(choisi.sommets?.length >= 2)) return null;
  const sur = positionSurLigne(position, choisi.sommets);
  return sur ? { reseauId: choisi.id, abscisse: Math.min(Math.max(sur.abscisse, 0), longueurPolyligne(choisi.sommets)) } : null;
}

// --- Tranchée commune en escalier (0.427.0, demande n° 76, Expert) ---
// Plusieurs réseaux dans la même fouille, à des profondeurs différentes : chaque tuyau est sur sa marche.
// Marche d'un tuyau : de (bord gauche du tuyau − marge) à (bord droit + marge), au niveau « FE − lit ». Là où deux marches
// se recouvrent, le fond est celui de la plus basse (le tuyau du bas a besoin de toute sa marche) ; entre deux marches qui ne
// se touchent pas, le fond reste au niveau de la plus haute des deux voisines (on ne creuse pas plus que nécessaire). Les bords
// extérieurs montent jusqu'au terrain avec le talus (0 = bords droits, blindage).
// commune : { id, nom, reseaux: [ids, le 1er sert d'axe pour le volume], marge (m), lit (m sous le FE), talus (H/V) }.

/** Texte de l'erreur qui empêche d'enregistrer la tranchée commune, ou null. */
export function erreurTrancheeCommune(commune) {
  if (!(commune.reseaux?.length >= 2)) return 'Choisis au moins un autre réseau qui partage la fouille.';
  if (!nombreOk(commune.marge) || commune.marge < 0) return 'Tape la place entre le tuyau et le bord de sa marche (m, 0 ou plus).';
  if (!nombreOk(commune.lit) || commune.lit < 0) return 'Tape le lit sous le fil d\'eau (m, 0 si le tuyau est posé sur le fond).';
  if (!nombreOk(commune.talus) || commune.talus < 0) return 'La pente du talus doit être 0 (bords droits) ou plus.';
  return null;
}

/** Tranchée commune dont fait partie ce réseau, ou null. */
export function trancheeCommuneDe(communes, reseauId) {
  return (communes ?? []).find((c) => c.reseaux.includes(reseauId)) ?? null;
}

/**
 * Fond en escalier : [{ x0, x1, z }] de gauche à droite (marches fusionnées si même niveau). tuyaux : [{ x, fe, diametre }]
 * (x en m dans la coupe). Vide sans tuyau.
 */
export function marchesTrancheeCommune(tuyaux, { marge, lit }) {
  const marches = tuyaux.map((t) => ({ g: t.x - t.diametre / 2 - marge, d: t.x + t.diametre / 2 + marge, z: t.fe - lit }));
  if (marches.length === 0) return [];
  const bornes = [...new Set(marches.flatMap((m) => [m.g, m.d]))].sort((a, b) => a - b);
  const resultat = [];
  for (let k = 0; k + 1 < bornes.length; k++) {
    const [x0, x1] = [bornes[k], bornes[k + 1]];
    if (x1 - x0 < 1e-9) continue;
    const milieu = (x0 + x1) / 2;
    const dessus = marches.filter((m) => m.g <= milieu && m.d >= milieu);
    let z;
    if (dessus.length > 0) z = Math.min(...dessus.map((m) => m.z));
    else {
      // Entre deux marches : la plus haute des deux voisines.
      const gauche = marches.filter((m) => m.d <= milieu).reduce((a, m) => (!a || m.d > a.d ? m : a), null);
      const droite = marches.filter((m) => m.g >= milieu).reduce((a, m) => (!a || m.g < a.g ? m : a), null);
      z = Math.max(gauche.z, droite.z);
    }
    const avant = resultat.at(-1);
    if (avant && Math.abs(avant.z - z) < 1e-9 && Math.abs(avant.x1 - x0) < 1e-9) avant.x1 = x1;
    else resultat.push({ x0, x1, z });
  }
  return resultat;
}

/**
 * Forme de la tranchée commune dans une coupe en travers : [{ x, z }] (haut gauche, marches, haut droit), comme formeTranchee.
 * terrain(x) : altitude du terrain, ou null (la fouille s'arrête alors à FE le plus haut + HAUTEUR_SANS_SURFACE). null sans tuyau.
 */
export function formeTrancheeCommune(tuyaux, commune, terrain = null) {
  const marches = marchesTrancheeCommune(tuyaux, commune);
  if (marches.length === 0) return null;
  const talus = commune.talus ?? 0;
  const sansSurface = Math.max(...tuyaux.map((t) => t.fe)) + HAUTEUR_SANS_SURFACE;
  const haut = (xBord, zFond, cote) => {
    let x = xBord;
    let z = sansSurface;
    if (terrain) {
      for (let i = 0; i < 6; i++) {
        const zt = terrain(x);
        if (zt == null) break;
        z = zt;
        x = xBord + cote * talus * Math.max(0, z - zFond);
      }
    } else x = xBord + cote * talus * Math.max(0, z - zFond);
    return { x, z };
  };
  const premiere = marches[0];
  const derniere = marches.at(-1);
  const fond = marches.flatMap((m) => [{ x: m.x0, z: m.z }, { x: m.x1, z: m.z }]);
  return [haut(premiere.x0, premiere.z, -1), ...fond, haut(derniere.x1, derniere.z, 1)];
}

/**
 * Aire de la fouille dans une coupe (m²) : entre la forme et le terrain (pris tous les 10 cm entre les deux hauts), ou la
 * ligne droite entre les deux hauts sans terrain.
 */
export function aireTrancheeCommune(forme, terrain = null) {
  if (!forme || forme.length < 3) return 0;
  const [g, d] = [forme[0], forme.at(-1)];
  const dessus = [];
  if (terrain) {
    const n = Math.max(1, Math.ceil((d.x - g.x) / 0.1));
    for (let i = n - 1; i >= 1; i--) {
      const x = g.x + ((d.x - g.x) * i) / n;
      const z = terrain(x);
      if (z != null) dessus.push({ x, z });
    }
  }
  const poly = [...forme, ...dessus];
  let double = 0;
  for (let i = 0; i < poly.length; i++) {
    const [a, b] = [poly[i], poly[(i + 1) % poly.length]];
    double += a.x * b.z - b.x * a.z;
  }
  return Math.abs(double) / 2;
}

/**
 * Volume de fouille de la tranchée commune (m³) : coupes en travers le long du 1er réseau (axe), tous les "pas" m et à chaque
 * sommet, aire × longueur entre deux coupes (moyenne des deux aires). altitudeEn(est, nord) : terrain, ou null (pas de volume).
 * Renvoie { volume, longueur, coupes } ou { erreur }.
 */
export function volumeTrancheeCommune(reseaux, commune, altitudeEn, pas = 0.5) {
  if (!altitudeEn) return { erreur: 'Pas de surface de référence : volume impossible.' };
  const r = coupesTrancheeCommune(reseaux, commune, altitudeEn, pas);
  if (r.erreur) return r;
  const coupes = r.coupes.map((c) => ({ abscisse: c.abscisse, aire: c.forme ? aireTrancheeCommune(c.forme, c.terrain) : 0 }));
  let volume = 0;
  for (let i = 0; i + 1 < coupes.length; i++) volume += ((coupes[i].aire + coupes[i + 1].aire) / 2) * (coupes[i + 1].abscisse - coupes[i].abscisse);
  return { volume, longueur: r.longueur, coupes };
}

/**
 * Coupes en travers de la tranchée commune le long du 1er réseau (axe), tous les "pas" m et à chaque sommet :
 * { longueur, coupes: [{ abscisse, coupe (voir coupeEnTravers, ou null), terrain (x → z, ou null), forme (ou null) }] } ou { erreur }.
 * altitudeEn(est, nord) : terrain, ou null (la fouille s'arrête alors à FE + HAUTEUR_SANS_SURFACE).
 */
export function coupesTrancheeCommune(reseaux, commune, altitudeEn = null, pas = 0.5) {
  const groupe = commune.reseaux.map((id) => reseaux.find((r) => r.id === id)).filter(Boolean);
  if (groupe.length < 2) return { erreur: 'Il manque un réseau de la tranchée commune.' };
  const axe = groupe[0];
  const L = longueurPolyligne(axe.sommets);
  const abscisses = new Set(abscissesDesSommets(axe));
  for (let a = 0; a < L; a += pas) abscisses.add(Math.round(a * 1000) / 1000);
  abscisses.add(L);
  const liste = [...abscisses].filter((a) => a >= 0 && a <= L).sort((a, b) => a - b);
  const coupes = liste.map((a) => {
    const coupe = coupeEnTravers(groupe, axe.id, a, 15);
    if (!coupe) return { abscisse: a, coupe: null, terrain: null, forme: null };
    const terrain = altitudeEn ? (x) => {
      const t = x / (2 * coupe.demiLargeur);
      return altitudeEn(coupe.debut.est + (coupe.fin.est - coupe.debut.est) * t, coupe.debut.nord + (coupe.fin.nord - coupe.debut.nord) * t);
    } : null;
    const forme = formeTrancheeCommune(coupe.tuyaux.map((t) => ({ x: t.x, fe: t.fe, diametre: t.diametre ?? t.reseau.diametre })), commune, terrain);
    return { abscisse: a, coupe, terrain, forme };
  });
  return { longueur: L, coupes };
}

/**
 * Contour de la tranchée commune sur le plan (0.433.0, n° 76) : en suivant l'axe (1er réseau), les bords du fond (marche la
 * plus à gauche, la plus à droite) et les bords en haut (crêtes : là où le talus touche le terrain ; = bords du fond si
 * bords droits). { fondG, fondD, hautG, hautD } : [{ est, nord, altitude }] chacun, ou null s'il manque un réseau.
 */
export function contourTrancheeCommune(reseaux, commune, altitudeEn = null, pas = 0.5) {
  const r = coupesTrancheeCommune(reseaux, commune, altitudeEn, pas);
  if (r.erreur) return null;
  const c = { fondG: [], fondD: [], hautG: [], hautD: [] };
  for (const { coupe, forme } of r.coupes) {
    if (!forme) continue;
    const enPlan = (x) => {
      const t = x / (2 * coupe.demiLargeur);
      return { est: coupe.debut.est + (coupe.fin.est - coupe.debut.est) * t, nord: coupe.debut.nord + (coupe.fin.nord - coupe.debut.nord) * t };
    };
    // 0.434.0 : avec l'altitude de chaque bord (fond de la marche du bord ; terrain en haut du talus).
    c.hautG.push({ ...enPlan(forme[0].x), altitude: forme[0].z });
    c.fondG.push({ ...enPlan(forme[1].x), altitude: forme[1].z });
    c.fondD.push({ ...enPlan(forme.at(-2).x), altitude: forme.at(-2).z });
    c.hautD.push({ ...enPlan(forme.at(-1).x), altitude: forme.at(-1).z });
  }
  return c.fondG.length >= 2 ? c : null;
}

/** 0.434.0 (n° 76) : lignes de la tranchée commune qu'on peut implanter (gauche / droite dans le sens du 1er réseau). */
export const CIBLES_COMMUNE = [['communeFondG', 'Bord G du fond'], ['communeFondD', 'Bord D du fond'], ['communeHautG', 'Haut du talus G'], ['communeHautD', 'Haut du talus D']];

/**
 * Retire les points d'une ligne 3D qui sont sur le segment entre leurs voisins (écart ≤ tolerance m en plan et en altitude) :
 * la ligne garde sa forme avec moins de sommets. [{ est, nord, altitude }].
 */
export function simplifierLigne3D(points, tolerance = 0.001) {
  if (points.length <= 2) return points.slice();
  const garde = [points[0]];
  for (let i = 1; i + 1 < points.length; i++) {
    const [a, p, b] = [garde.at(-1), points[i], points[i + 1]];
    const [dx, dy] = [b.est - a.est, b.nord - a.nord];
    const l2 = dx * dx + dy * dy;
    const t = l2 > 0 ? ((p.est - a.est) * dx + (p.nord - a.nord) * dy) / l2 : 0;
    const ecartPlan = Math.hypot(a.est + dx * t - p.est, a.nord + dy * t - p.nord);
    const ecartZ = Math.abs(a.altitude + (b.altitude - a.altitude) * t - p.altitude);
    if (t <= 0 || t >= 1 || ecartPlan > tolerance || ecartZ > tolerance) garde.push(p);
  }
  garde.push(points.at(-1));
  return garde;
}

/**
 * Ligne à implanter d'un bord de la tranchée commune (0.434.0, n° 76) : { nom, sommets [{ est, nord, altitude }], decalage: 0 }.
 * cible : voir CIBLES_COMMUNE ; altitude de chaque point = fond de la marche du bord, ou terrain en haut du talus.
 * null s'il manque un réseau.
 */
export function ligneAImplanterCommune(reseaux, commune, cible, altitudeEn = null) {
  const contour = contourTrancheeCommune(reseaux, commune, altitudeEn);
  const cle = { communeFondG: 'fondG', communeFondD: 'fondD', communeHautG: 'hautG', communeHautD: 'hautD' }[cible];
  if (!contour || !cle) return null;
  const titre = CIBLES_COMMUNE.find(([c]) => c === cible)[1];
  const sommets = simplifierLigne3D(contour[cle].map((p) => ({ est: p.est, nord: p.nord, altitude: Math.round(p.altitude * 1000) / 1000 })));
  return { nom: `${commune.nom} · ${titre.replace('Bord', 'bord').replace('Haut', 'haut')}`, sommets, decalage: 0 };
}

/**
 * Profondeur seule (0.428.0, demande n° 102, Expert) : fil d'eau d'un point du réseau quand on tape sa profondeur sous le
 * terrain (surface de référence) au lieu du FE. La profondeur va du terrain jusqu'au FE (bas extérieur du tuyau, réponse du
 * 04.12) : FE = Z du terrain − profondeur (m, arrondi au mm). null si le terrain ou la profondeur manque.
 */
export function feDepuisProfondeur(zTerrain, profondeur) {
  if (!nombreOk(zTerrain) || !nombreOk(profondeur)) return null;
  return Math.round((zTerrain - profondeur) * 1000) / 1000;
}

/**
 * Entrées de fesDuTrace à partir des champs tapés (déjà en nombres ou null) : { est, nord, fe, pente, prof }. Un FE tapé passe
 * avant la profondeur ; terrainEn(est, nord) donne le Z de la surface de référence (ou null). Renvoie
 * [{ est, nord, fe, pente, depuisProfondeur (vrai si le FE vient de la profondeur), horsSurface (profondeur tapée, pas de terrain) }].
 */
export function entreesAvecProfondeur(sommets, terrainEn = null) {
  return sommets.map((s) => {
    if (nombreOk(s.fe) || !nombreOk(s.prof)) return { est: s.est, nord: s.nord, fe: s.fe, pente: s.pente, depuisProfondeur: false, horsSurface: false };
    const fe = feDepuisProfondeur(terrainEn?.(s.est, s.nord) ?? null, s.prof);
    return { est: s.est, nord: s.nord, fe, pente: fe == null ? s.pente : null, depuisProfondeur: fe != null, horsSurface: fe == null };
  });
}
