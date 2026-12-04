// Bâtiments swisstopo (swissBUILDINGS3D, Expert, site PC et Topo Bureau, décision du 30.11) : calculs sans réseau.
// À partir de la forme 3D de chaque bâtiment (sommets en MN95, Est / Nord / altitude) on garde :
// - l'EMPRISE : le contour au sol (les murs qui touchent le bas du bâtiment) ;
// - le CUBE (prisme droit) : cette emprise, du bas du bâtiment jusqu'au point le plus haut du toit.
// Le prisme sert à la 3D (maquette comme une maquette IFC) ; l'emprise sert au plan 2D et au DXF.
// ⚠ Les altitudes sont celles de la tuile swisstopo (à valider : altitude nationale LN02 supposée).
import { pointDEtiquette, dansAnneau } from './cadastre.js';
import { sansPointsAlignes, rangerMaquette } from './ifc.js';

export const PREFIXE_BATIMENT = 'Bat-';
export const NOM_CALQUE_BATIMENTS = 'BATIMENTS';
export const NOM_CALQUE_HAUTEURS = 'BATIMENTS_HAUTEURS';
const BAS_DES_MURS = 2; // m : un mur compte comme « mur du bas » s'il commence à moins de 2 m du point le plus bas
const AIRE_MIN = 1; // m² : en dessous, ce n'est pas un bâtiment
const HAUTEUR_MIN = 0.3; // m : en dessous (dalle, auvent à plat), pas un cube

/** Aire d'un anneau [[x, y]…] (m², positive si l'anneau tourne à gauche). */
export function aireAnneau(anneau) {
  let aire = 0;
  for (let i = 0; i < anneau.length; i++) {
    const [x1, y1] = anneau[i];
    const [x2, y2] = anneau[(i + 1) % anneau.length];
    aire += x1 * y2 - x2 * y1;
  }
  return aire / 2;
}

/** Enveloppe convexe de points [[x, y]…] (méthode de la chaîne monotone), tournant à gauche. */
export function enveloppeConvexe(points) {
  const tries = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (tries.length < 3) return tries;
  const croix = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const bas = [];
  for (const p of tries) {
    while (bas.length >= 2 && croix(bas[bas.length - 2], bas[bas.length - 1], p) <= 0) bas.pop();
    bas.push(p);
  }
  const haut = [];
  for (const p of [...tries].reverse()) {
    while (haut.length >= 2 && croix(haut[haut.length - 2], haut[haut.length - 1], p) <= 0) haut.pop();
    haut.push(p);
  }
  return [...bas.slice(0, -1), ...haut.slice(0, -1)];
}

/**
 * Chaîne des segments [a, b] (numéros de points) en contours fermés ; renvoie le plus grand sous forme
 * de points [[x, y]…] (ou null s'il n'y a aucun contour fermé).
 */
function plusGrandContour(segments, points) {
  const voisins = new Map();
  for (const [p, q] of segments) {
    if (!voisins.has(p)) voisins.set(p, []);
    if (!voisins.has(q)) voisins.set(q, []);
    voisins.get(p).push(q);
    voisins.get(q).push(p);
  }
  const clef = (u, v) => (u < v ? `${u}|${v}` : `${v}|${u}`);
  const pris = new Set();
  let meilleur = null;
  for (const [depart, suivants] of voisins) {
    for (const premier of suivants) {
      if (pris.has(clef(depart, premier))) continue;
      const anneau = [depart];
      let avant = depart;
      let ici = premier;
      let ferme = false;
      pris.add(clef(depart, premier));
      for (let pas = 0; pas < 5000; pas++) {
        if (ici === depart) {
          ferme = true;
          break;
        }
        anneau.push(ici);
        const choix = (voisins.get(ici) ?? []).find((k) => k !== avant && !pris.has(clef(ici, k)));
        if (choix === undefined) break;
        pris.add(clef(ici, choix));
        avant = ici;
        ici = choix;
      }
      if (ferme && anneau.length >= 3) {
        const xy = anneau.map((k) => points[k]);
        if (!meilleur || Math.abs(aireAnneau(xy)) > Math.abs(aireAnneau(meilleur))) meilleur = xy;
      }
    }
  }
  return meilleur;
}

/**
 * Contour au sol d'un bâtiment : { anneau: [[est, nord]…] (tourne à gauche, sans point aligné), methode }.
 * - sommets : [E, N, Z, E, N, Z…] (m) ; triangles : [a, b, c…] (numéros de sommets).
 * Trois façons, dans cet ordre :
 *  1. « murs » : les murs (faces presque verticales) qui commencent près du point le plus bas donnent chacun
 *     un segment en plan ; les segments se chaînent en contours, le plus grand est l'emprise ;
 *  2. « toit » : si les murs ne se ferment pas (swisstopo n'a pas toujours les murs mitoyens), le contour du toit
 *     vu d'en haut (arêtes qui n'appartiennent qu'à un seul triangle de toit) ;
 *  3. « enveloppe » : en dernier recours, l'enveloppe convexe de tous les sommets (plus large que le bâtiment).
 */
export function empriseDuBatiment(sommets, triangles) {
  let zMin = Infinity;
  for (let k = 2; k < sommets.length; k += 3) if (sommets[k] < zMin) zMin = sommets[k];
  // Sommets au même endroit (à 3 cm près) = le même : les formes viennent de plusieurs morceaux dont les arrondis diffèrent d'un rien.
  const points = []; // numéro → [est, nord]
  const cellules = new Map(); // case de 5 cm → numéros
  const cle = (i) => {
    const e = sommets[i * 3];
    const n = sommets[i * 3 + 1];
    const ci = Math.floor(e / 0.05);
    const cj = Math.floor(n / 0.05);
    for (let di = -1; di <= 1; di++) {
      for (let dj = -1; dj <= 1; dj++) {
        for (const k of cellules.get(`${ci + di},${cj + dj}`) ?? []) {
          if (Math.hypot(points[k][0] - e, points[k][1] - n) < 0.03) return k;
        }
      }
    }
    points.push([e, n]);
    const clef = `${ci},${cj}`;
    if (!cellules.has(clef)) cellules.set(clef, []);
    cellules.get(clef).push(points.length - 1);
    return points.length - 1;
  };
  const segmentsMurs = new Map(); // « p|q » → [p, q]
  const aretesToit = new Map(); // « p|q » → [p, q, nombre de triangles de toit qui l'ont]
  const toitsVus = new Set();
  for (let t = 0; t + 2 < triangles.length; t += 3) {
    const [a, b, c] = [triangles[t], triangles[t + 1], triangles[t + 2]];
    const ux = sommets[b * 3] - sommets[a * 3];
    const uy = sommets[b * 3 + 1] - sommets[a * 3 + 1];
    const uz = sommets[b * 3 + 2] - sommets[a * 3 + 2];
    const vx = sommets[c * 3] - sommets[a * 3];
    const vy = sommets[c * 3 + 1] - sommets[a * 3 + 1];
    const vz = sommets[c * 3 + 2] - sommets[a * 3 + 2];
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    const longueur = Math.hypot(nx, ny, nz);
    if (longueur === 0) continue;
    const pente = nz / longueur;
    if (Math.abs(pente) <= 0.25) {
      // Mur
      if (Math.min(sommets[a * 3 + 2], sommets[b * 3 + 2], sommets[c * 3 + 2]) > zMin + BAS_DES_MURS) continue;
      for (const [p, q] of [[a, b], [b, c], [c, a]]) {
        const kp = cle(p);
        const kq = cle(q);
        if (kp !== kq) segmentsMurs.set(kp < kq ? `${kp}|${kq}` : `${kq}|${kp}`, [kp, kq]); // une arête verticale ne compte pas
      }
    } else if (pente > 0) {
      // Toit (face tournée vers le haut) : le même triangle reçu deux fois ne compte qu'une fois
      const k = [cle(a), cle(b), cle(c)];
      const signature = [...k].sort((x, y) => x - y).join('|');
      if (toitsVus.has(signature)) continue;
      toitsVus.add(signature);
      for (const [p, q] of [[k[0], k[1]], [k[1], k[2]], [k[2], k[0]]]) {
        if (p === q) continue;
        const cl = p < q ? `${p}|${q}` : `${q}|${p}`;
        const deja = aretesToit.get(cl);
        if (deja) deja[2]++;
        else aretesToit.set(cl, [p, q, 1]);
      }
    }
  }
  let anneau = plusGrandContour([...segmentsMurs.values()], points);
  let methode = 'murs';
  if (!anneau || Math.abs(aireAnneau(anneau)) < AIRE_MIN) {
    anneau = plusGrandContour([...aretesToit.values()].filter((x) => x[2] === 1), points);
    methode = 'toit';
  }
  if (!anneau || Math.abs(aireAnneau(anneau)) < AIRE_MIN) {
    const tous = [];
    for (let k = 0; k < sommets.length; k += 3) tous.push([sommets[k], sommets[k + 1]]);
    anneau = enveloppeConvexe(tous);
    methode = 'enveloppe';
  }
  if (aireAnneau(anneau) < 0) anneau = [...anneau].reverse();
  return { anneau: sansPointsAlignes(anneau, true), methode };
}

/** Altitudes du bâtiment : { bas (point le plus bas), haut (point le plus haut du toit) } (m). */
export function altitudesDuBatiment(sommets) {
  let bas = Infinity;
  let haut = -Infinity;
  for (let k = 2; k < sommets.length; k += 3) {
    if (sommets[k] < bas) bas = sommets[k];
    if (sommets[k] > haut) haut = sommets[k];
  }
  return { bas, haut };
}

/**
 * Bâtiments utilisables : un par forme reçue.
 * - formes : [{ sommets, triangles, uuid, type, nom, hauteurService }] (voir import/batiments.js)
 * - centre / rayon (optionnels) : on ne garde que les bâtiments dont le centre est dans le cercle.
 * Renvoie [{ nom ('Bat-1'…), uuid, type, anneau, bas, haut, hauteur (haut − bas), hauteurService, aire, methode ('murs', 'toit' ou 'enveloppe') }],
 * rangés du sud-ouest au nord-est ; les formes sans emprise (< 1 m²) sont ignorées et comptées dans `ignores`.
 */
export function batimentsDesFormes(formes, centre = null, rayon = null) {
  const vus = new Set();
  const liste = [];
  let ignores = 0;
  for (const f of formes) {
    if (f.uuid) {
      // Le même bâtiment reçu deux fois (tuiles voisines) : même identifiant et même hauteur. Un bâtiment à plusieurs
      // parties (même identifiant, hauteurs différentes) garde toutes ses parties.
      const cle = `${f.uuid}|${f.hauteurService ?? ''}|${f.sommets.length}`;
      if (vus.has(cle)) continue;
      vus.add(cle);
    }
    if (f.triangles.length < 12) {
      ignores++;
      continue;
    }
    const { anneau, methode } = empriseDuBatiment(f.sommets, f.triangles);
    const aire = aireAnneau(anneau);
    if (anneau.length < 3 || aire < AIRE_MIN) {
      ignores++;
      continue;
    }
    if (centre && rayon != null) {
      const [ce, cn] = pointDEtiquette(anneau);
      if (Math.hypot(ce - centre.est, cn - centre.nord) > rayon) continue;
    }
    const { bas, haut } = altitudesDuBatiment(f.sommets);
    if (haut - bas < HAUTEUR_MIN) {
      ignores++; // une dalle, un auvent à plat… : pas un bâtiment
      continue;
    }
    liste.push({ jeu: f.jeu ?? '', uuid: f.uuid ?? '', type: f.type ?? '', sommets: f.sommets, triangles: f.triangles, anneau, bas, haut, hauteur: haut - bas, hauteurService: f.hauteurService ?? null, aire, methode });
  }
  // Là où swissBUILDINGS3D 3.0 et 2.0 couvrent toutes les deux la zone : on garde la 3.0 (plus récente), on retire de la 2.0
  // les bâtiments dont le centre tombe dans un bâtiment de la 3.0.
  const troisieme = liste.filter((b) => b.jeu === '3');
  const aGarder = troisieme.length === 0 ? [...liste] : liste.filter((b) => b.jeu !== '2' || !troisieme.some((t) => dansAnneau(pointDEtiquette(b.anneau), t.anneau)));
  liste.length = 0;
  liste.push(...aGarder);
  liste.sort((a, b) => a.anneau[0][0] + a.anneau[0][1] - (b.anneau[0][0] + b.anneau[0][1]));
  liste.forEach((b, i) => {
    b.nom = `${PREFIXE_BATIMENT}${i + 1}`;
  });
  return { batiments: liste, ignores };
}

/** Triangles d'un polygone simple tournant à gauche (découpage « en oreilles ») : [a, b, c…] (numéros de sommets). */
export function trianglesDuPolygone(anneau) {
  const restants = anneau.map((_, i) => i);
  const sortie = [];
  const croix = (o, a, b) => (anneau[a][0] - anneau[o][0]) * (anneau[b][1] - anneau[o][1]) - (anneau[a][1] - anneau[o][1]) * (anneau[b][0] - anneau[o][0]);
  const dedans = (p, a, b, c) => croix(a, b, p) >= 0 && croix(b, c, p) >= 0 && croix(c, a, p) >= 0;
  let garde = 0;
  while (restants.length > 3 && garde++ < 10000) {
    let coupe = false;
    for (let k = 0; k < restants.length; k++) {
      const a = restants[(k + restants.length - 1) % restants.length];
      const b = restants[k];
      const c = restants[(k + 1) % restants.length];
      if (croix(a, b, c) <= 1e-12) continue; // angle rentrant ou plat
      if (restants.some((p) => p !== a && p !== b && p !== c && dedans(p, a, b, c))) continue;
      sortie.push(a, b, c);
      restants.splice(k, 1);
      coupe = true;
      break;
    }
    if (!coupe) break; // contour bizarre : on garde ce qui est fait
  }
  if (restants.length === 3) sortie.push(restants[0], restants[1], restants[2]);
  return sortie;
}

/**
 * Cube (prisme droit) d'un bâtiment : { sommets: [E, N, Z…], triangles } avec le dessous, le dessus
 * (plat, au point le plus haut) et les murs, faces tournées vers l'extérieur.
 */
export function prismeDuBatiment({ anneau, bas, haut }) {
  const n = anneau.length;
  const sommets = [];
  for (const [e, no] of anneau) sommets.push(e, no, bas);
  for (const [e, no] of anneau) sommets.push(e, no, haut);
  const plat = trianglesDuPolygone(anneau);
  const triangles = [];
  for (let t = 0; t < plat.length; t += 3) {
    triangles.push(plat[t], plat[t + 2], plat[t + 1]); // dessous : vers le bas
    triangles.push(n + plat[t], n + plat[t + 1], n + plat[t + 2]); // dessus : vers le haut
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    triangles.push(i, j, n + j, i, n + j, n + i);
  }
  return { sommets, triangles };
}

/**
 * Maquette 3D des bâtiments (même forme qu'une maquette IFC, un objet par bâtiment) : voir ifc.js rangerMaquette.
 * toitReel faux : un cube (prisme droit, toit plat au point le plus haut) ; vrai : la forme reçue de swisstopo (vrai toit).
 */
export function maquetteDesBatiments(batiments, { toitReel = false } = {}) {
  return rangerMaquette(
    batiments.map((b) => ({ type: 'BATIMENT', nom: b.nom, ...(toitReel && b.sommets ? { sommets: b.sommets, triangles: b.triangles } : prismeDuBatiment(b)) })),
    [],
  );
}

const mm = (v) => (Math.round(v * 1000) / 1000).toFixed(3);

/**
 * DXF 2D des emprises (plan DXF du projet) : polylignes fermées, calque BATIMENTS, et un texte « Bat-1 · bas 369.7 · haut 377.8 · H 8.1 m »
 * au centre de chaque bâtiment (calque BATIMENTS_HAUTEURS).
 */
export function dxfDesEmprises(batiments) {
  const s = ['0', 'SECTION', '2', 'ENTITIES'];
  for (const b of batiments) {
    s.push('0', 'POLYLINE', '8', NOM_CALQUE_BATIMENTS, '66', '1', '70', '1');
    for (const [e, n] of b.anneau) s.push('0', 'VERTEX', '8', NOM_CALQUE_BATIMENTS, '10', mm(e), '20', mm(n), '30', '0');
    s.push('0', 'SEQEND', '8', NOM_CALQUE_BATIMENTS);
    const [e, n] = pointDEtiquette(b.anneau);
    s.push('0', 'TEXT', '8', NOM_CALQUE_HAUTEURS, '10', mm(e), '20', mm(n), '30', '0', '40', '1.5', '1', `${b.nom} · bas ${b.bas.toFixed(1)} · haut ${b.haut.toFixed(1)} · H ${b.hauteur.toFixed(1)} m`, '72', '1', '73', '2', '11', mm(e), '21', mm(n), '31', '0');
  }
  s.push('0', 'ENDSEC', '0', 'EOF');
  return s.join('\n');
}

/**
 * DXF 3D des cubes (export, 3DFACE, calque BATIMENTS) à partir de la maquette (voir maquetteDesBatiments).
 * Coordonnées en mètres, MN95.
 */
export function dxf3dDesBatiments(maquette) {
  const s = ['0', 'SECTION', '2', 'ENTITIES'];
  const { origine } = maquette;
  for (const objet of maquette.objets) {
    const p = (i) => [mm(origine.est + objet.v[i * 3] / 1000), mm(origine.nord + objet.v[i * 3 + 1] / 1000), mm(objet.v[i * 3 + 2] / 1000)];
    for (let t = 0; t + 2 < objet.i.length; t += 3) {
      const [a, b, c] = [p(objet.i[t]), p(objet.i[t + 1]), p(objet.i[t + 2])];
      s.push('0', '3DFACE', '8', NOM_CALQUE_BATIMENTS);
      [a, b, c, c].forEach((q, k) => s.push(String(10 + k), q[0], String(20 + k), q[1], String(30 + k), q[2]));
    }
  }
  s.push('0', 'ENDSEC', '0', 'EOF');
  return s.join('\n');
}

/** Nom du plan : « Bâtiment Swisstopo 1 », ou le numéro libre suivant. */
export function nomDesBatiments() {
  // 0.411.0 (demande n° 59) : toujours le même plan « Bâtiments » ; une nouvelle zone s'y ajoute.
  return NOM_PLAN_BATIMENTS;
}

/** Nom du plan des bâtiments swisstopo (2D ; la 3D s'appelle « Bâtiments (3D) »). */
export const NOM_PLAN_BATIMENTS = 'Bâtiments';

/** Clé d'un bâtiment reçu (même bâtiment = même clé, d'un téléchargement à l'autre). */
export function cleBatiment(b) {
  return `${b.uuid ?? b.nom}|${b.hauteurService ?? ''}|${b.anneau?.length ?? 0}`;
}

/**
 * Bâtiments d'une nouvelle zone à ajouter au plan existant : ceux qui n'y sont pas encore (clé),
 * renommés à la suite (« Bat-8 » après « Bat-7 »).
 */
export function batimentsEnPlus(batiments, cles = new Set(), dernier = 0) {
  return batiments.filter((b) => !cles.has(cleBatiment(b))).map((b, i) => ({ ...b, nom: `${PREFIXE_BATIMENT}${dernier + i + 1}` }));
}
