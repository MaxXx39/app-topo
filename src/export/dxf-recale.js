// Export d'un plan DXF recalé (voir topo/recalage.js), pour AutoCAD et Mensura : format R12, les
// objets lus par l'appli (lignes et polylignes, arcs découpés en petits segments, cercles, textes,
// aplats, points ; blocs éclatés), avec leurs calques et leurs couleurs. Les images n'y sont pas (décision du 23.10.2026) ;
// les hachures y sont depuis la 0.378.0 (fichier R2000, seulement s'il y en a).
import { fixe3 } from '../topo/format.js';
import { couleurAci } from '../topo/dxf-plan.js';

/**
 * Texte du fichier DXF d'un plan (coordonnées rangées comme à la lecture : origine + valeurs au mm,
 * voir topo/dxf-plan.js). Les calques cachés dans l'appli sont exportés aussi.
 */
export function genererDxfPlan(plan, { hachures = false } = {}) {
  const { origine, calques = [], contenu = {} } = plan;
  // 0.378.0 (demande du 01.12) : un plan qui avait des hachures les retrouve à l'export. Le format R12 n'a pas de HATCH :
  // dans ce cas seulement, le fichier est écrit en R2000 (AC1015, avec numéros d'objets) ; sans hachure, rien ne change.
  const hachurees = hachures ? (contenu.pleins ?? []).filter((x) => x.h && x.hach) : [];
  const r2000 = hachurees.length > 0;
  let prochain = 0x30;
  const poignee = () => (prochain++).toString(16).toUpperCase();
  /** En-tête d'une entité : R12 = type + calque ; R2000 = type, numéro, sous-classes, calque. */
  const tete = (type, calque, coul, ...sousClasses) => (r2000
    ? ['0', type, '5', poignee(), '100', 'AcDbEntity', '8', calque, ...coul, ...sousClasses.flatMap((c) => ['100', c])]
    : ['0', type, '8', calque, ...coul]);
  // 0.320.1 : noms de calques sans fusion (ils étaient coupés à 31 caractères : « DXF-Nom - calque » finissaient tous pareils)
  const noms = nomsDeCalques(calques);
  const nomCalque = (c) => noms[c] ?? '0';
  const couleur = (objet) => (objet.k ? ['62', String(aciLePlusProche(objet.k))] : []);
  const e = (x) => fixe3(origine.est + x);
  const n = (y) => fixe3(origine.nord + y);
  const entites = [];
  for (const trait of contenu.traits ?? []) {
    const en3D = Array.isArray(trait.z);
    entites.push([...tete('POLYLINE', nomCalque(trait.c), couleur(trait), en3D ? 'AcDb3dPolyline' : 'AcDb2dPolyline'), '66', '1', '10', '0', '20', '0', '30', '0', '70', String((en3D ? 8 : 0) + (trait.f ? 1 : 0))]);
    for (let i = 0; i < trait.p.length; i += 2) {
      entites.push([...tete('VERTEX', nomCalque(trait.c), [], 'AcDbVertex', en3D ? 'AcDb3dPolylineVertex' : 'AcDb2dVertex'), '10', e(trait.p[i]), '20', n(trait.p[i + 1]), '30', en3D ? fixe3(trait.z[i / 2] ?? 0) : '0', '70', en3D ? '32' : '0']);
    }
    entites.push(tete('SEQEND', nomCalque(trait.c), []));
  }
  for (const plein of contenu.pleins ?? []) {
    if (plein.h) {
      // Hachure : ses contours sont déjà dans les traits ; la hachure elle-même n'est écrite qu'en R2000.
      if (r2000 && plein.hach) entites.push(hachureDxf(plein, { tete: tete('HATCH', nomCalque(plein.c), couleur(plein), 'AcDbHatch'), e, n }));
      continue;
    }
    // Rangé dans l'ordre du contour (1, 2, 4, 3) : on remet l'ordre « en Z » du DXF.
    const p = plein.p;
    const sommet = (i, code) => [String(10 + code), e(p[2 * i]), String(20 + code), n(p[2 * i + 1]), String(30 + code), '0'];
    entites.push([...tete('SOLID', nomCalque(plein.c), couleur(plein), 'AcDbTrace'), ...sommet(0, 0), ...sommet(1, 1), ...sommet(3, 2), ...sommet(2, 3)]);
  }
  for (const cercle of contenu.cercles ?? []) {
    entites.push([...tete('CIRCLE', nomCalque(cercle.c), couleur(cercle), 'AcDbCircle'), '10', e(cercle.x), '20', n(cercle.y), '30', '0', '40', cercle.r.toFixed(3)]);
  }
  for (const texte of contenu.textes ?? []) {
    const aligne = texte.ah || texte.av;
    entites.push([
      ...tete('TEXT', nomCalque(texte.c), couleur(texte), 'AcDbText'),
      '10', e(texte.x), '20', n(texte.y), '30', '0', '40', texte.h.toFixed(3), '1', texte.t, '50', (texte.a ?? 0).toFixed(2),
      ...(aligne ? ['72', String(texte.ah ?? 0), '11', e(texte.x), '21', n(texte.y), '31', '0', ...(r2000 ? ['100', 'AcDbText'] : []), '73', String(texte.av ?? 0)] : []),
    ]);
  }
  for (const point of contenu.points ?? []) {
    entites.push([...tete('POINT', nomCalque(point.c), couleur(point), 'AcDbPoint'), '10', e(point.x), '20', n(point.y), '30', fixe3(point.z ?? 0)]);
  }
  const aciCalque = (c) => String(aciLePlusProche(c.couleur));
  if (!r2000) {
    const tableCalques = calques.map((c, i) => ['0', 'LAYER', '2', noms[i], '70', '0', '62', aciCalque(c), '6', 'CONTINUOUS']);
    const lignes = [
      '0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1009', '9', '$DWGCODEPAGE', '3', 'ANSI_1252', '9', '$INSUNITS', '70', '6', '0', 'ENDSEC',
      '0', 'SECTION', '2', 'TABLES', '0', 'TABLE', '2', 'LAYER', '70', String(tableCalques.length), ...tableCalques.flat(), '0', 'ENDTAB', '0', 'ENDSEC',
      '0', 'SECTION', '2', 'ENTITIES', ...entites.flat(), '0', 'ENDSEC', '0', 'EOF',
    ];
    return `${lignes.join('\r\n')}\r\n`;
  }
  // R2000 : tables avec numéros d'objets (type de ligne CONTINUOUS, style STANDARD, calques).
  const table = (nom, lignes) => ['0', 'TABLE', '2', nom, '5', poignee(), '100', 'AcDbSymbolTable', '70', String(lignes.length), ...lignes.flat(), '0', 'ENDTAB'];
  const enregistrement = (type, sousClasse, ...paires) => ['0', type, '5', poignee(), '100', 'AcDbSymbolTableRecord', '100', sousClasse, ...paires];
  const tableCalques = [enregistrement('LAYER', 'AcDbLayerTableRecord', '2', '0', '70', '0', '62', '7', '6', 'CONTINUOUS'),
    ...calques.map((c, i) => enregistrement('LAYER', 'AcDbLayerTableRecord', '2', noms[i], '70', '0', '62', aciCalque(c), '6', 'CONTINUOUS'))];
  const lignes = [
    '0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1015', '9', '$DWGCODEPAGE', '3', 'ANSI_1252', '9', '$INSUNITS', '70', '6', '9', '$HANDSEED', '5', 'FFFFF', '0', 'ENDSEC',
    '0', 'SECTION', '2', 'TABLES',
    ...table('LTYPE', [enregistrement('LTYPE', 'AcDbLinetypeTableRecord', '2', 'CONTINUOUS', '70', '0', '3', 'Solid line', '72', '65', '73', '0', '40', '0.0')]),
    ...table('LAYER', tableCalques),
    ...table('STYLE', [enregistrement('STYLE', 'AcDbTextStyleTableRecord', '2', 'STANDARD', '70', '0', '40', '0.0', '41', '1.0', '50', '0.0', '71', '0', '42', '0.2', '3', 'txt', '4', '')]),
    '0', 'ENDSEC',
    '0', 'SECTION', '2', 'ENTITIES', ...entites.flat(), '0', 'ENDSEC', '0', 'EOF',
  ];
  return `${lignes.join('\r\n')}\r\n`;
}

/**
 * Entité HATCH (R2000) d'un « plein » avec contours (h) et réglages (hach, lus à l'import) : un chemin en polyligne par contour,
 * puis aplat ou motif (lignes du motif telles que lues). Les contours sont des polylignes sans renflement (déjà découpés).
 */
function hachureDxf(plein, { tete, e, n }) {
  const h = plein.hach;
  const lignes = [...tete, '10', '0', '20', '0', '30', '0', '210', '0', '220', '0', '230', '1',
    '2', h.plein ? 'SOLID' : h.nom, '70', h.plein ? '1' : '0', '71', '0', '91', String(plein.h.length)];
  let debut = 0;
  for (const nombre of plein.h) {
    lignes.push('92', '3', '72', '0', '73', '1', '93', String(nombre));
    for (let i = debut; i < debut + nombre; i++) lignes.push('10', e(plein.p[2 * i]), '20', n(plein.p[2 * i + 1]));
    lignes.push('97', '0');
    debut += nombre;
  }
  lignes.push('75', '0', '76', '1');
  if (!h.plein) {
    lignes.push('52', String(h.angle), '41', String(h.echelle), '77', '0', '78', String(h.motif.length));
    for (const m of h.motif) lignes.push('53', String(m.a), '43', String(m.bx), '44', String(m.by), '45', String(m.ox), '46', String(m.oy), '79', String(m.t.length), ...m.t.flatMap((t) => ['49', String(t)]));
  }
  lignes.push('47', '1', '98', '0');
  return lignes;
}

/**
 * Octets du fichier, en Windows-1252 (accents des textes lus par AutoCAD et Mensura comme dans un
 * DXF R12 ; un caractère hors de ce jeu devient « ? »).
 */
export function octetsDxf(texte) {
  const octets = new Uint8Array(texte.length);
  for (let i = 0; i < texte.length; i++) {
    const code = texte.charCodeAt(i);
    octets[i] = code <= 0xff ? code : 0x3f;
  }
  return octets;
}

/** Numéro de couleur AutoCAD (1 à 255) le plus proche d'une couleur « #rrggbb ». */
export function aciLePlusProche(hex) {
  const rvb = (h) => [1, 3, 5].map((i) => parseInt(String(h).slice(i, i + 2), 16) || 0);
  const voulu = rvb(hex);
  let meilleur = 7;
  let distance = Infinity;
  for (let numero = 1; numero <= 255; numero++) {
    const essai = rvb(couleurAci(numero));
    const d = essai.reduce((somme, v, i) => somme + (v - voulu[i]) ** 2, 0);
    if (d < distance) {
      distance = d;
      meilleur = numero;
    }
  }
  return meilleur;
}

/**
 * Noms de calques du fichier (R12 : 31 caractères au plus, sans accent ni caractère spécial). Un nom trop long garde son
 * début (8 caractères) et sa fin (22 caractères), où se trouve ce qui distingue les calques ; deux calques ne reçoivent
 * jamais le même nom (« _2 », « _3 »…). Jamais de « ~ » : AutoCAD refuse la table (0.320.15).
 */
export function nomsDeCalques(calques) {
  const pris = new Set();
  return calques.map((c) => {
    let nom = nomDeCalque(c.nom);
    if (nom.length > 31) nom = `${nom.slice(0, 8)}_${nom.slice(-22)}`;
    let essai = nom;
    for (let k = 2; pris.has(essai.toUpperCase()); k++) essai = `${nom.slice(0, 31 - `_${k}`.length)}_${k}`;
    pris.add(essai.toUpperCase());
    return essai;
  });
}

/** Nom de calque accepté par AutoCAD R12 : sans accent ni caractère spécial, en majuscules (la longueur est réglée par nomsDeCalques). */
function nomDeCalque(texte) {
  return (
    String(texte)
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9_$-]+/g, '_') || '0'
  );
}
