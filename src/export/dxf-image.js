// Photo aérienne avec le DXF (0.474.0, demande n° 147 « Les deux ») : la photo ne peut pas être DANS un DXF, elle est un
// fichier à côté. Le ZIP exporté contient :
//  - le DXF en R2000 (AC1015) avec une entité IMAGE liée à la photo (AutoCAD l'affiche si le JPG est dans le même dossier) ;
//  - la photo en JPG et son fichier de position .jgw (« world file » : QGIS, AutoCAD Map, Mensura la placent en MN95).
// Les DXF de Topo sont écrits en R12 (pas d'IMAGE en R12) : versR2000 les réécrit en R2000 (en-tête commun entete-dxf.js).
// Coordonnées : Est, Nord (m, MN95).
import { r2000, bornesDesPaires } from './entete-dxf.js';


/**
 * Fichier de position d'une image (« world file » .jgw) : 6 lignes = taille du pixel en Est, 0, 0, −taille du pixel en Nord,
 * Est et Nord du CENTRE du pixel en haut à gauche. estMin / nordMax = coin en haut à gauche de l'image (m), pixel (m).
 */
export function fichierDePosition({ estMin, nordMax, pixel }) {
  return [pixel, 0, 0, -pixel, estMin + pixel / 2, nordMax - pixel / 2].map((v) => (Object.is(v, -0) ? 0 : v).toFixed(4)).join('\r\n') + '\r\n';
}

/**
 * Emprise de la photo autour du dessin : les bornes du DXF, élargies de « marge » m, calées sur la grille des pixels.
 * Renvoie { estMin, estMax, nordMin, nordMax, largeur, hauteur (pixels) } ou null (DXF sans coordonnées).
 */
export function empriseDuDxf(texte, marge, pixel) {
  const lignes = texte.split(/\r?\n/).map((l) => l.trim());
  const debut = lignes.indexOf('ENTITIES');
  const fin = lignes.indexOf('ENDSEC', debut);
  const b = debut >= 0 ? bornesDesPaires(lignes.slice(debut + 1, fin > debut ? fin : undefined)) : null;
  if (!b || !(pixel > 0)) return null;
  const enBas = (v) => Math.floor(v / pixel + 1e-6) * pixel;
  const enHaut = (v) => Math.ceil(v / pixel - 1e-6) * pixel;
  const estMin = enBas(b.estMin - marge);
  const nordMin = enBas(b.nordMin - marge);
  const estMax = enHaut(b.estMax + marge);
  const nordMax = enHaut(b.nordMax + marge);
  return { estMin, estMax, nordMin, nordMax, largeur: Math.round((estMax - estMin) / pixel), hauteur: Math.round((nordMax - nordMin) / pixel) };
}

/** Écart (m) au-delà duquel deux parties du dessin sont deux groupes : chacune a sa photo (0.503.0, n° 177). */
export const ECART_GROUPES = 100;

/**
 * 0.503.0 (n° 177, « Une photo par groupe ») : des données éloignées donnaient une seule photo énorme, avec tout le vide
 * entre elles. Ici le dessin est découpé en groupes : deux objets sont dans le même groupe s'ils sont à moins de « ecart » m
 * (à peu près : cases de « ecart » m qui se touchent) ; un objet (ligne, polyligne) reste toujours entier dans un groupe.
 * Renvoie une emprise par groupe (comme empriseDuDxf : bornes + marge, calées sur les pixels), d'ouest en est ;
 * les emprises qui se recouvrent sont réunies. [] si le DXF n'a aucune coordonnée.
 */
export function emprisesDuDxf(texte, marge, pixel, ecart = ECART_GROUPES) {
  if (!(pixel > 0) || !(ecart > 0)) return [];
  // 1. Les points de chaque objet (une polyligne et ses sommets = un seul objet).
  const objets = [];
  let courant = null;
  let dansPolyligne = false;
  for (const e of enEntites(section(paires(texte), 'ENTITIES'))) {
    if (!dansPolyligne || e.type === 'POLYLINE') { courant = []; objets.push(courant); }
    if (e.type === 'POLYLINE') dansPolyligne = true;
    if (e.type === 'SEQEND') dansPolyligne = false;
    let x = null;
    let codeX = 0;
    for (const [code, valeur] of e.paires) {
      const c = Number(code);
      if (c >= 10 && c <= 13) { x = Number(valeur); codeX = c; } else if (x != null && c === codeX + 10) {
        const y = Number(valeur);
        if (Number.isFinite(x) && Number.isFinite(y) && !(x === 0 && y === 0)) courant.push([x, y]);
        x = null;
      }
    }
  }
  // 2. Cases occupées, réunies par objet puis avec leurs voisines (réunion de groupes : « union-find »).
  const parent = new Map();
  const racine = (k) => { let r = k; while (parent.get(r) !== r) r = parent.get(r); parent.set(k, r); return r; };
  const unir = (a, b) => { const ra = racine(a); const rb = racine(b); if (ra !== rb) parent.set(ra, rb); };
  const cle = (i, j) => `${i}/${j}`;
  const pointsDeCase = new Map();
  for (const points of objets) {
    let premiere = null;
    for (const [x, y] of points) {
      const k = cle(Math.floor(x / ecart), Math.floor(y / ecart));
      if (!parent.has(k)) { parent.set(k, k); pointsDeCase.set(k, []); }
      pointsDeCase.get(k).push([x, y]);
      if (premiere == null) premiere = k; else unir(premiere, k);
    }
  }
  for (const k of [...parent.keys()]) {
    const [i, j] = k.split('/').map(Number);
    for (const [di, dj] of [[1, 0], [0, 1], [1, 1], [1, -1]]) if (parent.has(cle(i + di, j + dj))) unir(k, cle(i + di, j + dj));
  }
  // 3. Bornes de chaque groupe, puis emprise avec marge.
  const bornes = new Map();
  for (const [k, points] of pointsDeCase) {
    const r = racine(k);
    const b = bornes.get(r) ?? { estMin: Infinity, nordMin: Infinity, estMax: -Infinity, nordMax: -Infinity };
    for (const [x, y] of points) { b.estMin = Math.min(b.estMin, x); b.estMax = Math.max(b.estMax, x); b.nordMin = Math.min(b.nordMin, y); b.nordMax = Math.max(b.nordMax, y); }
    bornes.set(r, b);
  }
  let boites = [...bornes.values()].map((b) => ({ estMin: b.estMin - marge, nordMin: b.nordMin - marge, estMax: b.estMax + marge, nordMax: b.nordMax + marge }));
  // 4. Deux emprises qui se recouvrent n'en font qu'une (sinon la même photo serait téléchargée deux fois).
  for (let change = true; change;) {
    change = false;
    for (let a = 0; a < boites.length && !change; a += 1) for (let b = a + 1; b < boites.length && !change; b += 1) {
      const A = boites[a]; const B = boites[b];
      if (A.estMin <= B.estMax && B.estMin <= A.estMax && A.nordMin <= B.nordMax && B.nordMin <= A.nordMax) {
        boites[a] = { estMin: Math.min(A.estMin, B.estMin), nordMin: Math.min(A.nordMin, B.nordMin), estMax: Math.max(A.estMax, B.estMax), nordMax: Math.max(A.nordMax, B.nordMax) };
        boites.splice(b, 1);
        change = true;
      }
    }
  }
  const enBas = (v) => Math.floor(v / pixel + 1e-6) * pixel;
  const enHaut = (v) => Math.ceil(v / pixel - 1e-6) * pixel;
  return boites.sort((a, b) => a.estMin - b.estMin || a.nordMin - b.nordMin).map((b) => {
    const estMin = enBas(b.estMin); const nordMin = enBas(b.nordMin); const estMax = enHaut(b.estMax); const nordMax = enHaut(b.nordMax);
    return { estMin, estMax, nordMin, nordMax, largeur: Math.round((estMax - estMin) / pixel), hauteur: Math.round((nordMax - nordMin) / pixel) };
  });
}

/** Paires [code, valeur] d'un texte DXF (codes et valeurs sans espaces autour). */
function paires(texte) {
  const lignes = texte.split(/\r?\n/);
  const liste = [];
  for (let i = 0; i + 1 < lignes.length; i += 2) liste.push([lignes[i].trim(), lignes[i + 1].trim()]);
  return liste;
}

/** Découpe une suite de paires en entités : [{ type, paires: [[code, valeur]…] }] (chaque entité commence par le code 0). */
function enEntites(liste) {
  const entites = [];
  for (const [code, valeur] of liste) {
    if (code === '0') entites.push({ type: valeur, paires: [] });
    else entites.at(-1)?.paires.push([code, valeur]);
  }
  return entites;
}

/** Les paires d'une section (« ENTITIES », « BLOCKS », « TABLES ») d'un DXF R12, sans SECTION / ENDSEC. */
function section(liste, nom) {
  for (let i = 0; i + 1 < liste.length; i += 1) {
    if (liste[i][0] === '0' && liste[i][1] === 'SECTION' && liste[i + 1][0] === '2' && liste[i + 1][1] === nom) {
      const fin = liste.findIndex((p, k) => k > i && p[0] === '0' && p[1] === 'ENDSEC');
      return liste.slice(i + 2, fin > i ? fin : undefined);
    }
  }
  return [];
}

// Codes communs à toutes les entités (partie AcDbEntity) : calque, type de ligne, couleur, épaisseur…
const COMMUNS = new Set(['8', '6', '62', '370', '48', '60', '67', '420']);
const SOUS_CLASSES = { LINE: ['AcDbLine'], POINT: ['AcDbPoint'], CIRCLE: ['AcDbCircle'], SOLID: ['AcDbTrace'], '3DFACE': ['AcDbFace'],
  INSERT: ['AcDbBlockReference'], LWPOLYLINE: ['AcDbPolyline'], MTEXT: ['AcDbMText'] };

/**
 * Entités R12 → paires R2000 (numéro, propriétaire, sous-classes). tete(type, calque, couleur, ...sousClasses) = début
 * d'entité ; teteDans(proprio) = la même pour un autre propriétaire (sommets d'une polyligne). Renvoie { paires, oubliees }.
 */
function convertir(entites, tete, outils) {
  const sortie = [];
  let oubliees = 0;
  let polyligne = null; // { poignee, sorte : '2d' | '3d' | 'faces' }
  for (const { type, paires: p } of entites) {
    const communs = p.filter(([c]) => COMMUNS.has(c) && c !== '8');
    const calque = p.find(([c]) => c === '8')?.[1] ?? '0';
    const reste = p.filter(([c]) => !COMMUNS.has(c));
    const plat = (liste) => liste.flat();
    if (type === 'POLYLINE') {
      const drapeaux = Number(reste.find(([c]) => c === '70')?.[1] ?? 0);
      const sorte = drapeaux & 64 ? 'faces' : drapeaux & 8 ? '3d' : '2d';
      const debut = tete('POLYLINE', calque, plat(communs), sorte === 'faces' ? 'AcDbPolyFaceMesh' : sorte === '3d' ? 'AcDb3dPolyline' : 'AcDb2dPolyline');
      polyligne = { poignee: debut[3], sorte };
      sortie.push(...debut, ...plat(reste));
    } else if (type === 'VERTEX' || type === 'SEQEND') {
      const dans = outils.teteDans(polyligne?.poignee ?? '0');
      if (type === 'SEQEND') {
        sortie.push(...dans('SEQEND', calque, plat(communs)));
        polyligne = null;
        continue;
      }
      const drapeaux = Number(reste.find(([c]) => c === '70')?.[1] ?? 0);
      const classes = polyligne?.sorte === 'faces' ? (drapeaux & 64 ? ['AcDbVertex', 'AcDbPolyFaceMeshVertex'] : ['AcDbFaceRecord'])
        : polyligne?.sorte === '3d' || drapeaux & 32 ? ['AcDbVertex', 'AcDb3dPolylineVertex'] : ['AcDbVertex', 'AcDb2dVertex'];
      sortie.push(...dans('VERTEX', calque, plat(communs), ...classes), ...plat(reste));
    } else if (type === 'TEXT') {
      // Texte : 2e marque AcDbText avant l'alignement vertical (code 73), comme AutoCAD l'écrit.
      const avant = reste.filter(([c]) => c !== '73');
      const vertical = reste.filter(([c]) => c === '73');
      sortie.push(...tete('TEXT', calque, plat(communs), 'AcDbText'), ...plat(avant), '100', 'AcDbText', ...plat(vertical));
    } else if (type === 'ARC') {
      const avant = reste.filter(([c]) => !['50', '51'].includes(c));
      const angles = reste.filter(([c]) => ['50', '51'].includes(c));
      sortie.push(...tete('ARC', calque, plat(communs), 'AcDbCircle'), ...plat(avant), '100', 'AcDbArc', ...plat(angles));
    } else if (SOUS_CLASSES[type]) sortie.push(...tete(type, calque, plat(communs), ...SOUS_CLASSES[type]), ...plat(reste));
    else oubliees += 1;
  }
  return { paires: sortie, oubliees };
}

/**
 * Réécrit un DXF R12 de Topo (texte) en R2000, avec en plus les images liées : images = [{ nom, fichier, calque, x, y
 * (coin en bas à gauche, m), largeurPx, hauteurPx, pixel (m) }]. Les calques, les blocs et les entités sont gardés.
 */
export function versR2000(texte, images = []) {
  const liste = paires(texte);
  const calques = enEntites(section(liste, 'TABLES'))
    .filter((e) => e.type === 'LAYER')
    .map((e) => ({ nom: e.paires.find(([c]) => c === '2')?.[1], aci: Math.abs(Number(e.paires.find(([c]) => c === '62')?.[1])) || 7 }))
    .filter((c) => c.nom && c.nom !== '0');
  for (const im of images) if (!calques.some((c) => c.nom === im.calque)) calques.push({ nom: im.calque, aci: 7 });
  // Blocs : de « BLOCK » (nom, point de base) à « ENDBLK ».
  const blocs = [];
  let bloc = null;
  for (const e of enEntites(section(liste, 'BLOCKS'))) {
    if (e.type === 'BLOCK') {
      const val = (c) => e.paires.find(([k]) => k === c)?.[1];
      bloc = { nom: val('2'), x: Number(val('10') ?? 0), y: Number(val('20') ?? 0), entites: [] };
    } else if (e.type === 'ENDBLK') {
      if (bloc?.nom && !bloc.nom.startsWith('*')) blocs.push(bloc);
      bloc = null;
    } else bloc?.entites.push(e);
  }
  const entites = enEntites(section(liste, 'ENTITIES'));
  return r2000({
    calques,
    entites: (tete, outils) => convertir(entites, tete, outils).paires,
    blocs: blocs.map((b) => ({ nom: b.nom, x: b.x, y: b.y, entites: (tete, outils) => convertir(b.entites, tete, outils).paires })),
    images,
  });
}

/** Image liée pour versR2000, d'après l'emprise (empriseDuDxf) et le nom du fichier JPG (à côté du DXF). */
export function imageLiee(emprise, fichier, pixel, calque = 'PHOTO_SWISSIMAGE') {
  return { nom: fichier.replace(/\.[^.]+$/, ''), fichier, calque, x: emprise.estMin, y: emprise.nordMin, largeurPx: emprise.largeur, hauteurPx: emprise.hauteur, pixel };
}

