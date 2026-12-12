// Levé chantier (0.175.0, demande du 09.11, remplace le Recollement dans Lever, Intermédiaire) :
// éléments en cours de chantier, points et lignes avec une bibliothèque de libellés à part et des
// attributs (nature, Ø, matériau, profondeur, remarque). Formules reprises du Recollement (validées 30.10) :
// - fil d'eau d'un tuyau levé sur le dessus = altitude du dessus − Ø extérieur (mm ÷ 1000) ;
// - radier d'une chambre = tampon − profondeur tapée ;
// - cadre carré / rectangulaire : 3 coins pris dans n'importe quel ordre (chambreDepuisTroisCoins).
// Altitude gardée d'un point (validé le 09.11, changé le 30.11 pour les ouvrages) : le fil d'eau d'un tuyau levé dessus ;
// pour un ouvrage levé au tampon, le Z du point = le tampon et le radier est gardé à côté ;
// l'altitude réellement levée (dessus, tampon) est gardée à côté dans « altitudeLevee ».
// Coordonnées MN95 Est, Nord, altitude (m) ; diamètres en mm.
import { filDEauDepuisDessus, chambreDepuisTroisCoins } from './chambre.js';
import { texteDuRaccord } from './raccords-chambre.js';

/** Diamètres proposés (mm) pour un tuyau, une conduite qui arrive à un ouvrage… (demande du 09.11). */
// Matériaux proposés pour un tuyau ou une chambre (le dernier choisi est gardé d'un point à l'autre).
export const MATERIAUX = ['PVC', 'PE', 'PP', 'Béton', 'Grès', 'Fonte', 'Acier', 'Autre'];

export const DIAMETRES_LISTE = [80, 100, 125, 160, 200, 250, 315, 400, 500, 600, 800, 1000]; // appli Réseaux
// 0.497.0 (fiche du 10.12) : Ø de Lever, liste de l'utilisateur ; « Autre » (dans le bandeau) = taper le Ø.
// 0.536.0 (n° 201 R36) : la liste de Lever reprend aussi celle de Réseaux (80, 315) : une seule liste pour le bandeau,
// l'éditeur de chambre et les tuyaux (Ø extérieur, réponse du 12.12).
export const DIAMETRES_LEVER = [...new Set([80, 100, 125, 160, 200, 250, 300, ...DIAMETRES_LISTE, 400, 500, 600, 800, 1000])].sort((a, b) => a - b);
/** Gaines des câbles et fourreaux : [Ø intérieur, Ø extérieur] en mm (« 80 / 92 ») ; le Ø extérieur sert au fil d'eau. À confirmer : intérieur / extérieur. */
export const GAINES_LISTE = [[80, 92], [100, 112], [120, 132], [148, 163], [195, 214]];
/** Nombre de câbles ou de fourreaux côte à côte. */
export const NOMBRES_LISTE = [1, 2, 3, 4, 5, 6];

/** Préfixe du nom d'un levé chantier. */
export const PREFIXE_CHANTIER = 'LV-Chant ';
/** Rayon (m) du cercle d'un tampon rond dessiné sur le plan (arbitraire : 60 cm de diamètre, demande du 09.11). */
export const RAYON_TAMPON_ROND = 0.3;

/** Natures proposées pour les réseaux et pour les bordures (listes de départ, modifiables en Expert). */
export const NATURES_RESEAU_DEPART = ['EU', 'EC', 'ESP', 'Swisscom', 'Gaz', 'Elec', 'CAD', 'Éclairage', 'Autre'];

/** 0.536.0 (n° 201 R37) : gaines proposées dans Lever, en texte (« 80/92 ») ; « Autre… » pour taper. */
export const GAINES_TEXTE = GAINES_LISTE.map(([int, ext]) => `${int}/${ext}`);

/**
 * 0.536.0 (n° 201 R5, réponse du 12.12) : types qui n'ont que quelques natures (ESP = eau potable) :
 * borne hydrante ESP ou autre, cap de vanne ESP, Gaz ou autre. Les autres types prennent toute la liste.
 */
export const NATURES_DU_TYPE = { BH: ['ESP', 'Autre'], CAP: ['ESP', 'Gaz', 'Autre'] };

/** 0.537.0 (n° 201 R23) : types dont le réseau est toujours le même (grille = EC) : pas de nature à choisir. */
export const NATURE_FIXE_DU_TYPE = { GRIL: 'EC' };
export const natureFixeDuType = (libelle) => libelle?.natureFixe ?? NATURE_FIXE_DU_TYPE[libelle?.abreviation] ?? '';

/** Natures proposées pour un type : toutes = { reseau, bordure } (listes de la bibliothèque) ; [] pour un type sans nature. */
export function naturesDuType(libelle, toutes = {}) {
  if (!libelle || libelle.libre || libelle.sansNature) return [];
  const propres = libelle.natures ?? NATURES_DU_TYPE[libelle.abreviation];
  if (Array.isArray(propres) && propres.length) return [...propres];
  return [...((libelle.reseau ? toutes.reseau : toutes.bordure) ?? [])];
}
export const NATURES_BORDURE_DEPART = ['Haute', 'Basse', 'Bordurette', 'Volige', 'Bordure bus']; // 0.511.0 : Bordure bus // 0.497.0 : Caniveau est devenu un type

/** Libellé « Libre » du Levé chantier : pas de nature, pas de Ø ; seulement la remarque (et les photos de Lever). */
export const LIBELLE_LIBRE = { abreviation: 'LIB', nom: 'Libre', court: 'Libre', forme: '', reseau: false, libre: true, ouvrage: false, modes: [], champs: ['remarque'], categorie: 'divers', ligne: false, couleur: '#1f2937' };

/**
 * 0.488.0 (demande n° 158, « un seul levé ») : catégories de la fenêtre du type (une ligne par catégorie), dans cet ordre.
 * Ce sont des exemples (09.12) : l'utilisateur les corrige dans la bibliothèque (Expert).
 */
export const CATEGORIES_CHANTIER = [
  // 0.493.0 (n° 161, liste de l'utilisateur du 09.12) : 6 catégories ; Canalisations et Réseaux secs = Réseau.
  ['terrain', 'Terrain'],
  ['reseau', 'Réseau'],
  ['routes', 'Route, bordure'],
  ['batiments', 'Bâtiment, mur'],
  ['vegetation', 'Végétation'],
  ['divers', 'Divers / géomètre'],
];
// Anciennes catégories (0.488.0) → nouvelles.
const ANCIENNES_CATEGORIES = { canalisations: 'reseau', 'reseaux-secs': 'reseau' };

/**
 * 0.488.1 (n° 158, essai du 09.12) : couleur propre d'un type (fenêtre du type, points sans nature sur le plan).
 * Celle de la bibliothèque, sinon gris. Les types avec une nature gardent sur le plan la couleur de la nature.
 */
export function couleurDuType(libelle) {
  return /^#[0-9a-f]{6}$/i.test(libelle?.couleur ?? '') ? libelle.couleur : '#6b7280';
}

/** Catégorie d'un type : la sienne, sinon devinée (Libre → Divers ; réseaux → Canalisations ; sinon Routes). */
export function categorieDuLibelle(libelle) {
  if (CATEGORIES_CHANTIER.some(([cle]) => cle === libelle?.categorie)) return libelle.categorie;
  if (ANCIENNES_CATEGORIES[libelle?.categorie]) return ANCIENNES_CATEGORIES[libelle.categorie];
  if (libelle?.libre) return 'divers';
  if (libelle?.sansNature) return 'terrain';
  return libelle?.reseau ? 'reseau' : 'routes';
}

/**
 * Libellés de départ. abreviation = début du nom des points (« P-CH-1 », « L-T-1-3 », sans tiret
 * dedans). ouvrage : peut être levé en 1 point (rond) ou 3 coins. modes : ce que touche le GNSS
 * ('dessus' / 'tampon' / 'fe') ; le premier est proposé. champs : attributs demandés (diametre =
 * Ø extérieur du tuyau, ou Ø du tuyau qui arrive pour un ouvrage, facultatif). reseau : natures de réseaux
 * (sinon natures de bordures).
 */
// 0.497.0 (n° 168) : bibliothèque de départ = la fiche des types remplie par l'utilisateur le 10.12 (catégories, types,
// abréviations, point / ligne, forme, couleur, listes demandées). Une liste cochée dans la fiche devient ici :
// Nature → reseau (natures de réseaux) ou natures de bordures (catégorie Route) ; pas de Nature → sansNature ;
// Forme → ouvrage ; « Levé sur » → modes ; Ø, Ø gaine, Nombre, Profondeur, Matériau, Largeur, Remarque → champs.
const type = (abreviation, nom, court, categorie, ligne, forme, couleur, champs, plus = {}) => ({
  abreviation, nom, court, forme, reseau: false, ouvrage: false, modes: [], champs, categorie, ligne, couleur, ...plus,
});
const SANS = { sansNature: true };
export const LIBELLES_CHANTIER_DEPART = [
  // 0.249.0 (demande du 16.11) : « Libre » en premier et par défaut : sans nature ni attribut, juste une remarque et des photos.
  LIBELLE_LIBRE,
  type('TN', 'Terrain naturel', 'TN', 'terrain', false, '', '#65a30d', ['remarque'], SANS),
  type('TH', 'Talus haut', 'Talus h.', 'terrain', true, 'triangle', '#a16207', ['remarque'], SANS),
  type('TB', 'Talus bas', 'Talus b.', 'terrain', true, 'triangle-bas', '#ca8a04', ['remarque'], SANS),
  type('CH', 'Chambre', 'Chamb.', 'reseau', false, 'rond-vide', '#b91c1c', ['profondeur', 'diametre', 'arrivees', 'remarque'], { reseau: true, ouvrage: true, modes: ['tampon', 'fe'] }),
  // 0.537.0 (n° 201 R23) : grille toujours EC (natureFixe, NATURE_FIXE_DU_TYPE) ; sa « nature » = liste Ronde, Carré…
  type('GRIL', 'Grille', 'Gril.', 'reseau', false, 'grille', '#0369a1', ['profondeur', 'diametre', 'perso:Nature grille', 'arrivees', 'remarque'], { ...SANS, ouvrage: true, modes: ['tampon', 'fe'] }),
  type('TUY', 'Tuyau', 'Tuyau', 'reseau', true, '', '#dc2626', ['diametre', 'materiau', 'remarque'], { reseau: true, modes: ['dessus', 'fe'] }),
  // 0.520.0 (n° 188, réponse 9 du 11.12) : pièces d'un tuyau, levées comme un tuyau (dessus ou FE) ; angle du coude et
  // Ø après la réduction = deux listes ajoutées d'office (LISTES_PERSO_DEPART). Posées au doigt : voir topo/chambres.js.
  type('TE', 'Té', 'Té', 'reseau', false, 'croix', '#0e7490', ['diametre', 'materiau', 'remarque'], { reseau: true, modes: ['dessus', 'fe'] }),
  type('Y', 'Y', 'Y', 'reseau', false, 'triangle', '#0e7490', ['diametre', 'materiau', 'remarque'], { reseau: true, modes: ['dessus', 'fe'] }),
  type('CO', 'Coude', 'Coude', 'reseau', false, 'losange-vide', '#0e7490', ['diametre', 'materiau', 'perso:Angle', 'remarque'], { reseau: true, modes: ['dessus', 'fe'] }),
  type('RED', 'Réduction', 'Réduc.', 'reseau', false, 'triangle-bas', '#0e7490', ['diametre', 'materiau', 'perso:Ø après', 'remarque'], { reseau: true, modes: ['dessus', 'fe'] }),
  type('CAP', 'Cap de vanne', 'Cap de v.', 'reseau', false, '', '#2563eb', ['diametre', 'profondeur', 'materiau', 'remarque'], { reseau: true }),
  type('BH', 'Borne Hydrante', 'B. hydr.', 'reseau', false, 'losange', '#7c3aed', ['remarque'], { reseau: true }),
  type('FOUR', 'Fourreau', 'Four.', 'reseau', true, 'triangle-bas', '#c2410c', ['gaine', 'nombre', 'materiau', 'remarque'], { reseau: true, modes: ['dessus', 'fe'] }),
  type('CAB', 'Câble', 'Câble', 'reseau', true, 'triangle-bas', '#6b7280', ['materiau', 'gaine', 'nombre', 'remarque'], { reseau: true }),
  type('CANGRI', 'Caniveau Grille', 'Can. gr.', 'reseau', true, 'grille', '#2e74ff', ['remarque'], SANS),
  // 0.511.0 (demande du 10.12) : bordure levée sur le FE (proposé) ou l'arrière ; logos Bordure en coupe, Caniveau double trait ;
  // Pavé (ligne, rectangle marron, largeur + remarque).
  type('BORD', 'Bordures', 'Bord.', 'routes', true, 'bordure', '#475569', ['remarque', 'largeur'], { modes: ['fe', 'arriere'] }),
  type('CANI', 'Caniveau', 'Caniv.', 'routes', true, 'double-trait', '#5c92ff', ['remarque', 'largeur'], SANS),
  type('PAV', 'Pavé', 'Pavé', 'routes', true, 'rectangle', '#8b4513', ['largeur', 'remarque'], SANS),
  type('BAT', 'Angle de bâtiment', 'Bât.', 'batiments', false, 'maison', '#7c2d12', ['remarque'], SANS),
  type('MUR', 'Mur', 'Mur', 'batiments', true, 'carre-vide', '#57534e', ['remarque'], SANS),
  type('CLOT', 'Clôture', 'Clôt.', 'batiments', true, 'croix-45', '#0f766e', ['remarque'], SANS),
  type('PORT', 'Portail', 'Portail', 'batiments', false, 'carre', '#008015', ['remarque'], SANS),
  type('ARB', 'Arbre', 'Arbre', 'vegetation', false, 'arbre', '#15803d', ['typeLeve', 'remarque'], SANS),
  type('HAIE', 'Haie', 'Haie', 'vegetation', true, 'croix-45', '#00e01a', ['remarque'], SANS),
  type('BORNE', 'Borne', 'Borne', 'divers', false, 'double-rond', '#f20202', ['remarque'], SANS),
  type('REF', 'Points references', 'Réf.', 'divers', false, '', '#b80000', [], SANS),
];

/**
 * Abréviations d'avant la fiche du 10.12 → abréviation d'aujourd'hui. Les points déjà levés gardent leur nom et leur
 * ancienne abréviation : elle retrouve le type d'aujourd'hui (voir lireLibellesChantier, types « anciens »).
 */
export const ANCIENNES_ABREVIATIONS = { GR: 'GRIL', T: 'TUY', CV: 'CAP', BO: 'BH', FO: 'FOUR', CB: 'CAB', BD: 'BORD', CLO: 'CLOT' };

/**
 * Couleur des points selon la nature (demande du 09.11 : la forme vient du libellé, la couleur de la nature).
 * Réseaux : mêmes couleurs que le Recollement (EU rouge, EC bleu, Gaz jaune, Elec orange, CAD rose, Swisscom vert) ;
 * ESP, Éclairage et les bordures : propositions, modifiables en Expert (bibliothèque du chantier).
 */
export const COULEURS_NATURES_DEPART = {
  // 0.497.0 : couleurs choisies par l'utilisateur dans la fiche du 10.12.
  EU: '#997800', EC: '#0951ec', ESP: '#40a2ed', Swisscom: '#16a34a', Gaz: '#e6d305', Elec: '#ff0000', CAD: '#b61aff', 'Éclairage': '#ff9452', Autre: '#6b7280',
  Haute: '#475569', Basse: '#94a3b8', Bordurette: '#a16207', Caniveau: '#0891b2', Volige: '#78350f', 'Bordure bus': '#ec4899',
};

/** Couleur d'une nature (celle de la liste donnée, sinon celle de départ, sinon gris). */
export function couleurDeNature(nature, couleurs = {}) {
  return couleurs[nature] || COULEURS_NATURES_DEPART[nature] || '#6b7280';
}

/** Vrai si le libellé est un tuyau (le Ø extérieur donne le fil d'eau quand on lève le dessus). */
const estTuyau = (libelle) => libelle.modes?.[0] === 'dessus';

/**
 * 0.522.0 (n° 158, réponse C du 11.12) : ce qui s'écrit dans le nom d'un nouveau point : pour un type de réseau, la
 * nature devant l'abréviation (« EU-CH » → P-EU-CH-1, L-EC-TUY-2-3) ; sinon l'abréviation seule (« BORD », « TN »).
 * La nature est écrite sans tiret ni espace. Les points déjà levés gardent leur nom.
 */
export function libellePourNom(libelle, nature) {
  const n = libelle?.reseau && !libelle.libre && !libelle.sansNature ? String(nature ?? '').replace(/[-\s]/g, '') : '';
  return n ? `${n}-${libelle.abreviation}` : libelle?.abreviation ?? '';
}

/**
 * Lit ce qui a été tapé pour un point et vérifie : saisie = { nature, mode, diametre, profondeur,
 * materiau, remarque, forme ('ronde' / 'rect') } (textes ou nombres). Renvoie { attributs } (valeurs
 * propres, nombres en nombres, vide = absent) ou { erreur }.
 */
export function lireAttributsChantier(libelle, saisie = {}) {
  const nombre = (valeur) => {
    const texte = String(valeur ?? '').trim().replace(',', '.');
    if (texte === '') return { vide: true };
    const n = Number(texte);
    return Number.isFinite(n) ? { n } : { faux: true };
  };
  const sansNature = libelle.libre || libelle.sansNature;
  const attributs = { libelle: libelle.abreviation, libelleNom: libelle.nom ?? '', nature: sansNature ? natureFixeDuType(libelle) : saisie.nature || '' };
  if (!attributs.nature && !sansNature) return { erreur: 'choisis la nature' };
  const mode = libelle.modes?.length ? (libelle.modes.includes(saisie.mode) ? saisie.mode : libelle.modes[0]) : '';
  if (mode) attributs.mode = mode;
  // 0.539.0 (n° 203) : bordure (type levé « FE / Arrière ») : une seule altitude, FE / Arrière dit seulement le côté levé.
  if (estCoteDeLever(libelle)) attributs.sansFe = true;
  if (libelle.ouvrage) attributs.forme = saisie.forme === 'rect' ? 'rect' : 'ronde';
  if (libelle.champs.includes('diametre')) {
    const d = nombre(saisie.diametre);
    if (d.faux || (d.n !== undefined && d.n <= 0)) return { erreur: 'le Ø doit être un nombre de mm plus grand que 0' };
    if (d.vide && estTuyau(libelle) && mode === 'dessus') return { erreur: 'le Ø est obligatoire pour lever le dessus du tuyau' };
    if (!d.vide) attributs.diametre = d.n;
  }
  // Câble / fourreau : gaine « Ø int. / Ø ext. » (le Ø extérieur donne le fil d'eau) et nombre.
  if (libelle.champs.includes('gaine')) {
    // 0.497.0 : tapée à la main (« 80/92 » = Ø intérieur / Ø extérieur ; un seul nombre = Ø extérieur).
    const morceaux = String(saisie.gaine ?? '').trim().split('/').map((t) => Number(t.trim().replace(',', '.')));
    const [int, ext] = morceaux.length === 1 ? [NaN, morceaux[0]] : morceaux;
    if (String(saisie.gaine ?? '').trim() && Number.isFinite(ext) && ext > 0) {
      if (Number.isFinite(int) && int > 0) attributs.diametreInterieur = int;
      attributs.diametre = ext;
    } else if (estTuyau(libelle) && mode === 'dessus') return { erreur: 'la gaine (Ø) est obligatoire pour lever le dessus' };
  }
  if (libelle.champs.includes('nombre')) {
    const n = Math.round(Number(saisie.nombre));
    if (Number.isFinite(n) && n >= 1) attributs.nombre = n;
  }
  // 0.497.0 : un type sans « Levé sur » (cap de vanne) garde aussi sa profondeur (notée, sans calcul de radier).
  // 0.516.0 (n° 185) : un ouvrage à arrivées / sorties levé au FE garde aussi sa profondeur (elle donne le tampon).
  if (libelle.champs.includes('profondeur') && (mode === 'tampon' || !libelle.modes?.length || (mode === 'fe' && libelle.champs.includes('arrivees')))) {
    const p = nombre(saisie.profondeur);
    if (p.faux || (p.n !== undefined && p.n < 0)) return { erreur: 'la profondeur doit être un nombre de mètres (0 ou plus)' };
    if (!p.vide) attributs.profondeur = p.n;
  }
  if (libelle.champs.includes('materiau') && String(saisie.materiau ?? '').trim()) attributs.materiau = String(saisie.materiau).trim();
  // 0.497.0 : largeur (bordure, caniveau), notée telle qu'elle est tapée.
  if (libelle.champs.includes('largeur') && String(saisie.largeur ?? '').trim()) attributs.largeur = String(saisie.largeur).trim();
  // 0.500.0 (n° 173) : comment le point a été levé (arbre : centre, milieu de 2 points, centre du cercle de 3 points).
  // 0.504.0 (n° 174) : un ouvrage rond (chambre, grille ronde…) se lève aussi par Centre, 2 points ou 3 points.
  const typeLeveOuvrage = libelle.ouvrage && attributs.forme === 'ronde';
  if (libelle.champs.includes('typeLeve') || typeLeveOuvrage) {
    const permis = libelle.champs.includes('typeLeve') ? TYPES_LEVE : TYPES_LEVE.filter(([cle]) => cle !== 'remarque');
    attributs.typeLeve = permis.some(([cle]) => cle === saisie.typeLeve) ? saisie.typeLeve : 'centre';
    if (Number.isFinite(saisie.diametreTronc)) attributs.diametreTronc = saisie.diametreTronc;
    if (Number.isFinite(saisie.diametreCalcule)) attributs.diametreCalcule = saisie.diametreCalcule;
    if (typeLeveOuvrage && attributs.typeLeve === 'centre' && !libelle.champs.includes('typeLeve')) delete attributs.typeLeve;
  }
  // 0.501.0 (n° 174) : listes ajoutées par l'entreprise (« + Nouvelle liste ») : { titre de la liste : valeur choisie }.
  for (const titre of libelle.champs.filter(estListePerso).map(titreDeListe)) {
    // saisie.autres (Lever) ou champ « autre:Titre » (formulaire de modification d'un point).
    const valeur = String(saisie.autres?.[titre] ?? saisie[`autre:${titre}`] ?? '').trim();
    if (valeur) attributs.autres = { ...attributs.autres, [titre]: valeur };
  }
  if (libelle.champs.includes('remarque') && String(saisie.remarque ?? '').trim()) attributs.remarque = String(saisie.remarque).trim();
  return { attributs };
}

/**
 * Altitude gardée pour un point levé à l'altitude « levee » avec ces attributs (voir lireAttributsChantier) :
 * { altitude (celle gardée), altitudeLevee (celle touchée par le GNSS), filEau (ou null), radier (ou null), tampon (ou null) }.
 * 0.516.0 (n° 185) : tampon = altitude du tampon d'un ouvrage (levé au tampon, ou FE levé + profondeur).
 * Tuyau levé sur le dessus : fil d'eau = dessus − Ø. Ouvrage levé au tampon avec profondeur : radier =
 * tampon − profondeur. Sinon l'altitude levée est gardée telle quelle (mode « fe » : c'est le fil d'eau).
 */
export function altitudesDuPoint(levee, attributs) {
  if (attributs.sansFe) return { altitude: levee ?? null, altitudeLevee: levee ?? null, filEau: null, radier: null, tampon: null };
  if (levee == null) return { altitude: null, altitudeLevee: null, filEau: null, radier: null, tampon: null };
  if (attributs.mode === 'dessus' && attributs.diametre != null) {
    const filEau = filDEauDepuisDessus(levee, attributs.diametre);
    return { altitude: filEau, altitudeLevee: levee, filEau, radier: null, tampon: null };
  }
  if (attributs.mode === 'tampon' && attributs.profondeur != null) {
    // 0.377.0 (demande du 30.11) : le Z du point reste le tampon levé ; le radier est gardé à côté.
    const radier = levee - attributs.profondeur;
    return { altitude: levee, altitudeLevee: levee, filEau: null, radier, tampon: levee };
  }
  if (attributs.mode === 'fe' && attributs.profondeur != null) return { altitude: levee, altitudeLevee: levee, filEau: levee, radier: null, tampon: levee + attributs.profondeur };
  return { altitude: levee, altitudeLevee: levee, filEau: attributs.mode === 'fe' ? levee : null, radier: null, tampon: attributs.mode === 'tampon' ? levee : null };
}

/**
 * Cadre d'un ouvrage levé en 3 coins : { coins (4, pourtour), centre, longueur, largeur (m, côté 1 ≥ côté 2),
 * direction (degrés, azimut du grand côté depuis le nord, dans le sens horaire, 0 à 180), tampon (moyenne des 3),
 * ecartAngleDroit (°) }. Reprend chambreDepuisTroisCoins.
 */
export function cadreDeTroisCoins(points) {
  const c = chambreDepuisTroisCoins(points);
  const [a, b] = c.cote1 >= c.cote2 ? [c.coins[0], c.coins[1]] : [c.coins[0], c.coins[3]];
  let direction = (Math.atan2(b.est - a.est, b.nord - a.nord) * 180) / Math.PI;
  direction = ((direction % 180) + 180) % 180;
  return {
    coins: c.coins, centre: c.centre,
    longueur: Math.max(c.cote1, c.cote2), largeur: Math.min(c.cote1, c.cote2),
    direction, tampon: c.tampon, ecartAngleDroit: c.ecartAngleDroit,
  };
}

/** 0.500.0 (n° 173) : liste « Type levé » (fiche du 10.12) : [clé, texte, nombre de points à lever]. */
export const TYPES_LEVE = [['centre', 'Centre', 1], ['2points', '2 points', 2], ['3points', '3 points', 3], ['remarque', 'Voir remarque', 1]];
/** 0.533.0 (n° 199, « Enlever remarques » du 11.12) : « Voir remarque » n'est plus proposé ; un point déjà levé ainsi le garde. */
export const TYPES_LEVE_CHOIX = TYPES_LEVE.filter(([cle]) => cle !== 'remarque');
/** Nombre de points à lever pour ce « Type levé » (1 si inconnu). */
export const pointsDuTypeLeve = (typeLeve) => TYPES_LEVE.find(([cle]) => cle === typeLeve)?.[2] ?? 1;

/**
 * Centre calculé à partir de points levés autour d'un tronc (calcul validé par l'utilisateur le 10.12, n° 173).
 * points : [{ est, nord, altitude }] (mètres, MN95). 2 points : le milieu des deux. 3 points : le centre du cercle qui
 * passe par les trois. Diamètre (m) : distance des 2 points, ou diamètre du cercle des 3. Altitude = moyenne des altitudes connues (null si aucune).
 * Renvoie { est, nord, altitude, diametre } ; lance une erreur si le calcul est impossible.
 */
export function centreDesPoints(points) {
  const alts = points.map((p) => p.altitude).filter((a) => Number.isFinite(a));
  const altitude = alts.length ? alts.reduce((s, a) => s + a, 0) / alts.length : null;
  if (points.length === 2) {
    const [a, b] = points;
    if (Math.hypot(b.est - a.est, b.nord - a.nord) < 0.005) throw new Error('les 2 points sont au même endroit');
    // 0.504.0 (n° 174, validé) : 2 points pris face à face : le Ø est la distance entre eux.
    return { est: (a.est + b.est) / 2, nord: (a.nord + b.nord) / 2, altitude, diametre: Math.hypot(b.est - a.est, b.nord - a.nord) };
  }
  if (points.length !== 3) throw new Error('il faut 2 ou 3 points');
  // Cercle par 3 points, calculé autour du 1er point (pour garder la précision avec les grandes coordonnées MN95).
  const [a, b, c] = points;
  const bx = b.est - a.est, by = b.nord - a.nord, cx = c.est - a.est, cy = c.nord - a.nord;
  const d = 2 * (bx * cy - by * cx);
  const plusLong = Math.max(Math.hypot(bx, by), Math.hypot(cx, cy), Math.hypot(cx - bx, cy - by));
  // Points presque alignés (triangle très plat) : pas de cercle fiable.
  if (plusLong < 0.005 || Math.abs(d) / 2 < 0.02 * plusLong * plusLong) throw new Error('les 3 points sont alignés ou trop proches');
  const ux = (cy * (bx * bx + by * by) - by * (cx * cx + cy * cy)) / d;
  const uy = (bx * (cx * cx + cy * cy) - cx * (bx * bx + by * by)) / d;
  return { est: a.est + ux, nord: a.nord + uy, altitude, diametre: 2 * Math.hypot(ux, uy) };
}

/** Texte court écrit à côté d'un point sur le plan et dans le DXF : « Ø300 · FE 432.150 », « Prof. 2.40 · Radier 429.800 ». */
export function texteDuPoint(attributs, altitudes = {}) {
  // 0.516.0 (n° 185) : arrivée ou sortie d'une chambre : « A1 ★ · Ø250 PVC · FE 410.860 · chute ».
  if (attributs.raccord) return texteDuRaccord(attributs, altitudes.filEau);
  const parties = [];
  if (attributs.diametre != null) parties.push(`Ø${attributs.diametre}${attributs.nombre > 1 ? ` ×${attributs.nombre}` : ''}`);
  else if (attributs.nombre > 1) parties.push(`×${attributs.nombre}`);
  if (attributs.profondeur != null) parties.push(`Prof. ${attributs.profondeur.toFixed(2)}`);
  if (altitudes.filEau != null) parties.push(`FE ${altitudes.filEau.toFixed(3)}`);
  if (altitudes.radier != null) parties.push(`FE ${altitudes.radier.toFixed(3)}`); // 0.537.0 (n° 201 R35) : « FE » partout (plus « Radier »)
  return parties.join(' · ');
}

/**
 * Nom d'un calque DXF du levé chantier (0.535.0, n° 201, R7 / R8) : abréviation du type, nature, puis la sorte d'objet :
 * PTS (points), LIG (lignes, cadres, tuyaux), TXT (textes). Ex. TUY_EC_PTS, TUY_EC_LIG, CH_EU_TXT. Les calques d'un même
 * réseau commencent pareil. Sans accents ni espaces (R12 : 31 caractères au plus avec le nom du levé devant).
 */
export function calqueChantier(abreviation, nature, sorte = 'PTS') {
  const net = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').toUpperCase();
  return [net(abreviation), net(nature), sorte].filter(Boolean).join('_');
}

/**
 * Modifier un point après coup (0.377.0, demande du 30.11, Expert) : saisie = { altitude (altitude LEVÉE : tampon, dessus ou
 * FE), libelle, nature, mode, diametre, gaine, nombre, profondeur, materiau, remarque } (textes). Pour un point du levé
 * chantier, les attributs sont relus (mêmes règles qu'à la prise) et le fil d'eau / radier recalculés. Renvoie
 * { point } (copie modifiée) ou { erreur }. libelleDe(abréviation) donne le libellé.
 */
export function modifierPoint(point, saisie, libelleDe = null) {
  const texte = String(saisie.altitude ?? '').trim().replace(',', '.');
  const levee = texte === '' ? null : Number(texte);
  if (texte !== '' && !Number.isFinite(levee)) return { erreur: 'altitude illisible (exemple : 412.350)' };
  // Texte libre de l'étiquette (PDF, 0.377.0) : gardé pour tous les points ; vide = retiré.
  const etiquette = String(saisie.etiquette ?? point.etiquette ?? '').trim().slice(0, 120);
  const avecEtiquette = (p) => {
    const r = { ...p };
    if (etiquette) r.etiquette = etiquette;
    else delete r.etiquette;
    return r;
  };
  if (!point.chantier || !libelleDe) return { point: avecEtiquette({ ...point, altitude: levee }) };
  // 0.516.0 (n° 185) : arrivée ou sortie d'une chambre : le raccord est gardé tel quel ; l'altitude tapée est son FE.
  if (point.chantier.raccord) return { point: avecEtiquette({ ...point, altitude: levee, chantier: { ...point.chantier, filEau: levee }, modifieLe: new Date().toISOString() }) };
  const libelle = libelleDe(saisie.libelle ?? point.chantier.libelle);
  const lu = lireAttributsChantier(libelle, { ...point.chantier, ...saisie, forme: point.chantier.forme === 'rect' ? 'rect' : saisie.forme ?? point.chantier.forme });
  if (lu.erreur) return { erreur: lu.erreur };
  const alt = altitudesDuPoint(levee, lu.attributs);
  const chantier = { ...lu.attributs, altitudeLevee: alt.altitudeLevee, filEau: alt.filEau, radier: alt.radier, ...(alt.tampon != null ? { tampon: alt.tampon } : {}) };
  if (point.chantier.cadre) chantier.cadre = point.chantier.cadre;
  return { point: avecEtiquette({ ...point, altitude: alt.altitude, chantier, modifieLe: new Date().toISOString() }) };
}

/**
 * 0.493.0 (n° 161) : ce que le levé d'un nouveau type peut demander (cases de la fenêtre « + Nouveau type »), dans l'ordre :
 * [clé, titre]. Au départ rien n'est coché : le type se lève comme un point normal.
 */
export const CASES_NOUVEAU_TYPE = [
  ['nature', 'Nature (EU, EC… ou haute, basse…)'],
  ['forme', 'Rond / carré (1 point ou 3 coins)'],
  ['leveSur', 'Levé sur (tampon, dessus, fil d\'eau, arrière)'],
  ['diametre', 'Diamètre (mm)'],
  ['profondeur', 'Profondeur (m)'],
  ['materiau', 'Matériau'],
  ['gaine', 'Ø gaine'],
  ['nombre', 'Nombre'],
  ['largeur', 'Largeur'],
  ['typeLeve', 'Type levé (centre, 2 ou 3 points)'],
  ['arrivees', 'Entrées / sorties (plusieurs FE)'], // 0.516.0 (n° 185)
  ['remarque', 'Remarque'],
];

/**
 * 0.499.0 (n° 172, fiche du 10.12) : les listes de chaque catégorie (clés de CASES_NOUVEAU_TYPE). Un type ne peut
 * demander que les listes de sa catégorie (une bordure ne voit pas les listes de réseau).
 */
export const LISTES_PAR_CATEGORIE = {
  terrain: ['remarque'],
  reseau: ['nature', 'forme', 'leveSur', 'diametre', 'profondeur', 'materiau', 'gaine', 'nombre', 'arrivees', 'remarque'],
  routes: ['nature', 'leveSur', 'largeur', 'remarque'],
  batiments: ['remarque'],
  vegetation: ['typeLeve', 'remarque'],
  divers: ['remarque'],
};
/** Nom court de chaque liste (pastilles de la fenêtre de la catégorie). */
export const TITRES_LISTES = { nature: 'Nature', forme: 'Forme', leveSur: 'Levé sur', diametre: 'Ø', profondeur: 'Profondeur', materiau: 'Matériau', gaine: 'Ø gaine', nombre: 'Nombre', largeur: 'Largeur', typeLeve: 'Type levé', arrivees: 'Entrées / sorties', remarque: 'Remarque' };
/** 0.539.0 (n° 203) : type levé « FE / Arrière » (bordure) : c'est le côté où la canne est posée, pas un fil d'eau. */
export const estCoteDeLever = (libelle) => Boolean(libelle?.modes?.includes('arriere'));
/** 0.539.0 (n° 203) : côté levé d'un point de bordure (« FE » ou « Arrière »), '' sinon. */
export const coteDuPoint = (c) => (c?.sansFe && c.mode ? (c.mode === 'arriere' ? 'Arrière' : 'FE') : '');
/**
 * 0.539.0 (n° 203) : bordures levées avant la 0.539.0 (FE = altitude) : plus de fil d'eau, le côté reste (mode).
 * Renvoie vrai si le point a changé.
 */
export function corrigerBordureAncienne(c) {
  if (!c || c.sansFe || !['BORD', 'BD'].includes(c.libelle) || !['fe', 'arriere'].includes(c.mode)) return false;
  c.sansFe = true;
  delete c.filEau;
  return true;
}
/** 0.539.0 (n° 203) : types dessinés en tirets dans le PDF (caniveaux : pour ne pas les confondre avec un tuyau EC). */
export const TYPES_EN_TIRETS = ['CANI', 'CANGRI'];
export const traitEnTirets = (libelle) => Boolean(libelle?.trait === 'tirets' || TYPES_EN_TIRETS.includes(libelle?.abreviation));
export const NOMS_MODES_LEVE = { tampon: 'Tampon', dessus: 'Dessus tuyau', fe: 'FE', arriere: 'Arrière' }; // 0.511.0 : arrière (bordure)
const ORDRE_MODES = ['tampon', 'dessus', 'fe', 'arriere'];
const CHAMPS_DES_CASES = ['diametre', 'profondeur', 'materiau', 'gaine', 'nombre', 'largeur', 'typeLeve', 'arrivees', 'remarque'];

/**
 * 0.501.0 (n° 174) : listes ajoutées par l'entreprise (« + Nouvelle liste » de l'onglet Listes d'une catégorie) :
 * { titre, categorie, valeurs }. Dans les champs d'un type, une telle liste s'écrit « perso:Titre ».
 */
export const PREFIXE_LISTE_PERSO = 'perso:';
export const estListePerso = (cle) => String(cle).startsWith(PREFIXE_LISTE_PERSO);
export const cleListePerso = (titre) => `${PREFIXE_LISTE_PERSO}${titre}`;
/** Titre d'une liste d'après sa clé (liste de Topo ou liste ajoutée). */
export const titreDeListe = (cle) => (estListePerso(cle) ? String(cle).slice(PREFIXE_LISTE_PERSO.length) : TITRES_LISTES[cle] ?? String(cle));

/** Listes de la catégorie (catégorie inconnue : seulement la remarque) ; perso = listes ajoutées (la remarque reste en dernier). */
export function listesDeCategorie(categorie, perso = []) {
  const base = LISTES_PAR_CATEGORIE[categorie] ?? ['remarque'];
  const ajoutees = perso.filter((l) => l.categorie === categorie).map((l) => cleListePerso(l.titre));
  return [...base.filter((c) => c !== 'remarque'), ...ajoutees, ...base.filter((c) => c === 'remarque')];
}

/** 0.520.0 (n° 188) : listes ajoutées d'office pour les pièces (angle du coude : réponse 9 ; Ø après la réduction). */
export const LISTES_PERSO_DEPART = [
  { titre: 'Angle', categorie: 'reseau', valeurs: ['15°', '30°', '45°', '90°'] },
  { titre: 'Ø après', categorie: 'reseau', valeurs: DIAMETRES_LEVER.map(String) },
  // 0.537.0 (n° 201 R23, réponse du 12.12) : ce que l'on appelle la « nature » d'une grille (elle est toujours EC).
  { titre: 'Nature grille', categorie: 'reseau', valeurs: ['Ronde', 'Carré', 'Rectangle', 'Dépotoir', 'Avaloir'] },
];

/** Valeurs de départ des listes à choix du levé (modifiables dans l'onglet Listes de la catégorie Réseaux). */
const entierPositif = (v) => Number.isInteger(v) && v >= 1;
/**
 * 0.501.0 (n° 174) : remet en ordre les listes enregistrées : { diametre (mm, croissants), materiau, nombre (entiers,
 * croissants), perso: [{ titre, categorie, valeurs }] }. Une liste vide ou absente = celle de départ.
 */
export function nettoyerListesChantier(brut = {}) {
  const textes = (liste) => [...new Set((Array.isArray(liste) ? liste : []).map((t) => String(t ?? '').trim()).filter(Boolean))];
  const nombres = (liste, garde) => [...new Set((Array.isArray(liste) ? liste : []).map((t) => Number(String(t).replace(',', '.'))).filter(garde))].sort((a, b) => a - b);
  const diametre = nombres(brut?.diametre, (n) => Number.isFinite(n) && n > 0);
  const materiau = textes(brut?.materiau);
  const nombre = nombres(brut?.nombre, entierPositif);
  const perso = [];
  for (const l of Array.isArray(brut?.perso) ? brut.perso : []) {
    const titre = String(l?.titre ?? '').trim();
    if (!titre || !CATEGORIES_CHANTIER.some(([c]) => c === l?.categorie) || perso.some((p) => p.titre === titre)) continue;
    perso.push({ titre, categorie: l.categorie, valeurs: textes(l.valeurs) });
  }
  for (const l of LISTES_PERSO_DEPART) if (!perso.some((p) => p.titre === l.titre)) perso.push(structuredClone(l));
  return {
    diametre: diametre.length ? diametre : [...DIAMETRES_LEVER],
    materiau: materiau.length ? materiau : [...MATERIAUX],
    nombre: nombre.length ? nombre : [...NOMBRES_LISTE],
    perso,
  };
}

/** Peut-on appeler une nouvelle liste « titre » ? Renvoie '' ou la raison du refus. */
export function refusTitreListe(titre, perso = []) {
  const t = String(titre ?? '').trim();
  if (!t) return 'écris le nom de la liste';
  if (t.length > 20) return 'nom trop long (20 lettres au plus)';
  const pris = [...Object.values(TITRES_LISTES), ...perso.map((l) => l.titre)].map((n) => n.toLowerCase());
  if (pris.includes(t.toLowerCase())) return `la liste « ${t} » existe déjà`;
  return '';
}

/** Les listes qu'un type demande aujourd'hui (clés de CASES_NOUVEAU_TYPE, dans l'ordre). */
export function listesDuType(type) {
  if (!type) return [];
  const cles = [];
  if (!type.libre && !type.sansNature) cles.push('nature');
  if (type.ouvrage) cles.push('forme');
  if (type.modes?.length) cles.push('leveSur');
  for (const c of CHAMPS_DES_CASES) if (type.champs?.includes(c)) cles.push(c);
  const fixes = CASES_NOUVEAU_TYPE.map(([cle]) => cle).filter((cle) => cles.includes(cle));
  // 0.501.0 : les listes ajoutées (« perso:Titre ») viennent avant la remarque.
  return [...fixes.filter((c) => c !== 'remarque'), ...(type.champs ?? []).filter(estListePerso), ...fixes.filter((c) => c === 'remarque')];
}

/** Ce que les cases cochées donnent au type : { sansNature, ouvrage, modes, champs } ou { erreur }. */
function reglagesDesCases(categorie, cases, modes, perso = []) {
  const permises = listesDeCategorie(categorie, perso);
  const coche = new Set((cases ?? []).filter((c) => permises.includes(c)));
  const lesModes = coche.has('leveSur') ? ORDRE_MODES.filter((m) => (modes ?? ['tampon', 'fe']).includes(m)) : [];
  if (coche.has('leveSur') && lesModes.length === 0) return { erreur: 'coche sur quoi on lève (tampon, dessus tuyau ou FE)' };
  const champs = CHAMPS_DES_CASES.filter((c) => coche.has(c));
  const ajoutees = [...coche].filter(estListePerso);
  return { sansNature: !coche.has('nature'), ouvrage: coche.has('forme'), modes: lesModes, champs: [...champs.filter((c) => c !== 'remarque'), ...ajoutees, ...champs.filter((c) => c === 'remarque')] };
}

/**
 * 0.499.0 (n° 172) : modifier un type (✎ de la fenêtre de la catégorie). saisie = { nom, ligne, cases, modes, forme,
 * couleur } ; l'abréviation et la catégorie ne changent pas (les points déjà levés les gardent). Renvoie { type } ou { erreur }.
 */
export function modifierTypeChantier(type, saisie) {
  const nom = String(saisie.nom ?? '').trim();
  if (!nom) return { erreur: 'écris le nom du type' };
  const r = reglagesDesCases(categorieDuLibelle(type), saisie.cases, saisie.modes, saisie.perso);
  if (r.erreur) return r;
  const nouveau = {
    ...type,
    nom,
    court: nom === type.nom ? type.court : nom.length > 9 ? `${nom.slice(0, 8)}.` : nom,
    ligne: Boolean(saisie.ligne),
    forme: String(saisie.forme ?? type.forme ?? ''),
    couleur: /^#[0-9a-f]{6}$/i.test(saisie.couleur ?? '') ? saisie.couleur : type.couleur,
    reseau: categorieDuLibelle(type) === 'reseau' && !r.sansNature,
    ouvrage: r.ouvrage,
    modes: r.modes,
    champs: r.champs,
  };
  delete nouveau.sansNature;
  if (r.sansNature) nouveau.sansNature = true;
  return { type: nouveau };
}

// Couleur de départ d'un nouveau type, d'après sa catégorie (modifiable ensuite dans la bibliothèque).
export const COULEURS_CATEGORIES = { terrain: '#65a30d', reseau: '#2563eb', routes: '#475569', batiments: '#7c2d12', vegetation: '#15803d', divers: '#1f2937' };

/**
 * Abréviation proposée pour un nom (« Talus » → « TA », « Regard eau claire » → « REC »), en majuscules, sans tiret
 * ni espace ; si elle est déjà prise (prises : abréviations existantes), un chiffre est ajouté (« TA2 »).
 */
export function abreviationDuNom(nom, prises = []) {
  const mots = String(nom ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9\s]/g, ' ').trim().split(/\s+/).filter(Boolean);
  if (!mots.length) return '';
  const base = (mots.length > 1 ? mots.map((m) => m[0]).join('') : mots[0].slice(0, 2)).toUpperCase().slice(0, 4);
  const deja = new Set(prises.map((p) => String(p).toUpperCase()));
  if (!deja.has(base)) return base;
  let n = 2;
  while (deja.has(`${base}${n}`)) n += 1;
  return `${base}${n}`;
}

/**
 * Type du Levé chantier fait avec la fenêtre « + Nouveau type » (0.493.0, n° 161). { nom, abreviation (vide = proposée),
 * categorie, ligne (vrai = se lève en ligne), cases (clés de CASES_NOUVEAU_TYPE cochées) } ; prises = abréviations déjà
 * utilisées. Renvoie { type } (même forme que les types de départ) ou { erreur }.
 */
export function creerTypeChantier({ nom, abreviation = '', categorie = 'divers', ligne = false, cases = [], modes = null, forme = '', couleur = '', perso = [] }, prises = []) {
  const n = String(nom ?? '').trim();
  if (!n) return { erreur: 'écris le nom du type' };
  const a = String(abreviation ?? '').replace(/[-\s]/g, '').trim().toUpperCase() || abreviationDuNom(n, prises);
  if (!a) return { erreur: 'écris une abréviation (lettres ou chiffres)' };
  if (prises.some((p) => String(p).toUpperCase() === a)) return { erreur: `l'abréviation ${a} est déjà prise` };
  const cat = CATEGORIES_CHANTIER.some(([c]) => c === categorie) ? categorie : 'divers';
  const r = reglagesDesCases(cat, cases, modes, perso);
  if (r.erreur) return r;
  const type = {
    abreviation: a,
    nom: n,
    court: n.length > 9 ? `${n.slice(0, 8)}.` : n,
    forme: String(forme ?? ''),
    reseau: cat === 'reseau' && !r.sansNature,
    ouvrage: r.ouvrage,
    modes: r.modes,
    champs: r.champs,
    categorie: cat,
    ligne: Boolean(ligne),
    couleur: /^#[0-9a-f]{6}$/i.test(couleur ?? '') ? couleur : COULEURS_CATEGORIES[cat] ?? '#6b7280',
  };
  if (r.sansNature) type.sansNature = true;
  return { type };
}
