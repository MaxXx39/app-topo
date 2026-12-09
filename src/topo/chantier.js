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

/** Diamètres proposés (mm) pour un tuyau, une conduite qui arrive à un ouvrage… (demande du 09.11). */
// Matériaux proposés pour un tuyau ou une chambre (le dernier choisi est gardé d'un point à l'autre).
export const MATERIAUX = ['PVC', 'PE', 'PP', 'Béton', 'Grès', 'Fonte', 'Acier', 'Autre'];

export const DIAMETRES_LISTE = [80, 100, 125, 160, 200, 250, 315, 400, 500, 600, 800, 1000];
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
export const NATURES_BORDURE_DEPART = ['Haute', 'Basse', 'Bordurette', 'Caniveau', 'Volige'];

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
  ['divers', 'Divers géomètre'],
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
export const LIBELLES_CHANTIER_DEPART = [
  // 0.249.0 (demande du 16.11) : « Libre » en premier et par défaut : sans nature ni attribut, juste une remarque et des photos.
  LIBELLE_LIBRE,
  { abreviation: 'CH', nom: 'Chambre', court: 'Chamb.', forme: 'carre', reseau: true, ouvrage: true, modes: ['tampon', 'fe'], champs: ['profondeur', 'diametre', 'remarque'], categorie: 'reseau', ligne: false, couleur: '#b91c1c' },
  { abreviation: 'GR', nom: 'Grille', court: 'Gril.', forme: 'carre-vide', reseau: true, ouvrage: true, modes: ['tampon', 'fe'], champs: ['profondeur', 'diametre', 'remarque'], categorie: 'reseau', ligne: false, couleur: '#0369a1' },
  { abreviation: 'T', nom: 'Tuyau', court: 'Tuyau', forme: '', reseau: true, ouvrage: false, modes: ['dessus', 'fe'], champs: ['diametre', 'materiau', 'remarque'], categorie: 'reseau', ligne: true, couleur: '#dc2626' },
  { abreviation: 'CV', nom: 'Cap de vanne', court: 'Cap de v.', forme: 'triangle', reseau: true, ouvrage: false, modes: [], champs: ['diametre', 'remarque'], categorie: 'reseau', ligne: false, couleur: '#2563eb' },
  { abreviation: 'BO', nom: 'Borne', court: 'Born.', forme: 'losange', reseau: true, ouvrage: false, modes: [], champs: ['remarque'], categorie: 'reseau', ligne: false, couleur: '#7c3aed' },
  { abreviation: 'CB', nom: 'Câble', court: 'Cabl.', forme: 'croix', reseau: true, ouvrage: false, modes: [], champs: ['gaine', 'nombre', 'remarque'], categorie: 'reseau', ligne: true, couleur: '#ea580c' },
  { abreviation: 'FO', nom: 'Fourreau', court: 'Four.', forme: 'rond-vide', reseau: true, ouvrage: false, modes: ['dessus', 'fe'], champs: ['gaine', 'nombre', 'materiau', 'remarque'], categorie: 'reseau', ligne: true, couleur: '#c2410c' },
  { abreviation: 'BD', nom: 'Bordures', court: 'Bord.', forme: 'triangle-bas', reseau: false, ouvrage: false, modes: [], champs: ['remarque'], categorie: 'routes', ligne: true, couleur: '#475569' },
];

/**
 * 0.488.0 (n° 158) : types ajoutés pour le levé unique (exemples à corriger par l'utilisateur) : sans nature
 * (sansNature : ni réseau ni bordure), seulement une remarque. Ajoutés une fois à une bibliothèque déjà partagée.
 */
export const TYPES_AJOUTES_V2 = [
  { abreviation: 'TN', nom: 'Terrain naturel', court: 'TN', forme: '', reseau: false, sansNature: true, ouvrage: false, modes: [], champs: ['remarque'], categorie: 'terrain', ligne: false, couleur: '#65a30d' },
  { abreviation: 'TH', nom: 'Talus haut', court: 'Talus h.', forme: 'triangle', reseau: false, sansNature: true, ouvrage: false, modes: [], champs: ['remarque'], categorie: 'terrain', ligne: true, couleur: '#a16207' },
  { abreviation: 'TB', nom: 'Talus bas', court: 'Talus b.', forme: 'triangle-bas', reseau: false, sansNature: true, ouvrage: false, modes: [], champs: ['remarque'], categorie: 'terrain', ligne: true, couleur: '#ca8a04' },
  { abreviation: 'BAT', nom: 'Angle de bâtiment', court: 'Bât.', forme: 'carre', reseau: false, sansNature: true, ouvrage: false, modes: [], champs: ['remarque'], categorie: 'batiments', ligne: false, couleur: '#7c2d12' },
  { abreviation: 'MUR', nom: 'Mur', court: 'Mur', forme: 'carre-vide', reseau: false, sansNature: true, ouvrage: false, modes: [], champs: ['remarque'], categorie: 'batiments', ligne: true, couleur: '#57534e' },
  { abreviation: 'CLO', nom: 'Clôture', court: 'Clôt.', forme: 'croix-45', reseau: false, sansNature: true, ouvrage: false, modes: [], champs: ['remarque'], categorie: 'batiments', ligne: true, couleur: '#0f766e' },
  { abreviation: 'ARB', nom: 'Arbre', court: 'Arbre', forme: 'etoile', reseau: false, sansNature: true, ouvrage: false, modes: [], champs: ['remarque'], categorie: 'vegetation', ligne: false, couleur: '#15803d' },
];
LIBELLES_CHANTIER_DEPART.splice(1, 0, ...TYPES_AJOUTES_V2.slice(0, 1));
LIBELLES_CHANTIER_DEPART.push(...TYPES_AJOUTES_V2.slice(1));

/**
 * Couleur des points selon la nature (demande du 09.11 : la forme vient du libellé, la couleur de la nature).
 * Réseaux : mêmes couleurs que le Recollement (EU rouge, EC bleu, Gaz jaune, Elec orange, CAD rose, Swisscom vert) ;
 * ESP, Éclairage et les bordures : propositions, modifiables en Expert (bibliothèque du chantier).
 */
export const COULEURS_NATURES_DEPART = {
  EU: '#dc2626', EC: '#2563eb', ESP: '#7c3aed', Swisscom: '#16a34a', Gaz: '#ca8a04', Elec: '#ea580c', CAD: '#db2777', 'Éclairage': '#92400e', Autre: '#6b7280',
  Haute: '#475569', Basse: '#94a3b8', Bordurette: '#a16207', Caniveau: '#0891b2', Volige: '#78350f',
};

/** Couleur d'une nature (celle de la liste donnée, sinon celle de départ, sinon gris). */
export function couleurDeNature(nature, couleurs = {}) {
  return couleurs[nature] || COULEURS_NATURES_DEPART[nature] || '#6b7280';
}

/** Vrai si le libellé est un tuyau (le Ø extérieur donne le fil d'eau quand on lève le dessus). */
const estTuyau = (libelle) => libelle.modes?.[0] === 'dessus';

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
  const attributs = { libelle: libelle.abreviation, libelleNom: libelle.nom ?? '', nature: sansNature ? '' : saisie.nature || '' };
  if (!attributs.nature && !sansNature) return { erreur: 'choisis la nature' };
  const mode = libelle.modes?.length ? (libelle.modes.includes(saisie.mode) ? saisie.mode : libelle.modes[0]) : '';
  if (mode) attributs.mode = mode;
  if (libelle.ouvrage) attributs.forme = saisie.forme === 'rect' ? 'rect' : 'ronde';
  if (libelle.champs.includes('diametre')) {
    const d = nombre(saisie.diametre);
    if (d.faux || (d.n !== undefined && d.n <= 0)) return { erreur: 'le Ø doit être un nombre de mm plus grand que 0' };
    if (d.vide && estTuyau(libelle) && mode === 'dessus') return { erreur: 'le Ø est obligatoire pour lever le dessus du tuyau' };
    if (!d.vide) attributs.diametre = d.n;
  }
  // Câble / fourreau : gaine « Ø int. / Ø ext. » (le Ø extérieur donne le fil d'eau) et nombre.
  if (libelle.champs.includes('gaine')) {
    const [int, ext] = String(saisie.gaine ?? '').split('/').map((t) => Number(t));
    if (Number.isFinite(int) && Number.isFinite(ext) && ext > 0) {
      attributs.diametreInterieur = int;
      attributs.diametre = ext;
    } else if (estTuyau(libelle) && mode === 'dessus') return { erreur: 'la gaine (Ø) est obligatoire pour lever le dessus' };
  }
  if (libelle.champs.includes('nombre')) {
    const n = Math.round(Number(saisie.nombre));
    if (Number.isFinite(n) && n >= 1) attributs.nombre = n;
  }
  if (libelle.champs.includes('profondeur') && mode === 'tampon') {
    const p = nombre(saisie.profondeur);
    if (p.faux || (p.n !== undefined && p.n < 0)) return { erreur: 'la profondeur doit être un nombre de mètres (0 ou plus)' };
    if (!p.vide) attributs.profondeur = p.n;
  }
  if (libelle.champs.includes('materiau') && String(saisie.materiau ?? '').trim()) attributs.materiau = String(saisie.materiau).trim();
  if (libelle.champs.includes('remarque') && String(saisie.remarque ?? '').trim()) attributs.remarque = String(saisie.remarque).trim();
  return { attributs };
}

/**
 * Altitude gardée pour un point levé à l'altitude « levee » avec ces attributs (voir lireAttributsChantier) :
 * { altitude (celle gardée), altitudeLevee (celle touchée par le GNSS), filEau (ou null), radier (ou null) }.
 * Tuyau levé sur le dessus : fil d'eau = dessus − Ø. Ouvrage levé au tampon avec profondeur : radier =
 * tampon − profondeur. Sinon l'altitude levée est gardée telle quelle (mode « fe » : c'est le fil d'eau).
 */
export function altitudesDuPoint(levee, attributs) {
  if (levee == null) return { altitude: null, altitudeLevee: null, filEau: null, radier: null };
  if (attributs.mode === 'dessus' && attributs.diametre != null) {
    const filEau = filDEauDepuisDessus(levee, attributs.diametre);
    return { altitude: filEau, altitudeLevee: levee, filEau, radier: null };
  }
  if (attributs.mode === 'tampon' && attributs.profondeur != null) {
    // 0.377.0 (demande du 30.11) : le Z du point reste le tampon levé ; le radier est gardé à côté.
    const radier = levee - attributs.profondeur;
    return { altitude: levee, altitudeLevee: levee, filEau: null, radier };
  }
  return { altitude: levee, altitudeLevee: levee, filEau: attributs.mode === 'fe' ? levee : null, radier: null };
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

/** Texte court écrit à côté d'un point sur le plan et dans le DXF : « Ø300 · FE 432.150 », « Prof. 2.40 · Radier 429.800 ». */
export function texteDuPoint(attributs, altitudes = {}) {
  const parties = [];
  if (attributs.diametre != null) parties.push(`Ø${attributs.diametre}${attributs.nombre > 1 ? ` ×${attributs.nombre}` : ''}`);
  else if (attributs.nombre > 1) parties.push(`×${attributs.nombre}`);
  if (attributs.profondeur != null) parties.push(`Prof. ${attributs.profondeur.toFixed(2)}`);
  if (altitudes.filEau != null) parties.push(`FE ${altitudes.filEau.toFixed(3)}`);
  if (altitudes.radier != null) parties.push(`Radier ${altitudes.radier.toFixed(3)}`);
  return parties.join(' · ');
}

/** Nom d'un calque DXF : CHANT_TUYAU_EU (sans accents ni espaces). */
export function calqueChantier(libelleNom, nature) {
  const net = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').toUpperCase();
  return ['CHANT', net(libelleNom), net(nature)].filter(Boolean).join('_');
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
  const libelle = libelleDe(saisie.libelle ?? point.chantier.libelle);
  const lu = lireAttributsChantier(libelle, { ...point.chantier, ...saisie, forme: point.chantier.forme === 'rect' ? 'rect' : saisie.forme ?? point.chantier.forme });
  if (lu.erreur) return { erreur: lu.erreur };
  const alt = altitudesDuPoint(levee, lu.attributs);
  const chantier = { ...lu.attributs, altitudeLevee: alt.altitudeLevee, filEau: alt.filEau, radier: alt.radier };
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
  ['leveSur', 'Tampon / fil d\'eau'],
  ['diametre', 'Diamètre (mm)'],
  ['profondeur', 'Profondeur (m)'],
  ['materiau', 'Matériau'],
  ['nombre', 'Nombre'],
  ['remarque', 'Remarque'],
];

// Couleur de départ d'un nouveau type, d'après sa catégorie (modifiable ensuite dans la bibliothèque).
const COULEURS_CATEGORIES = { terrain: '#65a30d', reseau: '#2563eb', routes: '#475569', batiments: '#7c2d12', vegetation: '#15803d', divers: '#1f2937' };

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
export function creerTypeChantier({ nom, abreviation = '', categorie = 'divers', ligne = false, cases = [] }, prises = []) {
  const n = String(nom ?? '').trim();
  if (!n) return { erreur: 'écris le nom du type' };
  const a = String(abreviation ?? '').replace(/[-\s]/g, '').trim().toUpperCase() || abreviationDuNom(n, prises);
  if (!a) return { erreur: 'écris une abréviation (lettres ou chiffres)' };
  if (prises.some((p) => String(p).toUpperCase() === a)) return { erreur: `l'abréviation ${a} est déjà prise` };
  const cat = CATEGORIES_CHANTIER.some(([c]) => c === categorie) ? categorie : 'divers';
  const coche = new Set(cases);
  const type = {
    abreviation: a,
    nom: n,
    court: n.length > 9 ? `${n.slice(0, 8)}.` : n,
    forme: '',
    reseau: cat === 'reseau',
    ouvrage: coche.has('forme'),
    modes: coche.has('leveSur') ? ['tampon', 'fe'] : [],
    champs: ['diametre', 'profondeur', 'materiau', 'nombre', 'remarque'].filter((c) => coche.has(c)),
    categorie: cat,
    ligne: Boolean(ligne),
    couleur: COULEURS_CATEGORIES[cat] ?? '#6b7280',
  };
  if (!coche.has('nature')) type.sansNature = true;
  return { type };
}
