// Export DXF « un bloc par point » (0.528.0, n° 196, Expert) : chaque point devient un bloc AutoCAD (INSERT) nommé
// TOPO_POINT, avec des attributs (le nom du point, puis les infos cochées à l'export). Dans AutoCAD ou Mensura, un
// double-clic sur le bloc montre ses infos, et « Extraction de données » les sort en tableau.
// Les valeurs sont celles du point, jamais inventées : une info que le point n'a pas reste vide.
import { formaterNombre } from '../topo/format.js';

export const NOM_BLOC_POINT = 'TOPO_POINT';

/** Infos qu'on peut cocher : [clé, étiquette de l'attribut dans le DXF (sans accent), titre à l'écran]. */
export const INFOS_BLOC = [
  ['altitude', 'ALTITUDE', 'Altitude'],
  ['type', 'TYPE', 'Type'],
  ['nature', 'NATURE', 'Nature'],
  ['filEau', 'FE', 'Fil d\'eau'],
  ['radier', 'RADIER', 'FE chambre'], // 0.537.0 (R35) : « FE » partout
  ['diametre', 'DIAMETRE', 'Ø'],
  ['materiau', 'MATERIAU', 'Matériau'],
  ['profondeur', 'PROFONDEUR', 'Profondeur'],
  ['remarque', 'REMARQUE', 'Remarque'],
];

const nombre = (v, decimales = 3) => (typeof v === 'number' && Number.isFinite(v) ? (decimales === 3 ? formaterNombre(v) : v.toFixed(decimales)) : '');

/** Valeur d'une info pour un point, en texte ('' si le point ne l'a pas). Altitudes en m, Ø en mm, profondeur en m. */
export function valeurInfoBloc(p, cle) {
  const c = p.chantier ?? {};
  if (cle === 'altitude') return nombre(p.altitude);
  if (cle === 'type') return String(c.libelleNom || c.libelle || '');
  if (cle === 'nature') return String(c.nature ?? '');
  if (cle === 'filEau') return nombre(c.filEau);
  if (cle === 'radier') return nombre(c.radier);
  if (cle === 'diametre') return c.diametre == null ? '' : String(c.diametre);
  if (cle === 'materiau') return String(c.materiau ?? '');
  if (cle === 'profondeur') return nombre(c.profondeur, 2);
  if (cle === 'remarque') return String(c.remarque ?? (p.annotation?.remarques ?? []).join(' | '));
  return '';
}

/** Infos gardées, dans l'ordre de INFOS_BLOC (clés inconnues laissées de côté). */
const infosGardees = (cles) => INFOS_BLOC.filter(([cle]) => cles.includes(cle));

const pos = (x, y, z = 0) => ['10', x.toFixed(3), '20', y.toFixed(3), '30', z.toFixed(3)];

/** Définition du bloc (de « 0 BLOCK » à « 0 ENDBLK ») : un point à l'origine, l'attribut NOM puis un par info cochée. */
export function blocDesPoints(cles) {
  const attdef = (etiquette, question, y, hauteur) => ['0', 'ATTDEF', '8', '0', ...pos(0.2, y), '40', String(hauteur), '1', '', '3', question, '2', etiquette, '70', '0'];
  return [
    '0', 'BLOCK', '8', '0', '2', NOM_BLOC_POINT, '70', '2', ...pos(0, 0), '3', NOM_BLOC_POINT,
    '0', 'POINT', '8', '0', ...pos(0, 0),
    ...attdef('NOM', 'Nom du point', 0.2, 0.3),
    ...infosGardees(cles).flatMap(([, etiquette, titre], i) => attdef(etiquette, titre.normalize('NFD').replace(/[^\x20-\x7e]/g, ''), -0.4 - 0.4 * i, 0.25)),
    '0', 'ENDBLK', '8', '0',
  ];
}

/**
 * Un point en bloc : INSERT à la place du point (X = Est, Y = Nord, Z = altitude), puis ses attributs. Les infos qui ont
 * une valeur sont écrites l'une sous l'autre sous le nom (sans trou) ; les vides sont gardées, cachées, pour que tous
 * les blocs aient les mêmes attributs. calque : calque du bloc ; nom sur NOMS, altitude sur ALTITUDES, le reste sur INFOS.
 */
export function insertionDuPoint(p, cles, calque, couleur = []) {
  const z = p.altitude ?? 0;
  const attribut = (etiquette, valeur, dy, hauteur, calqueTexte, cache = false) => ['0', 'ATTRIB', '8', calqueTexte, ...pos(p.est + 0.2, p.nord + dy, z), '40', String(hauteur), '1', valeur, '2', etiquette, '70', cache ? '1' : '0'];
  const paires = ['0', 'INSERT', '8', calque, ...couleur, '66', '1', '2', NOM_BLOC_POINT, ...pos(p.est, p.nord, z)];
  paires.push(...attribut('NOM', String(p.nom), 0.2, 0.3, 'NOMS'));
  let rang = 0;
  for (const [cle, etiquette] of infosGardees(cles)) {
    const valeur = valeurInfoBloc(p, cle);
    const calqueTexte = cle === 'altitude' ? 'ALTITUDES' : 'INFOS';
    if (valeur === '') paires.push(...attribut(etiquette, '', -0.4, 0.25, calqueTexte, true));
    else paires.push(...attribut(etiquette, valeur, -0.4 - 0.4 * rang++, 0.25, calqueTexte));
  }
  paires.push('0', 'SEQEND', '8', calque);
  return paires;
}
