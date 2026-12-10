// Nouvelle fenêtre « Exporter » (0.403.0, demande n° 39 du 02.12, décisions d20 et d22 de l'Atelier) :
// 1) le format, 2) « Quoi ? » = une liste par catégories à cocher (tout dans UN SEUL fichier), 3) les réglages du format.
// Ici : les formats, les catégories, ce qui est possible dans chaque format (sinon grisé avec la raison), le nom du
// fichier et le choix retenu par projet (sur l'appareil). Pas d'écran ici (voir module.js).

// [clé, titre de la tuile, petit texte, mode minimum ('' = tous les modes)]. CSV et TXT partagent une tuile.
export const FORMATS_EXPORT = [
  ['pdf', 'PDF', 'plan, tableaux', ''],
  ['dxf', 'DXF', 'dessin AutoCAD', 'intermediaire'],
  ['csv', 'CSV / TXT', 'tableaux', ''],
  ['png', 'Image', 'PNG', ''],
  ['photos', 'Photos', 'ZIP : photos des points', 'intermediaire'], // 0.498.0 (demande n° 171)
  ['landxml', 'LandXML', 'surfaces', 'expert'],
  ['paquet', 'Paquet', 'cadastre · swisstopo', 'expert'],
  ['projet', 'Projet', '.topo.json', 'expert'],
  ['transfert', 'Transférer', 'vers un autre projet', 'expert'], // 0.430.0 (demande n° 98)
];
/** Formats qui ont une liste « Quoi ? » (Paquet et Projet ont leur propre panneau). */
export const FORMATS_AVEC_LISTE = ['pdf', 'dxf', 'csv', 'txt', 'png', 'photos', 'landxml', 'transfert'];

/** Titre d'un format (TXT : « TXT », sinon le titre de sa tuile). */
export const titreFormat = (format) => (format === 'txt' ? 'TXT' : format === 'csv' ? 'CSV' : format === 'png' ? 'image' : format === 'photos' ? 'photos' : FORMATS_EXPORT.find(([c]) => c === format)?.[1] ?? format);

/**
 * Catégories, dans l'ordre de la liste. formats : { format: mode minimum } (absent = impossible dans ce format) ;
 * mot : pour le nom du fichier. Un élément peut encore se limiter (element.formats : liste de formats ; element.niveau ;
 * element.raison : impossible ici, avec cette raison).
 */
export const CATEGORIES_EXPORT = [
  { cle: 'fond', titre: 'Fond du plan', niveau: 'intermediaire', mot: 'plan', formats: { pdf: '', dxf: '' } },
  // 0.409.0 (demande n° 57, Essai 33) : les plans calés (appli Calage) ont leur catégorie, à part des plans du fond.
  { cle: 'cales', titre: 'Plans calés', niveau: 'intermediaire', mot: 'plan-cale', formats: { pdf: '', dxf: '' } },
  { cle: 'listes', titre: 'Listes de points', niveau: 'intermediaire', mot: 'points', formats: { pdf: '', dxf: '', csv: '', txt: '', photos: '' } },
  { cle: 'volumes', titre: 'Volumes et surfaces', niveau: 'intermediaire', mot: 'volumes', formats: { pdf: '', dxf: '', csv: 'expert', landxml: 'expert' } },
  // 0.405.0 (étape 3) : mesures de Calculs (longueurs, aires), réseaux, métré.
  { cle: 'longueurs', titre: 'Mesures (longueurs, aires)', niveau: 'intermediaire', mot: 'mesures', formats: { pdf: '', dxf: '', csv: 'expert' } },
  { cle: 'dessins', titre: 'Dessins', niveau: 'intermediaire', mot: 'dessins', formats: { pdf: '', dxf: '', csv: '', txt: '' } },
  { cle: 'controles', titre: 'Contrôles', niveau: '', mot: 'controles', formats: { pdf: '', csv: '', photos: '' } },
  { cle: 'implantations', titre: 'Implantations', niveau: 'expert', mot: 'implantations', formats: { csv: '' } },
  { cle: 'reseaux', titre: 'Réseaux', niveau: 'expert', mot: 'reseaux', formats: { dxf: '', csv: '' } },
  { cle: 'metre', titre: 'Métré', niveau: 'intermediaire', mot: 'metre', formats: { csv: '' } },
  // 0.404.0 (étape 2) : coupes aussi en DXF (dessinées à plat) et en image ; ce que montrent les applis.
  { cle: 'coupes', titre: 'Coupes', niveau: 'intermediaire', mot: 'coupes', formats: { pdf: '', dxf: '', png: '' } },
  { cle: 'mesures', titre: 'Mesures rapides', niveau: 'intermediaire', mot: 'mesure-rapide', formats: { pdf: '', dxf: '' } },
  { cle: 'vues3d', titre: 'Vues 3D', niveau: '', mot: 'vue-3d', formats: { pdf: '', dxf: '', png: '' } },
  { cle: 'chantier', titre: 'Plans de chantier', niveau: 'expert', mot: 'plan-chantier', formats: { pdf: '', dxf: '' } },
];

const NOMS_MODES = { intermediaire: 'Intermédiaire', expert: 'Expert' };

/**
 * Où en est un élément (ou une catégorie si element est null) pour ce format et ce mode.
 * aAcces(niveau) : vrai si le mode de l'appareil y donne accès. Renvoie { visible, possible, raison }.
 * Invisible = mode trop bas pour la catégorie (ou l'élément) ; impossible = grisé avec la raison.
 */
export function etatExport(categorie, element, format, aAcces) {
  const ok = (niveau) => !niveau || aAcces(niveau);
  if (!ok(categorie.niveau) || (element && !ok(element.niveau))) return { visible: false, possible: false, raison: '' };
  // 0.430.0 (demande n° 98) : Transférer copie les données dans un autre projet : tout part, sauf les fonds swisstopo
  // (photo, cadastre, numéros : pas des données du projet).
  if (format === 'transfert') {
    if (element?.transfert === false || /^fond:/.test(element?.id ?? '')) return { visible: true, possible: false, raison: 'pas une donnée du projet' };
    return { visible: true, possible: true, raison: '' };
  }
  const titre = titreFormat(format);
  if (!(format in categorie.formats)) return { visible: true, possible: false, raison: `pas en ${titre}` };
  if (!ok(categorie.formats[format])) return { visible: true, possible: false, raison: `${titre} : mode ${NOMS_MODES[categorie.formats[format]]}` };
  if (element?.formats && !element.formats.includes(format)) return { visible: true, possible: false, raison: `pas en ${titre}` };
  // 0.404.0 : un élément qui ne peut sortir que depuis son appli (ex. un plan de chantier) dit où aller.
  if (element?.raison) return { visible: true, possible: false, raison: element.raison };
  return { visible: true, possible: true, raison: '' };
}

/**
 * Ids cochés ET possibles dans ce format. categories : [{ ...catégorie, elements: [{ id, defaut, formats?, niveau? }] }] ;
 * coches : { id: vrai / faux } (cases touchées, retenues), sinon element.defaut.
 */
export function selectionPossible(categories, coches, format, aAcces) {
  const ids = new Set();
  for (const c of categories) {
    for (const e of c.elements) {
      if (!etatExport(c, e, format, aAcces).possible) continue;
      if (coches[e.id] ?? e.defaut) ids.add(e.id);
    }
  }
  return ids;
}

/** Mot du nom de fichier d'après les catégories qui ont quelque chose de coché (« points-volumes »), 3 au plus, sinon « export ». */
export function contenuDuNom(categories, selection) {
  const mots = [...new Set(categories.filter((c) => c.elements.some((e) => selection.has(e.id))).map((c) => c.mot))];
  if (mots.length === 0 || mots.length > 3) return 'export';
  return mots.join('-');
}

// Choix retenu par projet (décision du 02.12), sur l'appareil : { [idProjet]: { format, coches, le } }. 30 projets au plus.
const CLE_CHOIX = 'topo-export-choix';
const MAX_PROJETS = 30;

/** Le choix retenu pour ce projet : { format, coches } ({ format: null, coches: {} } si rien). */
export function lireChoixExport(idProjet, stockage = globalThis.localStorage) {
  try {
    const tout = JSON.parse(stockage?.getItem(CLE_CHOIX) ?? '{}') ?? {};
    const choix = tout[idProjet];
    return { format: typeof choix?.format === 'string' ? choix.format : null, coches: choix?.coches && typeof choix.coches === 'object' ? choix.coches : {} };
  } catch {
    return { format: null, coches: {} };
  }
}

/** Retient le choix de ce projet (les plus anciens projets sont oubliés au-delà de 30). */
export function retenirChoixExport(idProjet, { format, coches }, stockage = globalThis.localStorage) {
  if (!idProjet) return;
  try {
    const tout = JSON.parse(stockage?.getItem(CLE_CHOIX) ?? '{}') ?? {};
    tout[idProjet] = { format, coches, le: Date.now() };
    const ids = Object.keys(tout).sort((a, b) => (tout[b].le ?? 0) - (tout[a].le ?? 0));
    for (const id of ids.slice(MAX_PROJETS)) delete tout[id];
    stockage?.setItem(CLE_CHOIX, JSON.stringify(tout));
  } catch {
    // mémoire indisponible : le choix repartira de « comme le plan »
  }
}
