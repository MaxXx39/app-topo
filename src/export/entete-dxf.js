// En-tête commun des fichiers DXF de Topo (0.395.0, demandes du 02.12) :
//  - « DXF jamais centré à l'ouverture dans AutoCAD » : sans vue enregistrée, AutoCAD ouvre sur 0 / 0, loin des
//    coordonnées MN95 (2 600 000 / 1 200 000). On écrit donc l'étendue du dessin ($EXTMIN / $EXTMAX) et la vue
//    de départ (table VPORT « *ACTIVE ») centrée sur le dessin ;
//  - « hachures absentes dans AutoCAD » : un fichier R2000 (seul format avec de vraies hachures HATCH) doit avoir
//    la structure complète qu'AutoCAD attend (tables, blocs *Model_Space / *Paper_Space, dictionnaires) : voir r2000().
// Les fichiers sont des listes de lignes « code, valeur » (texte), comme dans le reste des exports.

const f = (v) => (Number.isFinite(v) ? v.toFixed(3) : '0.000');

/**
 * Bornes { estMin, nordMin, estMax, nordMax } des points d'une liste de paires DXF (codes 10 / 20, et 11 / 21) :
 * l'étendue du dessin. null s'il n'y a aucun point.
 */
export function bornesDesPaires(paires) {
  let estMin = Infinity;
  let nordMin = Infinity;
  let estMax = -Infinity;
  let nordMax = -Infinity;
  let x = null;
  for (let i = 0; i + 1 < paires.length; i += 2) {
    const code = String(paires[i]).trim();
    if (code === '10' || code === '11') x = Number(paires[i + 1]);
    else if ((code === '20' || code === '21') && x != null) {
      const y = Number(paires[i + 1]);
      // Les points 0 / 0 des en-têtes de polylignes (POLYLINE 10 0 20 0) ne comptent pas.
      if (Number.isFinite(x) && Number.isFinite(y) && !(x === 0 && y === 0)) {
        if (x < estMin) estMin = x;
        if (x > estMax) estMax = x;
        if (y < nordMin) nordMin = y;
        if (y > nordMax) nordMax = y;
      }
      x = null;
    } else if (code !== '30' && code !== '31') x = null;
  }
  return Number.isFinite(estMin) ? { estMin, nordMin, estMax, nordMax } : null;
}

/**
 * Vue de départ centrée sur les bornes : { centre: [e, n], hauteur (m, avec 10 % de marge), rapport (largeur / hauteur) }.
 */
export function vueDeDepart(bornes, rapport = 1.6) {
  if (!bornes) return { centre: [0, 0], hauteur: 100, rapport };
  const largeur = Math.max(bornes.estMax - bornes.estMin, 1);
  const haut = Math.max(bornes.nordMax - bornes.nordMin, 1);
  return {
    centre: [(bornes.estMin + bornes.estMax) / 2, (bornes.nordMin + bornes.nordMax) / 2],
    hauteur: Math.max(haut, largeur / rapport) * 1.1,
    rapport,
  };
}

/** Variables d'en-tête de l'étendue ($EXTMIN, $EXTMAX, $LIMMIN, $LIMMAX), à mettre dans la section HEADER. */
export function variablesEtendue(bornes) {
  const b = bornes ?? { estMin: 0, nordMin: 0, estMax: 100, nordMax: 100 };
  return [
    '9', '$EXTMIN', '10', f(b.estMin), '20', f(b.nordMin), '30', '0.000',
    '9', '$EXTMAX', '10', f(b.estMax), '20', f(b.nordMax), '30', '0.000',
    '9', '$LIMMIN', '10', f(b.estMin), '20', f(b.nordMin),
    '9', '$LIMMAX', '10', f(b.estMax), '20', f(b.nordMax),
  ];
}

/** Valeurs de la vue « *ACTIVE » (après le nom), communes à R12 et R2000. */
function valeursVue(bornes) {
  const v = vueDeDepart(bornes);
  return [
    '70', '0', '10', '0.0', '20', '0.0', '11', '1.0', '21', '1.0', '12', f(v.centre[0]), '22', f(v.centre[1]),
    '13', '0.0', '23', '0.0', '14', '1.0', '24', '1.0', '15', '0.0', '25', '0.0', '16', '0.0', '26', '0.0', '36', '1.0',
    '17', '0.0', '27', '0.0', '37', '0.0', '40', f(v.hauteur), '41', v.rapport.toFixed(3), '42', '50.0', '43', '0.0', '44', '0.0',
    '50', '0.0', '51', '0.0', '71', '0', '72', '100', '73', '1', '74', '3', '75', '0', '76', '0', '77', '0', '78', '0',
  ];
}

/** Table VPORT d'un fichier R12 (AC1009) : la vue de départ centrée sur le dessin. */
export function tableVueR12(bornes) {
  return ['0', 'TABLE', '2', 'VPORT', '70', '1', '0', 'VPORT', '2', '*ACTIVE', ...valeursVue(bornes), '0', 'ENDTAB'];
}

/**
 * Fichier R2000 (AC1015) complet, comme AutoCAD l'attend (même structure que les fichiers d'ezdxf) : en-tête, tables
 * (VPORT, LTYPE, LAYER, STYLE, VIEW, UCS, APPID, DIMSTYLE, BLOCK_RECORD), blocs *Model_Space / *Paper_Space,
 * entités (rattachées à *Model_Space), dictionnaires (OBJECTS).
 * calques : [{ nom, aci }] (le calque 0 est ajouté) ; entites(tete) : fonction qui rend les paires des entités,
 * tete(type, calque, couleur, ...sousClasses) = début d'une entité (numéro, propriétaire, calque).
 * Renvoie le texte (CRLF).
 */
export function r2000({ calques, entites, unites = 6, blocs = [], images = [] }) {
  let prochain = 0x100;
  const poignee = () => (prochain++).toString(16).toUpperCase();
  // Numéros fixes des objets auxquels les autres renvoient.
  const P = { dictionnaire: 'C', groupes: 'D', model: '1F', paper: '1B', vport: '8', ltype: '5', layer: '2', style: '3', view: '6', ucs: '7', appid: '9', dimstyle: 'A', blockRecord: '1' };
  const teteDans = (proprio) => (type, calque, couleur = [], ...sousClasses) => ['0', type, '5', poignee(), '330', proprio, '100', 'AcDbEntity', '8', calque, ...couleur, ...sousClasses.flatMap((c) => ['100', c])];
  const tete = teteDans(P.model);
  // 0.474.0 : blocs [{ nom, x, y, entites(tete, outils) }] (symboles des plans de chantier) ; outils = { poignee, teteDans }.
  const outils = { poignee, teteDans };
  const corps = entites(tete, outils);
  const bornes = bornesDesPaires(corps);
  const lesBlocs = blocs.map((b) => {
    const enreg = poignee();
    return { ...b, enreg, corps: b.entites(teteDans(enreg), outils) };
  });
  // 0.474.0 (n° 147) : images liées (photo aérienne) : IMAGE + IMAGEDEF (nom du fichier, à côté du DXF), comme ezdxf.
  const lesImages = images.map((im) => ({ ...im, h: poignee(), def: poignee(), reacteur: poignee() }));
  const dictImages = lesImages.length ? poignee() : null;
  const variablesImages = lesImages.length ? poignee() : null;
  for (const im of lesImages) {
    corps.push('0', 'IMAGE', '5', im.h, '330', P.model, '100', 'AcDbEntity', '8', im.calque, '100', 'AcDbRasterImage', '90', '0',
      '10', f(im.x), '20', f(im.y), '30', '0.0', '11', String(im.pixel), '21', '0.0', '31', '0.0', '12', '0.0', '22', String(im.pixel), '32', '0.0',
      '13', String(im.largeurPx), '23', String(im.hauteurPx), '340', im.def, '70', '3', '280', '0', '281', '50', '282', '50', '283', '0', '360', im.reacteur,
      '71', '1', '91', '2', '14', '-0.5', '24', '-0.5', '14', String(im.largeurPx - 0.5), '24', String(im.hauteurPx - 0.5));
  }
  const objetsImages = lesImages.length ? [
    '0', 'RASTERVARIABLES', '5', variablesImages, '102', '{ACAD_REACTORS', '330', P.dictionnaire, '102', '}', '330', P.dictionnaire, '100', 'AcDbRasterVariables', '90', '0', '70', '0', '71', '1', '72', '3',
    '0', 'DICTIONARY', '5', dictImages, '330', P.dictionnaire, '100', 'AcDbDictionary', '281', '1', ...lesImages.flatMap((im) => ['3', im.nom, '350', im.def]),
    ...lesImages.flatMap((im) => [
      '0', 'IMAGEDEF', '5', im.def, '102', '{ACAD_REACTORS', '330', dictImages, '330', im.reacteur, '102', '}', '330', dictImages, '100', 'AcDbRasterImageDef', '90', '0',
      '1', im.fichier, '10', String(im.largeurPx), '20', String(im.hauteurPx), '11', '0.01', '21', '0.01', '280', '1', '281', '0',
      '0', 'IMAGEDEF_REACTOR', '5', im.reacteur, '330', im.h, '100', 'AcDbRasterImageDefReactor', '90', '2', '330', im.h,
    ]),
  ] : [];
  const classe = (nom, cpp, drapeaux, entite) => ['0', 'CLASS', '1', nom, '2', cpp, '3', 'ISM', '90', String(drapeaux), '280', '0', '281', entite ? '1' : '0'];
  const classes = lesImages.length ? [...classe('IMAGE', 'AcDbRasterImage', 2175, true), ...classe('IMAGEDEF', 'AcDbRasterImageDef', 0, false),
    ...classe('IMAGEDEF_REACTOR', 'AcDbRasterImageDefReactor', 1, false), ...classe('RASTERVARIABLES', 'AcDbRasterVariables', 0, false)] : [];
  const table = (nom, handle, enregistrements, ...extra) => ['0', 'TABLE', '2', nom, '5', handle, '330', '0', '100', 'AcDbSymbolTable', '70', String(enregistrements.length), ...extra, ...enregistrements.flat(), '0', 'ENDTAB'];
  const enreg = (type, proprio, sousClasse, ...paires) => ['0', type, '5', poignee(), '330', proprio, '100', 'AcDbSymbolTableRecord', '100', sousClasse, ...paires];
  const ltype = (nom, texte) => enreg('LTYPE', P.ltype, 'AcDbLinetypeTableRecord', '2', nom, '70', '0', '3', texte, '72', '65', '73', '0', '40', '0.0');
  const calque = (nom, aci) => enreg('LAYER', P.layer, 'AcDbLayerTableRecord', '2', nom, '70', '0', '62', String(aci), '6', 'Continuous', '370', '-3', '390', '0');
  const lignes = [
    '0', 'SECTION', '2', 'HEADER',
    '9', '$ACADVER', '1', 'AC1015', '9', '$DWGCODEPAGE', '3', 'ANSI_1252', '9', '$INSUNITS', '70', String(unites),
    ...variablesEtendue(bornes),
    '9', '$HANDSEED', '5', 'FFFFFF',
    '0', 'ENDSEC',
    '0', 'SECTION', '2', 'CLASSES', ...classes, '0', 'ENDSEC',
    '0', 'SECTION', '2', 'TABLES',
    ...table('VPORT', P.vport, [['0', 'VPORT', '5', poignee(), '330', P.vport, '100', 'AcDbSymbolTableRecord', '100', 'AcDbViewportTableRecord', '2', '*Active', ...valeursVue(bornes)]]),
    ...table('LTYPE', P.ltype, [ltype('ByBlock', ''), ltype('ByLayer', ''), ltype('Continuous', 'Solid line')]),
    ...table('LAYER', P.layer, [calque('0', 7), ...calques.map((c) => calque(c.nom, c.aci))]),
    ...table('STYLE', P.style, [enreg('STYLE', P.style, 'AcDbTextStyleTableRecord', '2', 'Standard', '70', '0', '40', '0.0', '41', '1.0', '50', '0.0', '71', '0', '42', '2.5', '3', 'txt', '4', '')]),
    ...table('VIEW', P.view, []),
    ...table('UCS', P.ucs, []),
    ...table('APPID', P.appid, [enreg('APPID', P.appid, 'AcDbRegAppTableRecord', '2', 'ACAD', '70', '0')]),
    ...table('DIMSTYLE', P.dimstyle, [['0', 'DIMSTYLE', '105', poignee(), '330', P.dimstyle, '100', 'AcDbSymbolTableRecord', '100', 'AcDbDimStyleTableRecord', '2', 'Standard', '70', '0']], '100', 'AcDbDimStyleTable'),
    ...table('BLOCK_RECORD', P.blockRecord, [
      ['0', 'BLOCK_RECORD', '5', P.model, '330', P.blockRecord, '100', 'AcDbSymbolTableRecord', '100', 'AcDbBlockTableRecord', '2', '*Model_Space', '340', '0'],
      ['0', 'BLOCK_RECORD', '5', P.paper, '330', P.blockRecord, '100', 'AcDbSymbolTableRecord', '100', 'AcDbBlockTableRecord', '2', '*Paper_Space', '340', '0'],
      ...lesBlocs.map((b) => ['0', 'BLOCK_RECORD', '5', b.enreg, '330', P.blockRecord, '100', 'AcDbSymbolTableRecord', '100', 'AcDbBlockTableRecord', '2', b.nom, '340', '0']),
    ]),
    '0', 'ENDSEC',
    '0', 'SECTION', '2', 'BLOCKS',
    ...[[P.model, '*Model_Space'], [P.paper, '*Paper_Space']].flatMap(([proprio, nom]) => [
      '0', 'BLOCK', '5', poignee(), '330', proprio, '100', 'AcDbEntity', '8', '0', '100', 'AcDbBlockBegin', '2', nom, '70', '0', '10', '0.0', '20', '0.0', '30', '0.0', '3', nom, '1', '',
      '0', 'ENDBLK', '5', poignee(), '330', proprio, '100', 'AcDbEntity', '8', '0', '100', 'AcDbBlockEnd',
    ]),
    ...lesBlocs.flatMap((b) => [
      '0', 'BLOCK', '5', poignee(), '330', b.enreg, '100', 'AcDbEntity', '8', '0', '100', 'AcDbBlockBegin', '2', b.nom, '70', '0', '10', f(b.x ?? 0), '20', f(b.y ?? 0), '30', '0.0', '3', b.nom, '1', '',
      ...b.corps,
      '0', 'ENDBLK', '5', poignee(), '330', b.enreg, '100', 'AcDbEntity', '8', '0', '100', 'AcDbBlockEnd',
    ]),
    '0', 'ENDSEC',
    '0', 'SECTION', '2', 'ENTITIES', ...corps, '0', 'ENDSEC',
    '0', 'SECTION', '2', 'OBJECTS',
    '0', 'DICTIONARY', '5', P.dictionnaire, '330', '0', '100', 'AcDbDictionary', '281', '1', '3', 'ACAD_GROUP', '350', P.groupes,
    ...(lesImages.length ? ['3', 'ACAD_IMAGE_DICT', '350', dictImages, '3', 'ACAD_IMAGE_VARS', '350', variablesImages] : []),
    '0', 'DICTIONARY', '5', P.groupes, '330', P.dictionnaire, '100', 'AcDbDictionary', '281', '1',
    ...objetsImages,
    '0', 'ENDSEC',
    '0', 'EOF',
  ];
  return `${lignes.join('\r\n')}\r\n`;
}
