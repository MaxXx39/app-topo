// Applications de l'appli (0.156.0, demande du 08.11) : la barre du bas à 7 boutons est remplacée
// par un seul bouton « application | sous-application » en bas à gauche ; un toucher sur l'application
// ouvre la page « Applications » (bandeau du projet, puis une tuile par application).
// Ici : la liste des applications (nom, couleur, icône) et les favoris de la roue (appui long),
// retenus par tablette (clé « topo-favoris-applis »). Rien ici ne touche l'écran : tout est testé.

// Une application : cle, titre, couleur (fond du bouton), texte (couleur du texte sur ce fond),
// icone (tracé SVG 24 × 24), niveau ('intermediaire' / 'expert' : mode minimum), apk (vrai : seulement
// dans l'appli Android, avec un récepteur), site (vrai : aussi sur le site), titreSite (nom sur le site),
// siteSeulement (vrai : jamais dans l'APK Android ; oui sur le site, dans Topo Bureau (0.277.0) et dans Topo Tablette Windows (0.320.14, demande du 25.11 : souris sur la CC180)).
// 0.159.0 : Réglages n'est plus une application (bouton à part en bas de la page Applications).
export const APPLIS = [
  {
    cle: 'lever',
    titre: 'Lever',
    titreSite: 'Édition Lever',
    couleur: '#eab308',
    texte: '#ffffff',
    site: true,
    icone: '<path d="M12 3v6M12 15v6M3 12h6M15 12h6" /><circle cx="12" cy="12" r="2.5" />',
  },
  {
    // Stock (0.492.0, n° 160, dès Intermédiaire) : le levé d'un stock (contour, lignes, points) sorti de Lever ; même écran.
    cle: 'stock',
    titre: 'Stock',
    couleur: '#9a3412',
    texte: '#ffffff',
    site: true,
    niveau: 'intermediaire',
    icone: '<path d="M2 19h20L15 7l-3 4-2-3z" /><path d="M8 19l3-5 2 2" />',
  },
  {
    cle: 'implanter',
    titre: 'Implanter',
    couleur: '#0d9488',
    texte: '#ffffff',
    apk: true,
    icone: '<circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /><path d="M12 1v4M12 19v4M1 12h4M19 12h4" />',
  },
  {
    // Mesure rapide (0.158.0, dès Intermédiaire) : points touchés sur le plan ou pris au GNSS.
    cle: 'mesure',
    titre: 'Mesure rapide',
    court: 'Mesure',
    couleur: '#7c3aed',
    texte: '#ffffff',
    site: true,
    niveau: 'intermediaire',
    icone: '<path d="M3 17 17 3l4 4L7 21z" /><path d="m7 13 2 2M10 10l2 2M13 7l2 2" />',
  },
  {
    // Annotation (0.177.0, dès Intermédiaire) : points avec remarques et photos (loupe, récepteur ou GPS tablette).
    cle: 'annotation',
    titre: 'Annotation',
    court: 'Annot.',
    couleur: '#7c4a1e',
    texte: '#ffffff',
    site: true,
    niveau: 'intermediaire',
    icone: '<path d="M4 4h16v12H9l-5 4z" /><path d="M8 9h8M8 12h5" />',
  },
  {
    cle: 'controle',
    titre: 'Contrôle',
    couleur: '#9b2c3a',
    texte: '#ffffff',
    site: true,
    niveauSite: 'intermediaire',
    icone: '<path d="m5 12 5 5 9-10" />',
  },
  {
    cle: 'guidage',
    titre: 'Guidage',
    couleur: '#1d4ed8',
    texte: '#ffffff',
    apk: true,
    niveau: 'expert',
    icone: '<path d="M12 4v16M6 10l6-6 6 6M6 14l6 6 6-6" />',
  },
  {
    // Réseaux (0.235.0, Expert, test) : canalisations (polyligne avec fil d'eau), coupes et tranchées.
    cle: 'reseaux',
    titre: 'Réseaux',
    couleur: '#5b7f12',
    texte: '#ffffff',
    site: true,
    niveau: 'expert',
    icone: '<path d="M3 9h18M3 15h18" /><path d="M7 9v6M17 9v6" />',
  },
  {
    // Test laser (0.269.0, Expert, essai) : GNSS + laser D510 sur la canne, point visé par le cap ou par 2 stations.
    cle: 'laser',
    titre: 'Test laser',
    court: 'Laser',
    couleur: '#262626',
    texte: '#ffffff',
    apk: true,
    niveau: 'expert',
    icone: '<path d="M4 20V8" /><circle cx="4" cy="6" r="2" /><path d="M7 9l13-4" stroke-dasharray="2 2" /><circle cx="20" cy="5" r="1.5" />',
  },
  {
    // Matériel (0.274.0, Expert) : parc de l'entreprise, chantiers, planning (page à part, sans plan).
    // 0.435.0 (n° 106) : aussi dans Topo Android et sur téléphone (plus « site seulement »).
    cle: 'materiel',
    titre: 'Matériel',
    couleur: '#15803d',
    texte: '#ffffff',
    site: true,
    niveau: 'expert',
    icone: '<rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18" />',
  },
  {
    // Calage de plans (0.278.0, Expert) : caler un plan reçu sur un plan du projet. Site et Topo Bureau : tout le module ;
    // APK Android (0.285.0) : version simple sur place, calage sur les points du projet (calage/appli.js `simple`) ;
    // Topo Tablette : version complète depuis la 0.308.0 (DWG par ODA s'il est installé).
    cle: 'calage',
    titre: 'Calage de plans',
    court: 'Calage',
    couleur: '#4338ca',
    texte: '#ffffff',
    site: true,
    niveau: 'intermediaire', // 0.385.0 : Intermédiaire = version simple (points / canne) ; Expert = tout le module
    icone: '<rect x="3" y="3" width="10" height="10" /><path d="M11 21l10-4-4-10" /><path d="M13 13l4 4" stroke-dasharray="2 2" />',
  },
  {
    // Comparer des PDF (0.282.0, Expert, site et Topo Bureau) : deux indices d'un plan PDF, modifications, rapport.
    cle: 'comparer',
    titre: 'Comparer des PDF',
    court: 'Comparer',
    couleur: '#0369a1',
    texte: '#ffffff',
    site: true,
    siteSeulement: true,
    niveau: 'expert',
    icone: '<rect x="3" y="4" width="11" height="15" rx="1" /><rect x="10" y="6" width="11" height="15" rx="1" /><path d="M13 11h5M13 15h3" />',
  },
  {
    // Plans de chantier (0.286.0, Expert, site et Topo Bureau) : installation de chantier, phasage, circulation.
    cle: 'plans-chantier',
    titre: 'Plans de chantier',
    court: 'Chantier',
    couleur: '#ea580c',
    texte: '#ffffff',
    site: true,
    siteSeulement: true,
    niveau: 'expert',
    icone: '<path d="M3 20h18M5 20V9l7-5 7 5v11" /><path d="M9 20v-6h6v6" />',
  },
  {
    // 0.300.0 (décisions du 24.11) : surfaces 3D dessinées (altitudes, pentes, ruptures, talus avec berme, volumes) ;
    // remplace Calculs › Dessin.
    cle: 'plateformes',
    titre: 'Plateformes',
    court: 'Plateformes',
    couleur: '#a21caf',
    texte: '#ffffff',
    site: true,
    siteSeulement: true,
    niveau: 'expert',
    icone: '<path d="M3 16l5-9 13 2-3 9z" /><path d="M3 16l3 4h12l3-4" />',
  },
  {
    // 0.376.0 (demande du 30.11) : métré par postes (CAN), mesures tapées ou dessinées sur le plan.
    cle: 'metre',
    titre: 'Métré',
    couleur: '#0e7490',
    texte: '#ffffff',
    site: true,
    niveau: 'intermediaire',
    icone: '<path d="M4 6h16M4 12h16M4 18h10" /><path d="M18 15l3 3-3 3" />',
  },
  {
    // 0.495.0 (demande n° 152) : planning du chantier (Gantt) : chapitres, tâches, avancement, retards.
    cle: 'planning',
    titre: 'Planning chantier',
    court: 'Planning',
    couleur: '#b45309',
    texte: '#ffffff',
    site: true,
    niveau: 'intermediaire',
    icone: '<path d="M4 5v15h16" /><path d="M7 8h6M10 12h7M13 16h5" />',
  },
  {
    cle: 'calculs',
    titre: 'Calculs',
    couleur: '#db2777',
    texte: '#ffffff',
    site: true,
    niveau: 'intermediaire',
    icone: '<path d="M2 19 9 7l4 6 2-3 7 9z" />',
  },
  {
    // 0.384.0 (demande du 01.12) : calculatrice simple (+ − × ÷, %, √, x²), tous les modes.
    cle: 'calculatrice',
    titre: 'Calculatrice',
    couleur: '#a3e635',
    texte: '#1b2b36',
    site: true,
    icone: '<rect x="5" y="2" width="14" height="20" rx="2" /><path d="M8 6h8M8 11h2M14 11h2M8 15h2M14 15h2M8 19h2M14 19h2" />',
  },
  {
    cle: 'plan',
    titre: 'Plan',
    couleur: '#475569',
    texte: '#ffffff',
    site: true,
    icone: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14" />',
  },
];

// Le projet n'est pas une tuile (il a son bandeau en haut de la page Applications), mais c'est
// l'application montrée par le bouton quand on est sur la page Projet.
export const APPLI_PROJET = {
  cle: 'projet',
  titre: 'Projet',
  couleur: '#1b2b36',
  texte: '#ffffff',
  icone: '<path d="M3 7h6l2 2h10v10H3z" />',
};

/** Application d'après sa clé (projet compris), ou undefined. */
export function appliDeCle(cle) {
  return cle === 'projet' ? APPLI_PROJET : APPLIS.find((a) => a.cle === cle);
}

/**
 * Applications proposées : dans l'appli Android (avecRecepteur) toutes celles permises par le mode ;
 * sur le site, seulement celles marquées « site ». aAcces('intermediaire' | 'expert') dit si le mode le permet.
 */
export function applisDisponibles({ avecRecepteur, aAcces, dansAppli = avecRecepteur }) {
  return APPLIS.filter((a) => {
    if (a.siteSeulement && dansAppli) return false;
    if (avecRecepteur ? false : !a.site) return false;
    const niveau = avecRecepteur ? a.niveau : (a.niveauSite ?? a.niveau);
    return !niveau || aAcces(niveau);
  });
}

/**
 * Application en cours d'après l'onglet affiché (document.body.dataset.onglet) et le mode de Terrain
 * ('lever', 'controler' = Implanter, 'autocontrole' = Contrôle, 'lame' = Guidage). Le Recollement et le Métré ont été
 * supprimés en 0.212.0 ; familleLever reste pour le Levé (toujours 'leve').
 */
export function appliCourante(onglet, modeTerrain) {
  if (onglet === 'projets') return 'projet';
  if (onglet === 'plan') return 'plan';
  if (onglet === 'mesure-rapide') return 'mesure';
  if (onglet === 'annotation') return 'annotation';
  if (onglet === 'reseaux') return 'reseaux';
  if (onglet === 'test-laser') return 'laser';
  if (['volumes', 'mesures', 'dessin', 'surfaces', 'calculs'].includes(onglet)) return 'calculs';
  if (onglet === 'terrain') {
    return { controler: 'implanter', autocontrole: 'controle', lame: 'guidage', stock: 'stock' }[modeTerrain] ?? 'lever';
  }
  return 'projet';
}

// --- Favoris de la roue (appui long sur le bouton de l'application) ---

export const CLE_FAVORIS = 'topo-favoris-applis';
export const FAVORIS_DEPART = ['lever', 'implanter', 'plan'];
export const MAX_FAVORIS = 4; // 0.159.0 : 4 au plus (demande du 08.11)

/** Favoris retenus sur cet appareil (clés d'applications connues, 5 au plus), sinon ceux de départ. */
export function lireFavoris(stockage = globalThis.localStorage) {
  try {
    const lus = JSON.parse(stockage?.getItem(CLE_FAVORIS) ?? 'null');
    if (Array.isArray(lus)) return lus.filter((cle) => APPLIS.some((a) => a.cle === cle)).slice(0, MAX_FAVORIS);
  } catch {
    // Mémoire illisible : favoris de départ.
  }
  return [...FAVORIS_DEPART];
}

/** Retient les favoris sur cet appareil (rien de grave si la mémoire est indisponible). */
export function ecrireFavoris(liste, stockage = globalThis.localStorage) {
  try {
    stockage?.setItem(CLE_FAVORIS, JSON.stringify(liste));
  } catch {
    // Mémoire indisponible : les favoris ne seront pas retenus.
  }
}

/**
 * Coche / décoche une application dans les favoris. Renvoie { liste, refuse } : refuse = vrai quand
 * on voulait en ajouter une 6e (la liste ne change pas).
 */
export function basculerFavori(liste, cle) {
  if (liste.includes(cle)) return { liste: liste.filter((c) => c !== cle), refuse: false };
  if (liste.length >= MAX_FAVORIS) return { liste, refuse: true };
  return { liste: [...liste, cle], refuse: false };
}

/**
 * 0.414.0 (demande n° 71) : favoris comptés = ceux dont la tuile est montrée (appli masquée, ou absente de ce mode /
 * cet appareil : son étoile ne se voit pas, elle ne doit pas prendre une des 4 places). cles = tuiles montrées.
 */
export function favorisVisibles(liste, cles) {
  const montrees = new Set(cles);
  return liste.filter((c) => montrees.has(c));
}

// --- Ordre des tuiles (0.157.0 : appui long sur une tuile pour la déplacer), gardé par tablette ---

export const CLE_ORDRE = 'topo-ordre-applis';

/** Ordre retenu sur cet appareil (liste de clés), ou [] (ordre de départ). */
export function lireOrdre(stockage = globalThis.localStorage) {
  try {
    const lu = JSON.parse(stockage?.getItem(CLE_ORDRE) ?? 'null');
    return Array.isArray(lu) ? lu.filter((cle) => typeof cle === 'string') : [];
  } catch {
    return [];
  }
}

/** Retient l'ordre des tuiles sur cet appareil. */
export function ecrireOrdre(liste, stockage = globalThis.localStorage) {
  try {
    stockage?.setItem(CLE_ORDRE, JSON.stringify(liste));
  } catch {
    // Mémoire indisponible : l'ordre ne sera pas retenu.
  }
}

/**
 * Range les applications selon l'ordre retenu : celles de l'ordre d'abord (dans cet ordre), puis
 * les autres à la fin, dans l'ordre de départ (une application qui apparaît, par exemple en passant en Expert).
 */
export function ordonner(applis, ordre) {
  const rang = (a) => {
    const i = ordre.indexOf(a.cle);
    return i < 0 ? Infinity : i;
  };
  return applis.map((a, depart) => ({ a, depart })).sort((x, y) => rang(x.a) - rang(y.a) || x.depart - y.depart).map(({ a }) => a);
}

// --- Deux cadres de la page Applications (0.515.0, n° 184, maquette validée le 10.12) ---

/** Applications du cadre « Terrain » ; toutes les autres vont dans « Bureau ». */
export const APPLIS_TERRAIN = ['lever', 'implanter', 'stock', 'annotation'];

/**
 * Range les applications (déjà dans l'ordre de l'utilisateur) en deux cadres : [{ cle, titre, applis }].
 * Un cadre vide n'est pas rendu.
 */
export function groupesApplis(applis) {
  const terrain = applis.filter((a) => APPLIS_TERRAIN.includes(a.cle));
  const bureau = applis.filter((a) => !APPLIS_TERRAIN.includes(a.cle));
  return [{ cle: 'terrain', titre: 'Terrain', applis: terrain }, { cle: 'bureau', titre: 'Bureau', applis: bureau }].filter((g) => g.applis.length > 0);
}

// --- Applications masquées (0.219.0 : appui long sur une tuile › Masquer), gardées par tablette ---

export const CLE_MASQUEES = 'topo-applis-masquees';

/** Clés des applications masquées sur cet appareil. */
export function lireMasquees(stockage = globalThis.localStorage) {
  try {
    const lu = JSON.parse(stockage?.getItem(CLE_MASQUEES) ?? 'null');
    return Array.isArray(lu) ? lu.filter((cle) => typeof cle === 'string') : [];
  } catch {
    return [];
  }
}

/** Retient les applications masquées sur cet appareil. */
export function ecrireMasquees(liste, stockage = globalThis.localStorage) {
  try {
    stockage?.setItem(CLE_MASQUEES, JSON.stringify(liste));
  } catch {
    // Mémoire indisponible : le masquage ne sera pas retenu.
  }
}

/** Masque (masquer = vrai) ou fait revenir une application : renvoie la nouvelle liste de clés masquées. */
export function changerMasquee(liste, cle, masquer) {
  const sans = liste.filter((c) => c !== cle);
  return masquer ? [...sans, cle] : sans;
}

/** Les applications qui ne sont pas masquées (l'ordre est gardé). */
export function sansMasquees(applis, masquees) {
  return applis.filter((a) => !masquees.includes(a.cle));
}
