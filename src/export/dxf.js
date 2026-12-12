// Export DXF (format AutoCAD R12, lu par AutoCAD, Mensura et la plupart des logiciels de DAO).
// Coordonnées MN95 : X = Est, Y = Nord, Z = altitude (m).
//
// Calques créés :
// - POINTS : les points levés (avec altitude)       - NOMS : nom de chaque point
// - ALTITUDES : altitude de chaque point écrite sous son nom (m, 3 décimales)
// - CONTOURS : contour de chaque surface (3D)       - LIGNES_RUPTURE : lignes de rupture (3D)
// - TRIANGLES_<nom> : triangles de chaque surface dont le volume est calculé (faces 3D)
// - SURFACE_<nom> : triangles des autres surfaces (faces 3D)
// - COURBES : courbes de niveau des surfaces calculées (si demandées)
// - DESSINS : dessins de Calculs › Dessin (contours et lignes en 3D, sommets) ; DESSINS_NOMS : PF1-1…
//
// Le DXF des mesures (onglet Calculs › Mesures, voir genererDxfMesures) est un fichier à part, sans volume.
import { fixe3 } from '../topo/format.js';
import { bornesDesPaires, variablesEtendue, tableVueR12 } from './entete-dxf.js';
import { courbesDeNiveau, estMaitresse, chainerCourbes, cotesDesCourbes, texteCote } from '../topo/courbes.js';
import { formaterNombre } from '../topo/format.js';
import { lireLibelles, couleurDuNom, couleurDeLigne, aciDeCouleurLibelle } from '../leve/libelles.js';
import { texteDuPoint, calqueChantier } from '../topo/chantier.js';
import { dessinDuTuyau } from '../topo/chambres.js';
import { nomsDeLaMesure } from '../topo/mesure.js';
import { blocDesPoints, insertionDuPoint } from './dxf-blocs-points.js';
import { blocSymbole, insertionSymbole } from './dxf-symboles.js';
import { typeDuLibelle } from './types-points.js';
import { lignesEtiquette, texteMorceau, placeEtiquetteMesure, aciDeMesure } from '../mesures/valeurs.js';

// Couleurs AutoCAD (numéros) : 1 rouge, 2 jaune, 3 vert, 4 cyan, 5 bleu, 6 magenta, 7 blanc/noir, 8 gris, 30 orange.
const COULEURS = { POINTS: 7, NOMS: 8, ALTITUDES: 5, CONTOURS: 1, LIGNES_RUPTURE: 30, COURBES: 32, COURBES_MAITRESSES: 32, COURBES_COTES: 32 };

/**
 * Construit le texte du fichier DXF.
 * - points : points du levé
 * - stocks, resultats : surfaces dont le volume est calculé, et leurs volumes (resultats[i].trianglesDessus)
 * - surfaces : liste de { nom, triangles }
 * - equidistance : équidistance des courbes de niveau (m), ou null pour ne pas en mettre
 * - chantier : Levé chantier (0.175.0) { lignes: [{ noms, fermee, libelle, nature }], cadres: [{ coins, libelle, nature }] } : un calque
 *   CHANT_<libellé>_<nature> par libellé et nature (lignes 3D, cadres ; 0.517.0 : tuyaux: [{ de, a, par, pieces }] entre chambres), et CHANT_…_TXT pour le texte « Ø300 · FE 432.150 » à côté des points
 * - dessins : [{ ferme, lignes (vrai : relier les sommets), points: [{ nom, est, nord, altitude }] }]
 *   (Calculs › Dessin ; altitude inconnue écrite à 0)
 * - parcelles : [{ numero, est, nord }] numéros du cadastre importé (0.249.0), calque PARCELLES (magenta), à part du reste
 * - blocsPoints : null, ou la liste des infos cochées (0.528.0, n° 196, Expert) : chaque point devient un bloc TOPO_POINT
 *   avec ses attributs (voir dxf-blocs-points.js) à la place du point et de ses textes ; lignes et tuyaux inchangés
 */
export function genererDxf({ points, stocks = [], resultats = [], surfaces = [], equidistance = null, dessins = [], chantier = null, parcelles = [], blocsPoints = null }) {
  const entites = [];
  const calques = new Map(Object.entries(COULEURS).filter(([nom]) => !nom.startsWith('COURBES') || equidistance));
  const parNom = new Map(points.map((p) => [p.nom, p]));
  // 0.535.0 (n° 201, R34) : les arrivées / sorties ne sont plus des points du fichier, mais les tuyaux en partent.
  const parNomChantier = new Map([...(chantier?.raccords ?? []), ...points].map((p) => [p.nom, p]));

  // Couleur du libellé (P-RG-1 : regard en noir…) sur le point et sa ligne, sinon celle du calque.
  const libelles = lireLibelles();
  const enBlocs = Array.isArray(blocsPoints) && points.length > 0;
  if (enBlocs) {
    calques.set('0', 7);
    calques.set('INFOS', 8);
    for (const p of points) {
      // Point du Levé chantier : le bloc va sur le calque de son type et de sa nature (CH_EU_PTS).
      const c = p.chantier;
      const calque = c ? calqueChantier(c.libelle, c.nature) : 'POINTS';
      if (c && !calques.has(calque)) calques.set(calque, 30);
      entites.push(insertionDuPoint(p, blocsPoints, calque, c ? [] : codeCouleur(aciDeCouleurLibelle(couleurDuNom(p.nom, libelles)))));
    }
  }
  for (const p of enBlocs ? [] : points) {
    // 0.535.0 (n° 201, R6) : un point du levé chantier n'est écrit qu'une fois, sur le calque de son type (plus sur POINTS).
    if (!p.chantier) entites.push(['0', 'POINT', '8', 'POINTS', ...codeCouleur(aciDeCouleurLibelle(couleurDuNom(p.nom, libelles))), ...xyz(p, 0)]);
    entites.push(['0', 'TEXT', '8', 'NOMS', ...xyz({ ...p, est: p.est + 0.2, nord: p.nord + 0.2 }, 0), '40', '0.3', '1', p.nom]);
    // Altitude sous le nom (texte de 0.25 m de haut)
    entites.push(['0', 'TEXT', '8', 'ALTITUDES', ...xyz({ ...p, est: p.est + 0.2, nord: p.nord - 0.4 }, 0), '40', '0.25', '1', formaterNombre(p.altitude)]);
  }

  const formesSymboles = new Set(); // 0.539.0 (n° 203) : formes des symboles posés (un bloc par forme)
  if (chantier || points.some((p) => p.chantier)) ecrireChantierDxf({ points, parNom: parNomChantier, chantier, calques, entites, sansPoints: enBlocs, formesSymboles });
  if (!enBlocs && points.some((p) => p.annotation)) ecrireAnnotationsDxf({ points, calques, entites });

  stocks.forEach((stock, i) => {
    const contour = (stock.contour ?? []).map((nom) => parNom.get(nom)).filter(Boolean);
    if (contour.length >= 3) entites.push(...polyligne3D(contour, true, 'CONTOURS'));
    for (const ligne of stock.lignesRupture ?? []) {
      const sommets = ligne.noms.map((nom) => parNom.get(nom)).filter(Boolean);
      if (sommets.length >= 2) entites.push(...polyligne3D(sommets, ligne.fermee, 'LIGNES_RUPTURE', aciDeCouleurLibelle(couleurDeLigne(ligne, libelles))));
    }
    const triangles = resultats[i]?.trianglesDessus;
    if (triangles?.length > 0) {
      const calque = nomDeCalque(`TRIANGLES_${stock.nom}`);
      calques.set(calque, 8);
      for (const t of triangles) entites.push(face3D(t, calque));
      if (equidistance) {
        // 0.154.0 : une courbe sur 5 (maîtresse) sur son calque, en trait épais (0,50 mm), avec son
        // altitude écrite tous les 20 m dans le sens de la courbe (calque COURBES_COTES).
        const segments = courbesDeNiveau(triangles, equidistance);
        for (const { altitude, a, b } of segments) {
          const maitresse = estMaitresse(altitude, equidistance);
          entites.push(['0', 'LINE', '8', maitresse ? 'COURBES_MAITRESSES' : 'COURBES', ...(maitresse ? ['370', '50'] : []), ...xyz({ ...a, altitude }, 0), ...xyz({ ...b, altitude }, 1)]);
        }
        const maitresses = segments.filter((seg) => estMaitresse(seg.altitude, equidistance));
        for (const cote of cotesDesCourbes(chainerCourbes(maitresses), 20)) {
          entites.push(texteCentre({ est: cote.est, nord: cote.nord, altitude: cote.altitude }, 0.5, cote.angle, texteCote(cote.altitude), 'COURBES_COTES'));
        }
      }
    }
  });

  surfaces.forEach((surface) => {
    const calque = nomDeCalque(`SURFACE_${surface.nom}`);
    calques.set(calque, 5);
    for (const t of surface.triangles) entites.push(face3D(t, calque));
  });

  if (dessins.length > 0) {
    calques.set('DESSINS', 6);
    calques.set('DESSINS_NOMS', 6);
  }
  for (const dessin of dessins) {
    if (dessin.lignes && dessin.points.length >= 2) entites.push(...polyligne3D(dessin.points, dessin.ferme && dessin.points.length >= 3, 'DESSINS'));
    for (const p of dessin.points) {
      entites.push(['0', 'POINT', '8', 'DESSINS', ...xyz(p, 0)]);
      entites.push(['0', 'TEXT', '8', 'DESSINS_NOMS', ...xyz({ ...p, est: p.est + 0.2, nord: p.nord + 0.2 }, 0), '40', '0.3', '1', p.nom]);
    }
  }

  if (parcelles.length > 0) {
    calques.set('PARCELLES', 6);
    for (const p of parcelles) entites.push(texteCentre({ est: p.est, nord: p.nord, altitude: 0 }, 2.5, 0, texteAscii(String(p.numero)), 'PARCELLES'));
  }

  return ecrireDxf(calques, entites, [...(enBlocs ? [blocDesPoints(blocsPoints)] : []), ...[...formesSymboles].map(blocSymbole)]);
}

/**
 * Construit le texte du fichier DXF des mesures (sans aucun volume).
 * - points : points du levé (seuls ceux des mesures sont écrits)
 * - mesures : liste de { mesure, resultat } (mesures calculées)
 * Calques : POINTS, NOMS, ALTITUDES ; MESURES (lignes et contours en polylignes 3D, et les
 * textes : nom et valeurs cochées de chaque mesure, et chaque morceau si demandé) ;
 * MESURES_TRIANGLES (triangles des aires, en faces 3D). Lignes et textes ont la couleur de la mesure.
 */
export function genererDxfMesures({ points, mesures }) {
  const calques = new Map([['POINTS', COULEURS.POINTS], ['NOMS', COULEURS.NOMS], ['ALTITUDES', COULEURS.ALTITUDES], ['MESURES', 4], ['MESURES_TRIANGLES', 8]]);
  const entites = [];
  const parNom = new Map(points.map((p) => [p.nom, p]));
  const noms = new Set(mesures.flatMap(({ mesure, resultat }) => [...nomsDeLaMesure(mesure), ...(resultat.triangles ?? []).flat().map((p) => p.nom)]));
  for (const p of [...noms].map((nom) => parNom.get(nom)).filter(Boolean)) {
    entites.push(['0', 'POINT', '8', 'POINTS', ...xyz(p, 0)]);
    entites.push(['0', 'TEXT', '8', 'NOMS', ...xyz({ ...p, est: p.est + 0.2, nord: p.nord + 0.2 }, 0), '40', '0.3', '1', p.nom]);
    entites.push(['0', 'TEXT', '8', 'ALTITUDES', ...xyz({ ...p, est: p.est + 0.2, nord: p.nord - 0.4 }, 0), '40', '0.25', '1', formaterNombre(p.altitude)]);
  }
  for (const { mesure, resultat } of mesures) {
    const couleur = aciDeMesure(mesure);
    // Nombre : pas de trait, seulement les points (calque POINTS) et l'étiquette.
    if (mesure.type !== 'nombre') entites.push(...polyligne3D(resultat.sommets, mesure.type === 'aire', 'MESURES', couleur));
    for (const ligne of mesure.lignesRupture ?? []) {
      const sommets = ligne.noms.map((nom) => parNom.get(nom)).filter(Boolean);
      if (sommets.length >= 2) entites.push(...polyligne3D(sommets, ligne.fermee, 'MESURES', couleur));
    }
    for (const t of resultat.triangles ?? []) entites.push(face3D(t, 'MESURES_TRIANGLES'));
    // Étiquette : nom, puis valeurs cochées, une ligne de texte chacune (0.4 m de haut).
    const place = placeEtiquetteMesure(mesure, resultat);
    lignesEtiquette(mesure, resultat).forEach((ligne, i) => {
      entites.push(texteCentre({ ...place, nord: place.nord - i * 0.6, altitude: 0 }, 0.4, 0, texteAscii(ligne), 'MESURES', couleur));
    });
    if (mesure.afficher?.morceaux) {
      for (const morceau of resultat.morceaux) {
        // Texte au milieu du morceau, le long du trait (jamais à l'envers).
        let angle = (Math.atan2(morceau.fin.nord - morceau.debut.nord, morceau.fin.est - morceau.debut.est) * 180) / Math.PI;
        if (angle > 90) angle -= 180;
        if (angle < -90) angle += 180;
        const milieu = { est: (morceau.debut.est + morceau.fin.est) / 2, nord: (morceau.debut.nord + morceau.fin.nord) / 2, altitude: 0 };
        entites.push(texteCentre(milieu, 0.25, angle, texteAscii(texteMorceau(mesure, morceau)), 'MESURES', couleur));
      }
    }
  }
  return ecrireDxf(calques, entites);
}

/**
 * Annotations dans le DXF (0.180.0) : les remarques de chaque point (séparées par « | ») sur le calque ANNOT_REMARQUES,
 * sous le nom et l'altitude. Les points et leurs noms sont déjà sur POINTS / NOMS.
 */
function ecrireAnnotationsDxf({ points, calques, entites }) {
  for (const p of points) {
    const texte = (p.annotation?.remarques ?? []).join(' | ');
    if (!texte) continue;
    if (!calques.has('ANNOT_REMARQUES')) calques.set('ANNOT_REMARQUES', 3);
    entites.push(['0', 'TEXT', '8', 'ANNOT_REMARQUES', ...xyz({ ...p, est: p.est + 0.2, nord: p.nord - 0.9 }, 0), '40', '0.25', '1', texte]);
  }
}

/**
 * Levé chantier dans le DXF (0.175.0) : points sur le calque CHANT_<libellé>_<nature>, leur texte (Ø, FE, profondeur…)
 * sur CHANT_…_TXT, lignes 3D et cadres sur le calque de leur libellé et nature.
 */
function ecrireChantierDxf({ points, parNom, chantier, calques, entites, sansPoints = false, formesSymboles = new Set() }) {
  const calque = calqueChantier;
  const ajouter = (nom, couleur) => { if (!calques.has(nom)) calques.set(nom, couleur); };
  for (const p of sansPoints ? [] : points) {
    const c = p.chantier;
    if (!c) continue;
    const nomCalque = calque(c.libelle, c.nature);
    ajouter(nomCalque, 30);
    entites.push(['0', 'POINT', '8', nomCalque, ...xyz(p, 0)]);
    // 0.539.0 (n° 203) : le symbole du type (comme sur le plan de Topo), bloc posé sur le point.
    const forme = typeDuLibelle(c.libelle)?.forme ?? '';
    formesSymboles.add(forme);
    entites.push(insertionSymbole(p, forme, nomCalque));
    const texte = texteDuPoint(c, c);
    if (!texte) continue;
    const calqueTexte = calque(c.libelle, c.nature, 'TXT');
    ajouter(calqueTexte, 8);
    entites.push(['0', 'TEXT', '8', calqueTexte, ...xyz({ ...p, est: p.est + 0.2, nord: p.nord - 0.9 }, 0), '40', '0.25', '1', texte]);
  }
  for (const ligne of chantier?.lignes ?? []) {
    const sommets = ligne.noms.map((nom) => parNom.get(nom)).filter(Boolean);
    // R8 : même début de nom que ses points (le type du 1er point, pas le nom composé « EC-TUY »).
    const premier = parNom.get(ligne.noms[0])?.chantier;
    const nomCalque = calque(premier?.libelle ?? ligne.libelle, premier?.nature ?? ligne.nature, 'LIG');
    ajouter(nomCalque, 30);
    if (sommets.length >= 2) entites.push(...polyligne3D(sommets, ligne.fermee, nomCalque));
  }
  for (const cadre of chantier?.cadres ?? []) {
    if (!cadre.coins) continue;
    const nomCalque = calque(cadre.libelle, cadre.nature, 'LIG');
    ajouter(nomCalque, 30);
    entites.push(...polyligne3D(cadre.coins.map((k) => ({ ...k, altitude: cadre.tampon ?? 0 })), true, nomCalque));
  }
  // 0.517.0 (n° 185) : tuyaux raccordés entre deux chambres : ligne 3D (aux FE) sur CHANT_TUYAU_<nature>, texte
  // « Ø250 PVC · 1.8 % » et pièces posées sur CHANT_TUYAU_<nature>_TXT.
  for (const tuyau of chantier?.tuyaux ?? []) {
    const dessin = dessinDuTuyau(tuyau, parNom);
    if (!dessin) continue;
    const nature = parNom.get(tuyau.de)?.chantier?.nature;
    const nomCalque = calque('TUY', nature, 'LIG');
    const calqueTexte = calque('TUY', nature, 'TXT');
    ajouter(nomCalque, 30);
    const sommets = [tuyau.de, ...(tuyau.par ?? []), tuyau.a].map((nom) => parNom.get(nom)).filter(Boolean);
    entites.push(...polyligne3D(sommets, false, nomCalque));
    ajouter(calqueTexte, 8);
    // R9 : un texte par tronçon (après un Té, chaque morceau a sa pente), au milieu du tronçon.
    for (const tr of dessin.troncons?.length ? dessin.troncons : [dessin]) {
      const ou = tr.fleche ?? tr.milieu ?? dessin.sommets[0];
      // 0.539.0 (n° 203) : le texte suit le tuyau (tourné dans son sens, jamais à l'envers), centré, collé au trait.
      const vers = tr.fleche?.vers ?? dessin.sommets[Math.min(dessin.sommets.length - 1, 1)] ?? ou;
      if (tr.texte) entites.push(texteLeLongDxf(calqueTexte, tr.texte, ou, vers));
    }
    for (const piece of dessin.pieces) entites.push(['0', 'TEXT', '8', calqueTexte, ...xyz({ est: piece.est + 0.1, nord: piece.nord + 0.1, altitude: 0 }, 0), '40', '0.25', '1', piece.nom]);
  }
}

/**
 * 0.539.0 (n° 203) : TEXT de 0,25 m centré au-dessus du point « ou » (0,12 m du trait), tourné dans le sens ou → vers
 * (angle ramené entre −90° et 90° : jamais à l'envers).
 */
export function texteLeLongDxf(calque, texte, ou, vers) {
  let a = Math.atan2(vers.nord - ou.nord, vers.est - ou.est);
  if (!Number.isFinite(a) || (vers.est === ou.est && vers.nord === ou.nord)) a = 0;
  if (a > Math.PI / 2) a -= Math.PI;
  if (a < -Math.PI / 2) a += Math.PI;
  const p = { est: ou.est - Math.sin(a) * 0.12, nord: ou.nord + Math.cos(a) * 0.12, altitude: 0 };
  return ['0', 'TEXT', '8', calque, ...xyz(p, 0), '40', '0.25', '1', texte, '50', ((a * 180) / Math.PI).toFixed(2), '72', '1', ...xyz(p, 1)];
}

/** Texte complet du fichier DXF : en-tête, calques (nom -> couleur), puis les entités. */
export function ecrireDxf(calques, entites, blocs = []) {
  // 0.395.0 : étendue et vue de départ centrée sur le dessin (sinon AutoCAD ouvre sur 0 / 0).
  const plat = entites.flat();
  const bornes = bornesDesPaires(plat);
  const lignes = [
    '0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1009', '9', '$INSUNITS', '70', '6', ...variablesEtendue(bornes), '0', 'ENDSEC',
    '0', 'SECTION', '2', 'TABLES', ...tableVueR12(bornes), '0', 'TABLE', '2', 'LAYER', '70', String(calques.size),
    ...[...calques].flatMap(([nom, couleur]) => ['0', 'LAYER', '2', nom, '70', '0', '62', String(couleur), '6', 'CONTINUOUS']),
    '0', 'ENDTAB', '0', 'ENDSEC',
    // 0.466.0 : définitions des blocs (symboles des plans de chantier) gardées quand des DXF sont réunis.
    ...(blocs.length ? ['0', 'SECTION', '2', 'BLOCKS', ...blocs.flat(), '0', 'ENDSEC'] : []),
    '0', 'SECTION', '2', 'ENTITIES',
    ...plat,
    '0', 'ENDSEC', '0', 'EOF',
  ];
  return lignes.join('\r\n') + '\r\n';
}

/** Codes DXF d'un point : X (10+n), Y (20+n), Z (30+n). */
export function xyz(p, n) {
  return [String(10 + n), arrondi(p.est), String(20 + n), arrondi(p.nord), String(30 + n), arrondi(p.altitude ?? 0)];
}

/**
 * Texte centré sur un point (hauteur en m, angle en degrés depuis l'Est, sens inverse des aiguilles
 * d'une montre). couleur : numéro de couleur AutoCAD, ou null pour la couleur du calque.
 */
export function texteCentre(p, hauteur, angle, texte, calque, couleur = null) {
  return ['0', 'TEXT', '8', calque, ...codeCouleur(couleur), ...xyz(p, 0), '40', String(hauteur), '1', texte, '50', angle.toFixed(2), '72', '1', ...xyz(p, 1)];
}

/** Code DXF d'une couleur propre à l'entité (62), ou rien pour garder la couleur du calque. */
export function codeCouleur(couleur) {
  return couleur === null ? [] : ['62', String(couleur)];
}

/** Texte sans accent ni signe spécial, lu partout dans un DXF R12 (« Déniv. » -> « Deniv. », « m² » -> « m2 »). */
export function texteAscii(texte) {
  return texte
    .replaceAll('²', '2')
    .replaceAll('·', '-')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/** Face 3D (triangle : le 4e sommet répète le 3e). */
function face3D([a, b, c], calque) {
  return ['0', '3DFACE', '8', calque, ...xyz(a, 0), ...xyz(b, 1), ...xyz(c, 2), ...xyz(c, 3)];
}

/** Polyligne 3D (fermée ou non). couleur : numéro de couleur AutoCAD, ou null pour la couleur du calque. */
export function polyligne3D(sommets, fermee, calque, couleur = null) {
  return [
    ['0', 'POLYLINE', '8', calque, ...codeCouleur(couleur), '66', '1', '10', '0', '20', '0', '30', '0', '70', String(8 + (fermee ? 1 : 0))],
    ...sommets.map((p) => ['0', 'VERTEX', '8', calque, ...codeCouleur(couleur), ...xyz(p, 0), '70', '32']),
    ['0', 'SEQEND', '8', calque],
  ];
}

/** Nom de calque accepté par AutoCAD : majuscules, sans accent ni espace. */
export function nomDeCalque(texte) {
  return texte
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9_-]+/g, '_')
    .slice(0, 31);
}

/** Coordonnée avec 3 décimales (mm), comme dans Mensura. */
function arrondi(valeur) {
  return fixe3(valeur);
}
