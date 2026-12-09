// Bibliothèque du Levé chantier (0.175.0, demande du 09.11) : libellés (Chambre, Tuyau…) et natures
// (EU, EC… / Haute, Basse…), à part des libellés des autres levés, modifiables en Expert et partagées
// par Drive (listes partagées, partie « chantier » = { libelles, natures: { reseau, bordure } }).
// Sans rien de partagé : les listes de départ (topo/chantier.js).
import { LIBELLES_CHANTIER_DEPART, LIBELLE_LIBRE, TYPES_AJOUTES_V2, CATEGORIES_CHANTIER, categorieDuLibelle, NATURES_RESEAU_DEPART, NATURES_BORDURE_DEPART, couleurDeNature } from '../topo/chantier.js';
import { FORMES } from '../plan/formes.js';
import { lireListesPartagees, ecrireListesPartagees } from '../reglages/listes-partagees.js';

/** Remet un libellé en ordre : abréviation sans tiret ni espace, champs et modes connus. Renvoie null si inutilisable. */
export function nettoyerLibelle(l) {
  const abreviation = String(l?.abreviation ?? '').replace(/[-\s]/g, '').trim();
  const nom = String(l?.nom ?? '').trim();
  if (!abreviation || !nom) return null;
  const champsPermis = ['diametre', 'gaine', 'nombre', 'profondeur', 'materiau', 'remarque'];
  const modesPermis = ['dessus', 'tampon', 'fe'];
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
    champs: (l?.champs ?? []).filter((c) => champsPermis.includes(c)),
  };
}

// 0.493.0 (n° 161) : types ajoutés pour le projet ouvert seulement (projet.typesChantier, donnés par main.js).
let typesDuProjet = [];
/** Types propres au projet ouvert (appelé à chaque recalcul) ; ils s'ajoutent à la bibliothèque commune. */
export function definirTypesProjet(liste) {
  typesDuProjet = Array.isArray(liste) ? liste : [];
}

/** Libellés du Levé chantier : ceux de la liste partagée (sinon ceux de départ), puis ceux du projet (une copie). */
export function lireLibellesChantier() {
  const liste = libellesCommuns();
  for (const t of typesDuProjet.map(nettoyerLibelle).filter(Boolean)) {
    if (!liste.some((l) => l.abreviation === t.abreviation)) liste.push({ ...t, duProjet: true });
  }
  return liste;
}

/** Bibliothèque commune (liste partagée, sinon départ), sans les types du projet. */
function libellesCommuns() {
  const partage = lireListesPartagees().chantier?.libelles;
  const propres = Array.isArray(partage) ? partage.map(nettoyerLibelle).filter(Boolean) : [];
  const liste = structuredClone(propres.length > 0 ? propres : LIBELLES_CHANTIER_DEPART);
  // « Libre » toujours là et en premier, même dans une ancienne liste partagée (0.249.0).
  if (!liste.some((l) => l.libre)) liste.unshift(structuredClone(LIBELLE_LIBRE));
  // 0.488.0 (n° 158) : une ancienne liste partagée reçoit une fois les nouveaux types (TN, talus…), sauf ceux déjà là.
  if (propres.length > 0 && !lireListesPartagees().chantier?.typesV2) {
    for (const t of TYPES_AJOUTES_V2) if (!liste.some((l) => l.abreviation === t.abreviation)) liste.push(structuredClone(t));
  }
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

/** Natures du Levé chantier : { reseau: [...], bordure: [...], couleurs: { nature: '#rrggbb' } }. */
export function lireNaturesChantier() {
  const n = lireListesPartagees().chantier?.natures;
  const liste = (valeur, depart) => {
    const propre = [...new Set((Array.isArray(valeur) ? valeur : []).map((t) => String(t).trim()).filter(Boolean))];
    return propre.length > 0 ? propre : [...depart];
  };
  const couleurs = {};
  for (const [nom, c] of Object.entries(n?.couleurs ?? {})) if (/^#[0-9a-f]{6}$/i.test(c)) couleurs[nom] = c;
  return { reseau: liste(n?.reseau, NATURES_RESEAU_DEPART), bordure: liste(n?.bordure, NATURES_BORDURE_DEPART), couleurs };
}

/** Enregistre libellés et natures dans les listes partagées (envoyées sur Drive à tous les appareils). */
export function enregistrerBibliothequeChantier({ libelles, natures }) {
  ecrireListesPartagees({
    ...lireListesPartagees(),
    chantier: { libelles: libelles.map(nettoyerLibelle).filter(Boolean), natures, typesV2: true },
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
