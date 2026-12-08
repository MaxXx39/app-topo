// Fichier entreprise (0.406.0, demande n° 42, décisions d21 et d23) : ce qui est propre à une entreprise sort du code et va
// dans un fichier qu'on importe une fois (Réglages › Entreprise, Expert + code de sécurité), partagé par Drive avec les listes.
// - identité : nom ; adresse détaillée (0.407.0, retour de l'Essai 35) : rue, NPA et ville, téléphone, mail, site web ;
// - logos : [{ id, nom, image (data:…) }] et le logo par défaut (cartouches des PDF, bâche en 3D) ; seulement ceux du fichier ;
// - couleurs : bandeau de titre des PDF, engins et camions (3D), engins et cabines (plan), bennes (plan), bande des toupies (3D) ;
// - sous-dossiers de départ (proposés tant que la liste partagée des sous-dossiers est vide).
// Sans fichier, l'appli est neutre (aucun logo, engins gris). Le fichier Perrin (outils-dev/fichier-entreprise-perrin.mjs)
// remet les couleurs et les logos Perrin, Natalini, Ronchi (ids « perrin », « natalini », « ronchi » : les anciens plans les
// retrouvent).

/** Couleurs sans fichier entreprise : gris (engins), bandeau gris clair. */
export const COULEURS_NEUTRES = { pdf: '#cbd5e1', engins: '#9aa1a8', jaune: '#a9afb5', orange: '#8b9299' };
/** Couleurs d'avant le fichier entreprise (Perrin) : ce sont aussi les couleurs dessinées dans la bibliothèque des blocs. */
export const COULEURS_PERRIN = { pdf: '#f5c518', engins: '#f4b000', jaune: '#f5c518', orange: '#f2a20c' };
/** Couleurs réglables, dans l'ordre de la fenêtre : [clé, titre]. */
export const CHAMPS_COULEURS = [
  ['pdf', 'Bandeau de titre des PDF'],
  ['engins', 'Engins et camions (3D)'],
  ['jaune', 'Engins et cabines (plan)'],
  ['orange', 'Bennes (plan)'],
  // 0.472.0 (n° 148) : plus de « Bande des toupies » : les toupies restent blanches à bande bleue.
];
/** Nature du fichier .json (pour reconnaître un fichier entreprise à l'import). */
export const TYPE_FICHIER = 'topo-entreprise';
/** Champs de l'adresse (0.407.0), dans l'ordre de la fenêtre : [clé, titre, type du champ]. */
export const CHAMPS_ADRESSE = [
  ['rue', 'Rue et n°', 'text'],
  ['npaVille', 'NPA et ville', 'text'],
  ['telephone', 'Téléphone', 'tel'],
  ['mail', 'Mail', 'email'],
  ['site', 'Site web', 'url'],
];
/** Parties des listes partagées copiées dans le fichier entreprise (le reste reste propre à chaque compte). */
export const LISTES_DU_FICHIER = ['adresses', 'swipos', 'utilisateurs', 'dossiers', 'sousDossiers', 'categoriesAffaires', 'typesDxf', 'libelles', 'chantier', 'gabarits', 'gabaritsMiseEnPage', 'structures'];

const estCouleur = (c) => /^#[0-9a-f]{6}$/i.test(String(c ?? ''));
const estImage = (i) => /^data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,/i.test(String(i ?? ''));

/** Entreprise remise en ordre (textes, logos lisibles sans double, couleurs valides, sinon neutres). null / rien = neutre. */
export function nettoyerEntreprise(e) {
  const x = e && typeof e === 'object' ? e : {};
  const vus = new Set();
  const logos = (Array.isArray(x.logos) ? x.logos : [])
    .filter((l) => l && typeof l === 'object' && estImage(l.image))
    .map((l, i) => ({ id: String(l.id || `logo-${i + 1}`).trim().slice(0, 40), nom: String(l.nom || `Logo ${i + 1}`).trim().slice(0, 60), image: String(l.image) }))
    .filter((l) => (vus.has(l.id) ? false : vus.add(l.id)));
  const couleurs = Object.fromEntries(CHAMPS_COULEURS.map(([c]) => [c, estCouleur(x.couleurs?.[c]) ? x.couleurs[c].toLowerCase() : COULEURS_NEUTRES[c]]));
  return {
    nom: String(x.nom ?? '').trim().slice(0, 80),
    // Avant la 0.407.0, l'adresse était un seul texte : il devient la rue (1re ligne) et le NPA / ville (2e ligne).
    adresse: Object.fromEntries(CHAMPS_ADRESSE.map(([c], i) => {
      const ancien = typeof x.adresse === 'string' ? x.adresse.split('\n').map((t) => t.trim()) : null;
      const v = ancien ? (i < 2 ? ancien[i] : '') : x.adresse?.[c];
      return [c, String(v ?? '').trim().slice(0, 120)];
    })),
    logos,
    logoDefaut: logos.some((l) => l.id === x.logoDefaut) ? x.logoDefaut : logos[0]?.id ?? null,
    couleurs,
    // Sous-dossiers de départ de l'entreprise (quand la liste partagée des sous-dossiers est vide), noms.
    sousDossiers: (Array.isArray(x.sousDossiers) ? x.sousDossiers : []).map((n) => String(n).trim().slice(0, 40)).filter(Boolean).slice(0, 60),
  };
}

/** Lignes de l'adresse à écrire (vides retirées) : ['Rue 1', '1260 Nyon', 'Tél. 022 …', 'mail', 'site']. */
export function lignesAdresse(e = actuelle) {
  const a = e?.adresse ?? {};
  return [a.rue, a.npaVille, a.telephone ? `Tél. ${a.telephone}` : '', a.mail, a.site].filter(Boolean);
}

/** Vrai si l'entreprise est définie (un nom ou un logo) ; faux = appli neutre. */
export const aUneEntreprise = (e) => Boolean(e && (e.nom || e.logos?.length));

// ---- Entreprise de cet appareil (mise à jour par reglages/entreprise-appareil.js à chaque changement des listes partagées).
let actuelle = nettoyerEntreprise(null);
/** Change l'entreprise utilisée par l'appli (null = neutre). */
export function definirEntreprise(e) {
  const avant = actuelle;
  actuelle = nettoyerEntreprise(e);
  // Mêmes couleurs : même objet (les symboles déjà mis en couleur ne sont pas refaits).
  if (JSON.stringify(avant.couleurs) === JSON.stringify(actuelle.couleurs)) actuelle.couleurs = avant.couleurs;
  return actuelle;
}
/** Entreprise utilisée par l'appli. */
export const entreprise = () => actuelle;
/** Couleurs utilisées par l'appli. */
export const couleursEntreprise = () => actuelle.couleurs;
/** Image (data:…) d'un logo de l'entreprise par son id ; 'defaut' = le logo par défaut ; null s'il n'existe pas. */
export function imageLogo(id, e = actuelle) {
  const cle = id === 'defaut' ? e.logoDefaut : id;
  return e.logos.find((l) => l.id === cle)?.image ?? null;
}

// ---- Fichier .json de l'entreprise (Exporter / Importer).

/** Contenu du fichier : { type, version, exporteLe, entreprise, listes } (listes : seulement LISTES_DU_FICHIER présentes). */
export function fichierEntreprise(e, listes = {}, maintenant = new Date()) {
  const choisies = Object.fromEntries(LISTES_DU_FICHIER.filter((p) => listes?.[p] !== undefined).map((p) => [p, listes[p]]));
  return { type: TYPE_FICHIER, version: 1, exporteLe: maintenant.toISOString(), entreprise: nettoyerEntreprise(e), listes: choisies };
}

/**
 * Lit un fichier entreprise (texte JSON). Renvoie { entreprise, listes } ou lève une erreur compréhensible.
 */
export function lireFichierEntreprise(texte) {
  let d;
  try {
    d = JSON.parse(String(texte));
  } catch {
    throw new Error('Ce fichier n\'est pas un fichier entreprise (JSON illisible).');
  }
  if (d?.type !== TYPE_FICHIER || !d.entreprise) throw new Error('Ce fichier n\'est pas un fichier entreprise de Topo.');
  const listes = Object.fromEntries(LISTES_DU_FICHIER.filter((p) => d.listes?.[p] !== undefined).map((p) => [p, d.listes[p]]));
  return { entreprise: nettoyerEntreprise(d.entreprise), listes };
}

// ---- Couleurs des blocs de Plans de chantier : les jaunes et orange Perrin dessinés dans la bibliothèque prennent les
// couleurs de l'entreprise (seulement les catégories Véhicules et Engins, et les bennes ; grues, signaux et clôtures gardent les leurs).

const versTsl = (hex) => {
  const n = parseInt(hex.slice(1), 16), r = ((n >> 16) & 255) / 255, v = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, v, b), min = Math.min(r, v, b), l = (max + min) / 2, d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((v - b) / d + (v < b ? 6 : 0)) * 60 : max === v ? ((b - r) / d + 2) * 60 : ((r - v) / d + 4) * 60;
  return { h, s, l };
};
const depuisTsl = ({ h, s, l }) => {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, v, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return `#${[r, v, b].map((t) => Math.round(Math.min(1, Math.max(0, t + m)) * 255).toString(16).padStart(2, '0')).join('')}`;
};

// Couleur dessinée → couleur de l'entreprise qui la remplace (les jaunes clairs gardent leur écart de clarté).
const SOURCES = { '#f5c518': 'jaune', '#f3cd6b': 'jaune', '#f6dc7a': 'jaune', '#f2a20c': 'orange' };

/** Nouvelle couleur d'une couleur dessinée (hex), d'après les couleurs de l'entreprise ; la même si elle n'est pas concernée. */
export function couleurDuBloc(hex, couleurs = actuelle.couleurs) {
  const k = String(hex ?? '').toLowerCase();
  const cle = SOURCES[k];
  if (!cle) return hex;
  const cible = couleurs[cle];
  if (!estCouleur(cible) || cible.toLowerCase() === COULEURS_PERRIN[cle]) return hex; // couleurs Perrin : rien ne change
  const ref = versTsl(COULEURS_PERRIN[cle]), t = versTsl(cible.toLowerCase());
  return depuisTsl({ h: t.h, s: t.s, l: Math.min(0.95, Math.max(0.05, t.l + (versTsl(k).l - ref.l))) });
}

/** Symboles de la bibliothèque avec les couleurs de l'entreprise (Véhicules, Engins et les bennes seulement). */
export function symbolesAuxCouleurs(symboles, couleurs = actuelle.couleurs) {
  return (symboles ?? []).map((s) => (['Véhicules', 'Engins'].includes(s.categorie) || /^benne/i.test(s.nom ?? '')
    ? { ...s, primitives: (s.primitives ?? []).map((p) => (SOURCES[String(p.k ?? '').toLowerCase()] ? { ...p, k: couleurDuBloc(p.k, couleurs) } : p)) }
    : s));
}
