// Bibliothèque du Levé chantier (0.175.0, demande du 09.11) : libellés (Chambre, Tuyau…) et natures
// (EU, EC… / Haute, Basse…), à part des libellés des autres levés, modifiables en Expert et partagées
// par Drive (listes partagées, partie « chantier » = { libelles, natures: { reseau, bordure } }).
// Sans rien de partagé : les listes de départ (topo/chantier.js).
import { nettoyerListesChantier, estListePerso, LIBELLES_CHANTIER_DEPART, LIBELLE_LIBRE, ANCIENNES_ABREVIATIONS, CATEGORIES_CHANTIER, categorieDuLibelle, NATURES_RESEAU_DEPART, NATURES_BORDURE_DEPART, couleurDeNature, COULEURS_NATURES_DEPART } from '../topo/chantier.js';
import { FORMES } from '../plan/formes.js';
import { lireListesPartagees, ecrireListesPartagees } from '../reglages/listes-partagees.js';

/** Remet un libellé en ordre : abréviation sans tiret ni espace, champs et modes connus. Renvoie null si inutilisable. */
export function nettoyerLibelle(l) {
  const abreviation = String(l?.abreviation ?? '').replace(/[-\s]/g, '').trim();
  const nom = String(l?.nom ?? '').trim();
  if (!abreviation || !nom) return null;
  const champsPermis = ['diametre', 'gaine', 'nombre', 'profondeur', 'materiau', 'remarque', 'largeur', 'typeLeve', 'arrivees'];
  const modesPermis = ['dessus', 'tampon', 'fe', 'arriere'];
  return {
    abreviation,
    nom,
    // Nom court (rangée de Lever) : par défaut, le nom lui-même.
    court: String(l?.court ?? '').trim() || nom,
    // Forme du point sur le plan (celle du libellé) ; les anciennes valeurs « rond » deviennent le rond plein.
    forme: FORMES.some(([cle]) => cle === l?.forme) ? l.forme : '',
    reseau: l?.reseau !== false && !l?.libre && !l?.sansNature,
    ...(l?.libre ? { libre: true } : {}),
    // 0.488.0 (n° 158) : type sans nature (TN, talus, arbre…), catégorie de la fenêtre du type, ligne par défaut.
    ...(l?.sansNature && !l?.libre ? { sansNature: true } : {}),
    categorie: categorieDuLibelle(l),
    // 0.488.1 : couleur propre du type (sinon celle du type de départ de même abréviation, sinon gris).
    couleur: /^#[0-9a-f]{6}$/i.test(l?.couleur ?? '') ? l.couleur : LIBELLES_CHANTIER_DEPART.find((d) => d.abreviation === abreviation)?.couleur ?? '#6b7280',
    // Sans réglage : celui du type de départ de même abréviation, sinon ligne pour tout ce qui n'est ni ouvrage ni Libre.
    ligne: typeof l?.ligne === 'boolean' ? l.ligne : (LIBELLES_CHANTIER_DEPART.find((d) => d.abreviation === abreviation)?.ligne ?? (!l?.ouvrage && !l?.libre)),
    ouvrage: Boolean(l?.ouvrage),
    modes: (l?.modes ?? []).filter((m) => modesPermis.includes(m)),
    champs: (l?.champs ?? []).filter((c) => champsPermis.includes(c) || estListePerso(c)),
  };
}

// 0.493.0 (n° 161) : types ajoutés pour le projet ouvert seulement (projet.typesChantier, donnés par main.js).
let typesDuProjet = [];
/** Types propres au projet ouvert (appelé à chaque recalcul) ; ils s'ajoutent à la bibliothèque commune. */
export function definirTypesProjet(liste) {
  typesDuProjet = Array.isArray(liste) ? liste : [];
}

/**
 * Libellés du Levé chantier : ceux de la liste partagée (sinon ceux de départ), puis ceux du projet (une copie), puis
 * les « anciens » (0.497.0 : ancienne abréviation d'un type renommé, `ancien: true`) : ils servent à relire les points
 * déjà levés et ne sont jamais proposés (voir libellesAChoisir).
 */
export function lireLibellesChantier() {
  const liste = libellesCommuns();
  for (const t of typesDuProjet.map(nettoyerLibelle).filter(Boolean)) {
    if (!liste.some((l) => l.abreviation === t.abreviation)) liste.push({ ...t, duProjet: true });
  }
  for (const [ancienne, nouvelle] of Object.entries(ANCIENNES_ABREVIATIONS)) {
    const actuel = liste.find((l) => l.abreviation === nouvelle);
    if (actuel && !liste.some((l) => l.abreviation === ancienne)) liste.push({ ...structuredClone(actuel), abreviation: ancienne, ancien: true });
  }
  return liste;
}

/** Les types qu'on peut choisir (fenêtre du type, réglages) : sans les anciennes abréviations. */
export function libellesAChoisir(libelles = lireLibellesChantier()) {
  return libelles.filter((l) => !l.ancien);
}

/** Vrai si la liste partagée date d'après la fiche des types du 10.12 (0.497.0) : elle fait alors foi. */
function partageAJour() {
  return Boolean(lireListesPartagees().chantier?.typesV3);
}

/**
 * 0.511.0 (demande du 10.12) : une bibliothèque enregistrée avant la 0.511.0 reçoit les nouveautés de la fiche : Bordure
 * levée sur FE / Arrière, nouveaux logos (seulement si le logo est encore celui d'avant), type Pavé. Rien n'est retiré.
 */
const LOGOS_AVANT_511 = { BORD: 'croix-45', CANI: 'croix', BAT: 'carre', BORNE: 'rond-vide' };
export function miseAJour511(liste) {
  const depart = (abr) => LIBELLES_CHANTIER_DEPART.find((d) => d.abreviation === abr);
  for (const l of liste) {
    if (LOGOS_AVANT_511[l.abreviation] !== undefined && l.forme === LOGOS_AVANT_511[l.abreviation]) l.forme = depart(l.abreviation).forme;
    if (l.abreviation === 'BORD' && !(l.modes ?? []).length) l.modes = [...depart('BORD').modes];
  }
  if (!liste.some((l) => l.abreviation === 'PAV')) {
    const i = liste.findIndex((l) => l.abreviation === 'CANI');
    liste.splice(i >= 0 ? i + 1 : liste.length, 0, structuredClone(depart('PAV')));
  }
  return liste;
}

/**
 * 0.516.0 (n° 185) : une bibliothèque enregistrée avant la 0.516.0 : Chambre et Grille (si ce sont encore des ouvrages)
 * reçoivent la case « Arrivées / sorties », comme dans les types de départ. Rien n'est retiré.
 */
export function miseAJour516(liste) {
  for (const l of liste) {
    if (['CH', 'GRIL'].includes(l.abreviation) && l.ouvrage && !l.champs.includes('arrivees')) {
      const i = l.champs.indexOf('remarque');
      l.champs.splice(i >= 0 ? i : l.champs.length, 0, 'arrivees');
    }
  }
  return liste;
}

/**
 * 0.520.0 (n° 188) : une bibliothèque enregistrée avant la 0.520.0 reçoit les pièces Té, Y, Coude, Réduction (après le
 * Tuyau), sauf si une abréviation est déjà prise. Rien n'est retiré.
 */
export function miseAJour520(liste) {
  let i = liste.findIndex((l) => l.abreviation === 'TUY');
  for (const abr of ['TE', 'Y', 'CO', 'RED']) {
    if (liste.some((l) => l.abreviation === abr)) continue;
    i = i >= 0 ? i + 1 : liste.length;
    liste.splice(i, 0, structuredClone(LIBELLES_CHANTIER_DEPART.find((d) => d.abreviation === abr)));
  }
  return liste;
}

/** 0.537.0 (n° 201 R23) : une bibliothèque d'avant la 0.537.0 : la Grille reçoit la liste « Nature grille ». Rien n'est retiré. */
export function miseAJour537(liste) {
  for (const l of liste) {
    if (l.abreviation === 'GRIL' && !l.champs.includes('perso:Nature grille')) {
      const i = l.champs.indexOf('arrivees');
      l.champs.splice(i >= 0 ? i : l.champs.length, 0, 'perso:Nature grille');
    }
  }
  return liste;
}

/** Vrai si la liste partagée a déjà reçu les nouveautés de la 0.511.0. */
function partageAJour511() {
  return Boolean(lireListesPartagees().chantier?.typesV4);
}

/** Bibliothèque commune (liste partagée, sinon départ), sans les types du projet. */
function libellesCommuns() {
  const partage = lireListesPartagees().chantier?.libelles;
  const propres = Array.isArray(partage) ? partage.map(nettoyerLibelle).filter(Boolean) : [];
  let liste;
  if (propres.length > 0 && partageAJour()) {
    liste = partageAJour511() ? structuredClone(propres) : miseAJour511(structuredClone(propres));
    if (!lireListesPartagees().chantier?.typesV5) miseAJour516(liste);
    if (!lireListesPartagees().chantier?.typesV6) miseAJour520(liste);
    if (!lireListesPartagees().chantier?.typesV7) miseAJour537(liste);
  }
  else {
    // 0.497.0 (n° 168) : une liste partagée d'avant la fiche du 10.12 est remplacée par la fiche ; seuls les types
    // ajoutés à la main (abréviation inconnue de la fiche et des anciens types) sont gardés, à la fin.
    liste = structuredClone(LIBELLES_CHANTIER_DEPART);
    for (const t of propres) {
      if (!t.libre && !liste.some((l) => l.abreviation === t.abreviation) && !ANCIENNES_ABREVIATIONS[t.abreviation]) liste.push(structuredClone(t));
    }
  }
  // « Libre » toujours là et en premier, même dans une ancienne liste partagée (0.249.0).
  if (!liste.some((l) => l.libre)) liste.unshift(structuredClone(LIBELLE_LIBRE));
  return liste;
}

/** Types rangés par catégorie (fenêtre du type) : [{ cle, nom, types: [{ libelle, index }] }], catégories vides retirées. */
export function typesParCategorie(libelles) {
  return CATEGORIES_CHANTIER.map(([cle, nom]) => ({
    cle,
    nom,
    types: libelles.map((libelle, index) => ({ libelle, index })).filter(({ libelle }) => categorieDuLibelle(libelle) === cle),
  })).filter((c) => c.types.length > 0);
}

const AJOUTS_511 = ['Bordure bus'];
/** Natures du Levé chantier : { reseau: [...], bordure: [...], couleurs: { nature: '#rrggbb' } }. */
export function lireNaturesChantier() {
  const n = lireListesPartagees().chantier?.natures;
  const aJour = partageAJour();
  const liste = (valeur, depart, retirees = []) => {
    const propre = [...new Set((Array.isArray(valeur) ? valeur : []).map((t) => String(t).trim()).filter(Boolean))];
    // 0.511.0 : une liste enregistrée avant reçoit les natures ajoutées à la fiche (Bordure bus).
    if (aJour) return propre.length > 0 ? [...propre, ...(partageAJour511() ? [] : AJOUTS_511.filter((t) => depart.includes(t) && !propre.includes(t)))] : [...depart];
    // 0.497.0 : liste d'avant la fiche du 10.12 = celle de la fiche, plus les natures ajoutées à la main.
    return [...depart, ...propre.filter((t) => !depart.includes(t) && !retirees.includes(t))];
  };
  const couleurs = {};
  for (const [nom, c] of Object.entries(n?.couleurs ?? {})) {
    // Avant la fiche : les couleurs de la fiche gagnent pour les natures qu'elle connaît.
    if (/^#[0-9a-f]{6}$/i.test(c) && (aJour || !COULEURS_NATURES_DEPART[nom])) couleurs[nom] = c;
  }
  return { reseau: liste(n?.reseau, NATURES_RESEAU_DEPART), bordure: liste(n?.bordure, NATURES_BORDURE_DEPART, ['Caniveau']), couleurs };
}

/** Enregistre libellés et natures dans les listes partagées (envoyées sur Drive à tous les appareils). */
export function enregistrerBibliothequeChantier({ libelles, natures, listes = null }) {
  ecrireListesPartagees({
    ...lireListesPartagees(),
    chantier: { libelles: libelles.filter((l) => !l.ancien && !l.duProjet).map(nettoyerLibelle).filter(Boolean), natures, listes: listes ?? lireListesChantier(), typesV2: true, typesV3: true, typesV4: true, typesV5: true, typesV6: true, typesV7: true },
  });
}

/** Libellé de cette abréviation (ou le premier de la liste s'il n'existe plus). */
export function libelleChantier(abreviation, libelles = lireLibellesChantier()) {
  return libelles.find((l) => l.abreviation === abreviation) ?? libelles[0];
}

/** Couleur des points d'une nature (voir COULEURS_NATURES_DEPART). */
export function couleurNatureChantier(nature, couleurs = lireNaturesChantier().couleurs) {
  return couleurDeNature(nature, couleurs);
}

/**
 * 0.493.0 (n° 161) : « Enreg. pour tout le monde » (Expert) : le type rejoint la bibliothèque commune (listes partagées,
 * envoyées sur Drive : la liste de départ de tous les projets) ; s'il était propre au projet, il y est retiré par main.js.
 */
export function ajouterTypePourTous(type) {
  const communs = libellesCommuns().filter((l) => l.abreviation !== type.abreviation);
  enregistrerBibliothequeChantier({ libelles: [...communs, type], natures: lireNaturesChantier() });
}

/** 0.499.0 (n° 172) : un type de la bibliothèque commune modifié (✎ de la fenêtre de la catégorie, Expert). */
export function remplacerTypeCommun(type) {
  enregistrerBibliothequeChantier({ libelles: libellesCommuns().map((l) => (l.abreviation === type.abreviation ? type : l)), natures: lireNaturesChantier() });
}

/** 0.512.0 (n° 183) : un type retiré de la bibliothèque commune (✕ de la bibliothèque des types, Expert). */
export function retirerTypeCommun(abreviation) {
  enregistrerBibliothequeChantier({ libelles: libellesCommuns().filter((l) => l.abreviation !== abreviation), natures: lireNaturesChantier() });
}

/** 0.499.0 (n° 172) : les natures (réseaux, bordures, couleurs) modifiées dans l'onglet « Listes » d'une catégorie. */
export function enregistrerNaturesChantier(natures) {
  enregistrerBibliothequeChantier({ libelles: libellesCommuns(), natures });
}

/**
 * 0.501.0 (n° 174) : valeurs des listes du levé (Ø, matériaux, nombres) et listes ajoutées par l'entreprise :
 * { diametre, materiau, nombre, perso: [{ titre, categorie, valeurs }] } ; sans rien d'enregistré : les listes de départ.
 */
export function lireListesChantier() {
  return nettoyerListesChantier(lireListesPartagees().chantier?.listes);
}

/** Enregistre les listes (onglet « Listes » d'une catégorie) ; libelles : les types, si une liste retirée en a été ôtée. */
export function enregistrerListesChantier(listes, libelles = libellesCommuns()) {
  enregistrerBibliothequeChantier({ libelles, natures: lireNaturesChantier(), listes: nettoyerListesChantier(listes) });
}

/** Retire une liste ajoutée : elle disparaît aussi des types qui la demandaient (les points déjà levés gardent leur valeur). */
export function retirerListePerso(titre) {
  const listes = lireListesChantier();
  listes.perso = listes.perso.filter((l) => l.titre !== titre);
  const cle = `perso:${titre}`;
  enregistrerListesChantier(listes, libellesCommuns().map((l) => ({ ...l, champs: l.champs.filter((c) => c !== cle) })));
}
