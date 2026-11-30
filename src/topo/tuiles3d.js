// Tuiles 3D de swisstopo (« 3D Tiles », Cesium) : calculs sans réseau, pour l'import des bâtiments
// (swissBUILDINGS3D). Le service donne un index (tileset.json) qui descend vers de petites tuiles
// .b3dm : une forme 3D (glTF compressé Draco) + un tableau d'attributs par bâtiment (hauteur…).
// Les tuiles sont en coordonnées mondiales (ECEF, WGS84) : ici on les ramène en MN95 (Est, Nord, altitude).
// ⚠ Conversion WGS84 → MN95 = formules approchées de swisstopo (~1 m) : bonne pour afficher, pas pour implanter.

const A = 6378137; // m : demi grand axe WGS84
const APLATISSEMENT = 1 / 298.257223563;
const E2 = APLATISSEMENT * (2 - APLATISSEMENT);

/** Position mondiale (ECEF, m) d'un point en degrés WGS84 et hauteur (m). */
export function ecefDe(longitude, latitude, hauteur = 0) {
  const lo = (longitude * Math.PI) / 180;
  const la = (latitude * Math.PI) / 180;
  const N = A / Math.sqrt(1 - E2 * Math.sin(la) ** 2);
  return [(N + hauteur) * Math.cos(la) * Math.cos(lo), (N + hauteur) * Math.cos(la) * Math.sin(lo), (N * (1 - E2) + hauteur) * Math.sin(la)];
}

/** Degrés WGS84 et hauteur (m) d'une position mondiale (ECEF, m) : { longitude, latitude, hauteur }. */
export function wgs84De(x, y, z) {
  const p = Math.hypot(x, y);
  let la = Math.atan2(z, p * (1 - E2));
  for (let i = 0; i < 5; i++) {
    const N = A / Math.sqrt(1 - E2 * Math.sin(la) ** 2);
    la = Math.atan2(z, p * (1 - (E2 * N) / (N + p / Math.cos(la) - N)));
  }
  const N = A / Math.sqrt(1 - E2 * Math.sin(la) ** 2);
  return { longitude: (Math.atan2(y, x) * 180) / Math.PI, latitude: (la * 180) / Math.PI, hauteur: p / Math.cos(la) - N };
}

/**
 * MN95 (Est, Nord) d'un point en degrés WGS84 : formules approchées de swisstopo (précises à ~1 m).
 * Renvoie { est, nord }.
 */
export function mn95De(longitude, latitude) {
  const phi = (latitude * 3600 - 169028.66) / 10000;
  const lambda = (longitude * 3600 - 26782.5) / 10000;
  const est = 2600072.37 + 211455.93 * lambda - 10938.51 * lambda * phi - 0.36 * lambda * phi * phi - 44.54 * lambda ** 3;
  const nord = 1200147.07 + 308807.95 * phi + 3745.25 * lambda * lambda + 76.63 * phi * phi - 194.56 * lambda * lambda * phi + 119.79 * phi ** 3;
  return { est, nord };
}

/**
 * Zone à couvrir pour parcourir l'index : { ecef (centre), rayon (m), region (degrés) }.
 * centre : { est, nord } MN95 ; versWgs84 : fonction (est, nord) → { longitude, latitude } (voir swisstopo.js).
 */
export function zoneDesTuiles(centre, rayon, versWgs84) {
  const { longitude, latitude } = versWgs84(centre.est, centre.nord);
  const marge = 100; // m : les formules approchées ne sont justes qu'à ~1 m, et une tuile déborde
  const r = rayon + marge;
  const dLat = r / 111000;
  const dLon = r / (111000 * Math.cos((latitude * Math.PI) / 180));
  return { ecef: ecefDe(longitude, latitude, 0), rayon: r, region: { ouest: longitude - dLon, est: longitude + dLon, sud: latitude - dLat, nord: latitude + dLat } };
}

/** Le volume d'un nœud (box, region ou sphere du tileset) touche-t-il la zone ? Sans volume connu : oui (prudent). */
export function noeudToucheLaZone(noeud, zone) {
  const volume = noeud?.boundingVolume ?? {};
  if (volume.box) {
    const b = volume.box;
    const d = [zone.ecef[0] - b[0], zone.ecef[1] - b[1], zone.ecef[2] - b[2]];
    let hors = 0;
    for (let a = 0; a < 3; a++) {
      const axe = [b[3 + a * 3], b[4 + a * 3], b[5 + a * 3]];
      const longueur = Math.hypot(...axe);
      if (longueur === 0) continue;
      const t = Math.abs((d[0] * axe[0] + d[1] * axe[1] + d[2] * axe[2]) / longueur);
      if (t > longueur) hors += (t - longueur) ** 2;
    }
    return Math.sqrt(hors) <= zone.rayon;
  }
  if (volume.region) {
    const [ouest, sud, est, nord] = volume.region.slice(0, 4).map((v) => (v * 180) / Math.PI);
    const r = zone.region;
    return !(est < r.ouest || ouest > r.est || nord < r.sud || sud > r.nord);
  }
  if (volume.sphere) {
    const s = volume.sphere;
    return Math.hypot(zone.ecef[0] - s[0], zone.ecef[1] - s[1], zone.ecef[2] - s[2]) <= s[3] + zone.rayon;
  }
  return true;
}

/**
 * Parcourt un tileset (JSON déjà lu) : renvoie { tuiles: [adresses relatives .b3dm / .glb], sousIndex: [adresses relatives .json] }
 * pour les nœuds qui touchent la zone. L'appelant lit les sous-index et recommence.
 */
export function contenusDuTileset(tileset, zone) {
  const tuiles = [];
  const sousIndex = [];
  const visiter = (noeud) => {
    if (!noeudToucheLaZone(noeud, zone)) return;
    const uri = noeud.content?.uri ?? noeud.content?.url;
    if (uri) (/\.json(\?|$)/i.test(uri) ? sousIndex : tuiles).push(uri);
    for (const enfant of noeud.children ?? []) visiter(enfant);
  };
  if (tileset?.root) visiter(tileset.root);
  return { tuiles, sousIndex };
}

/**
 * Lit une tuile .b3dm : { rtc (centre de la tuile, ECEF), lot (attributs par bâtiment), gltf (JSON), bin (octets du glTF) }.
 * Erreur claire si ce n'est pas une tuile b3dm.
 */
export function lireB3dm(octets) {
  if (octets.length < 28 || String.fromCharCode(...octets.subarray(0, 4)) !== 'b3dm') throw new Error('tuile 3D illisible (pas un fichier b3dm)');
  const dv = new DataView(octets.buffer, octets.byteOffset, octets.byteLength);
  const tailleTableJson = dv.getUint32(12, true);
  const tailleTableBin = dv.getUint32(16, true);
  const tailleLotJson = dv.getUint32(20, true);
  const tailleLotBin = dv.getUint32(24, true);
  const texte = (debut, longueur) => (longueur > 0 ? JSON.parse(new TextDecoder().decode(octets.subarray(debut, debut + longueur))) : {});
  let o = 28;
  const table = texte(o, tailleTableJson);
  o += tailleTableJson + tailleTableBin;
  const lot = texte(o, tailleLotJson);
  o += tailleLotJson + tailleLotBin;
  const glb = octets.subarray(o);
  if (glb.length < 20 || String.fromCharCode(...glb.subarray(0, 4)) !== 'glTF') throw new Error('tuile 3D : forme glTF absente');
  const dg = new DataView(glb.buffer, glb.byteOffset, glb.byteLength);
  const longueurJson = dg.getUint32(12, true);
  const gltf = JSON.parse(new TextDecoder().decode(glb.subarray(20, 20 + longueurJson)));
  const debutBin = 20 + longueurJson;
  const bin = debutBin + 8 <= glb.length ? glb.subarray(debutBin + 8, debutBin + 8 + dg.getUint32(debutBin, true)) : new Uint8Array(0);
  return { rtc: table.RTC_CENTER ?? [0, 0, 0], lot, gltf, bin };
}

/** Matrice 4×4 (colonnes, comme glTF) d'un nœud glTF : matrix, ou translation / rotation (quaternion) / échelle. */
export function matriceDuNoeud(noeud) {
  if (noeud.matrix) return noeud.matrix.slice();
  const [x, y, z, w] = noeud.rotation ?? [0, 0, 0, 1];
  const [sx, sy, sz] = noeud.scale ?? [1, 1, 1];
  const [tx, ty, tz] = noeud.translation ?? [0, 0, 0];
  return [
    (1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0,
    tx, ty, tz, 1,
  ];
}

/**
 * Position d'un sommet de la forme 3D en MN95 : { est, nord, altitude }.
 * m : matrice du nœud ; rtc : centre de la tuile ; (x, y, z) : sommet de la forme.
 * Le glTF est « Y vers le haut » : on le tourne en « Z vers le haut » (x, −z, y) avant d'ajouter le centre de la tuile.
 */
export function sommetEnMn95(m, rtc, x, y, z) {
  const gx = m[0] * x + m[4] * y + m[8] * z + m[12];
  const gy = m[1] * x + m[5] * y + m[9] * z + m[13];
  const gz = m[2] * x + m[6] * y + m[10] * z + m[14];
  const w = wgs84De(gx + rtc[0], -gz + rtc[1], gy + rtc[2]);
  const { est, nord } = mn95De(w.longitude, w.latitude);
  return { est, nord, altitude: w.hauteur };
}
