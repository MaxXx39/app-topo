// 0.506.0 (demande n° 179, maquette « règles » validée le 10.12, Intermédiaire) : étiquettes des points sur le plan.
// Une RÈGLE = quels points (levés / listes, catégories, types, natures, ou points touchés à la main) + quoi écrire
// + quelle allure (style A Cadre, B Trait, C Bulle ; couleur). Les points levés ensuite qui correspondent ont aussi
// leur étiquette. Chaque étiquette se déplace au doigt : son décalage (pixels de l'écran) est gardé par point.
// Tout est gardé dans le projet : projet.etiquettesPoints = { montrer, regles: [...], decalages: { cle: [dx, dy] } }.

import { texteDuPoint } from './chantier.js';

/** Ce qu'une étiquette peut écrire : [clé, titre du bouton]. */
export const CHAMPS_REGLE = [
  ['nom', 'Nom'], ['libelle', 'Type + nature'], ['altitude', 'Z'], ['chantier', 'Ø, matériau'],
  ['estNord', 'Est / Nord'], ['remarque', 'Remarque'], ['date', 'Date'], ['texte', 'Texte libre'],
];
/** Les trois allures (maquette du 10.12). */
export const STYLES_ETIQUETTE = [['A', 'A Cadre'], ['B', 'B Trait'], ['C', 'C Bulle']];
/** Décalage de départ d'une étiquette par rapport à son point (pixels : à droite, au-dessus). */
export const DECALAGE_DEPART = [28, -34];

/** Réglage des étiquettes lu dans le projet (valeurs sûres, même pour un ancien projet). */
export function reglageEtiquettes(projet) {
  const e = projet?.etiquettesPoints ?? {};
  return {
    montrer: e.montrer !== false,
    regles: Array.isArray(e.regles) ? e.regles.map(regleValide) : [],
    decalages: e.decalages && typeof e.decalages === 'object' ? e.decalages : {},
    // 0.525.0 (n° 179) : étiquettes réglées une par une : { clé du point: { cachee: true } ou { texte: '…' } }.
    particulieres: e.particulieres && typeof e.particulieres === 'object' ? e.particulieres : {},
  };
}

/** Une règle avec toutes ses cases (listes vides = « Tous »). */
export function regleValide(r = {}) {
  const liste = (v) => (Array.isArray(v) ? v.map(String) : []);
  const champs = liste(r.champs).filter((c) => CHAMPS_REGLE.some(([cle]) => cle === c));
  return {
    id: String(r.id ?? `r${Date.now().toString(36)}`),
    nom: String(r.nom ?? '').trim(),
    visible: r.visible !== false,
    main: Boolean(r.main), // règle « à la main » : seulement les points touchés (r.points)
    listes: liste(r.listes), categories: liste(r.categories), types: liste(r.types), natures: liste(r.natures),
    points: liste(r.points),
    champs: champs.length ? champs : ['nom'],
    style: STYLES_ETIQUETTE.some(([s]) => s === r.style) ? r.style : 'A',
    couleur: r.couleur === 'noir' || /^#[0-9a-f]{6}$/i.test(r.couleur ?? '') ? r.couleur : 'point',
  };
}

/** Clé d'un point dans une liste (la même liste peut avoir deux points de même nom : rare, le 1er gagne). */
export const clePoint = (listeId, nom) => `${listeId}|${nom}`;

/**
 * Vrai si le point (de la liste listeId) entre dans la règle. infos = { categorie, type, nature } du point (type =
 * abréviation, vide pour un point qui n'est pas d'un levé chantier). Une case vide = tous.
 */
export function pointDansRegle(regle, listeId, point, infos = {}) {
  if (regle.main) return regle.points.includes(clePoint(listeId, point.nom));
  const ok = (choix, valeur) => choix.length === 0 || choix.includes(String(valeur ?? ''));
  return ok(regle.listes, listeId) && ok(regle.categories, infos.categorie) && ok(regle.types, infos.type) && ok(regle.natures, infos.nature);
}

const f3 = (v) => (Number.isFinite(v) ? (Math.abs(v) < 0.0005 ? 0 : v).toFixed(3) : '');

/** Lignes écrites pour ce point, dans l'ordre des champs choisis (vides retirées). */
export function lignesDuPoint(point, champs) {
  const c = point.chantier ?? {};
  const diametre = () => {
    const parties = [];
    const t = point.chantier ? texteDuPoint(c, { filEau: c.filEau, radier: c.radier }) : '';
    if (t) parties.push(t);
    if (c.materiau) parties.push(c.materiau);
    const d = Number.isFinite(c.diametreCalcule) ? c.diametreCalcule : c.diametreTronc;
    if (Number.isFinite(d)) parties.push(`Ø ${d.toFixed(2)} m`);
    return parties.join(' · ');
  };
  const date = String(point.date ?? point.gnss?.date ?? point.creeLe ?? '').slice(0, 10);
  const morceaux = {
    nom: point.nom ?? '',
    libelle: [c.libelleNom || c.libelle, c.nature].filter(Boolean).join(' '),
    altitude: Number.isFinite(point.altitude) ? `Z ${f3(point.altitude)}` : '',
    chantier: diametre(),
    estNord: Number.isFinite(point.est) ? `E ${f3(point.est)}  N ${f3(point.nord)}` : '',
    remarque: c.remarque ?? point.remarque ?? '',
    date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date.split('-').reverse().join('.') : '',
    texte: point.etiquette ?? '',
  };
  return champs.map((k) => String(morceaux[k] ?? '').trim()).filter(Boolean);
}

/**
 * Étiquettes à dessiner : listes = [{ id, points }] (listes montrées sur le plan) ; infosDe(point) = { categorie, type,
 * nature, couleur }. Une seule étiquette par point (la 1re règle qui le prend gagne). Renvoie
 * [{ cle, est, nord, lignes, style, couleur, dx, dy }].
 */
export function etiquettesAMontrer(reglage, listes, infosDe) {
  if (!reglage.montrer) return [];
  const regles = reglage.regles.filter((r) => r.visible);
  if (!regles.length) return [];
  const faites = new Set();
  const sortie = [];
  for (const liste of listes) {
    for (const point of liste.points ?? []) {
      if (!Number.isFinite(point.est) || !Number.isFinite(point.nord)) continue;
      const cle = clePoint(liste.id, point.nom);
      if (faites.has(cle)) continue;
      const infos = infosDe(point) ?? {};
      const regle = regles.find((r) => pointDansRegle(r, liste.id, point, infos));
      if (!regle) continue;
      // Étiquette réglée à part : cachée, ou un texte écrit à la place (une ligne par retour à la ligne).
      const aPart = reglage.particulieres?.[cle];
      if (aPart?.cachee) continue;
      const lignes = aPart?.texte ? String(aPart.texte).split('\n').map((t) => t.trim()).filter(Boolean) : lignesDuPoint(point, regle.champs);
      if (!lignes.length) continue;
      faites.add(cle);
      const [dx, dy] = Array.isArray(reglage.decalages[cle]) ? reglage.decalages[cle] : DECALAGE_DEPART;
      const couleur = regle.couleur === 'point' ? infos.couleur || '#111827' : regle.couleur === 'noir' ? '#111827' : regle.couleur;
      sortie.push({ cle, est: point.est, nord: point.nord, lignes, style: regle.style, couleur, dx, dy });
    }
  }
  return sortie;
}

/** Nombre de points pris par une règle (pour la liste des règles). */
export function nombreDePoints(regle, listes, infosDe) {
  let n = 0;
  for (const liste of listes) for (const p of liste.points ?? []) if (pointDansRegle(regle, liste.id, p, infosDe(p) ?? {})) n += 1;
  return n;
}

/** Nom proposé pour une règle : ses choix mis bout à bout (« Chambre · EU »), sinon « Tous les points ». */
export function nomDeRegle(regle, noms = {}) {
  if (regle.main) return 'Groupe de points';
  const parties = [
    ...regle.types.map((t) => noms.types?.[t] ?? t), ...regle.natures,
    ...regle.categories.map((c) => noms.categories?.[c] ?? c), ...regle.listes.map((l) => noms.listes?.[l] ?? l),
  ];
  return parties.length ? parties.join(' · ') : 'Tous les points';
}

/**
 * 0.525.0 (n° 179) : « Par type » : clés de tous les points des listes qui ont le même type et la même nature que le
 * point touché (infosDe(point) = { type, nature }). Un point sans type (hors levé chantier) ne ramène que lui.
 */
export function pointsDuMemeType(listes, infosDe, listeId, point) {
  const ref = infosDe(point) ?? {};
  if (!ref.type) return [clePoint(listeId, point.nom)];
  const cles = [];
  for (const liste of listes) {
    for (const p of liste.points ?? []) {
      const i = infosDe(p) ?? {};
      if (i.type === ref.type && (i.nature ?? '') === (ref.nature ?? '')) cles.push(clePoint(liste.id, p.nom));
    }
  }
  return cles;
}

/** Ajoute ces clés aux points d'un groupe (sans doublon). Renvoie le nombre de points ajoutés. */
export function ajouterAuGroupe(regle, cles) {
  const avant = regle.points.length;
  regle.points = [...new Set([...regle.points, ...cles])];
  return regle.points.length - avant;
}

/** Règle une étiquette à part : { cachee: true }, { texte: '…' } ou null (comme la règle). Renvoie le nouveau réglage. */
export function reglerEtiquette(reglage, cle, quoi) {
  const particulieres = { ...reglage.particulieres };
  if (quoi?.cachee) particulieres[cle] = { cachee: true };
  else if (String(quoi?.texte ?? '').trim()) particulieres[cle] = { texte: String(quoi.texte).trim() };
  else delete particulieres[cle];
  return { ...reglage, particulieres };
}
