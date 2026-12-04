// Position GPS écrite dans une photo (0.416.0, demande n° 78) : les téléphones et appareils photo rangent la latitude et
// la longitude (degrés WGS84) dans les données EXIF du fichier (JPEG, et aussi HEIC où le même bloc « Exif » est rangé).
// Lu ici sans bibliothèque : on cherche le bloc EXIF (en-tête TIFF), puis le répertoire GPS (balise 0x8825).

/** Cherche « Exif\0\0 » suivi d'un en-tête TIFF (« II*\0 » ou « MM\0* ») : position de l'en-tête, ou -1. */
function debutTiff(octets) {
  for (let i = 0; i + 10 < octets.length; i++) {
    if (octets[i] === 0x45 && octets[i + 1] === 0x78 && octets[i + 2] === 0x69 && octets[i + 3] === 0x66 && octets[i + 4] === 0 && octets[i + 5] === 0) {
      const t = i + 6;
      const ii = octets[t] === 0x49 && octets[t + 1] === 0x49 && octets[t + 2] === 0x2a && octets[t + 3] === 0;
      const mm = octets[t] === 0x4d && octets[t + 1] === 0x4d && octets[t + 2] === 0 && octets[t + 3] === 0x2a;
      if (ii || mm) return t;
    }
  }
  return -1;
}

/**
 * Position GPS d'une photo : { latitude, longitude } en degrés décimaux WGS84 (sud et ouest négatifs), ou null si la
 * photo n'en a pas. octets : Uint8Array du fichier.
 */
export function gpsDeLaPhoto(octets) {
  const t = debutTiff(octets);
  if (t < 0) return null;
  const vue = new DataView(octets.buffer, octets.byteOffset, octets.byteLength);
  const petit = octets[t] === 0x49; // « II » = petit-boutiste (Intel)
  const u16 = (p) => vue.getUint16(t + p, petit);
  const u32 = (p) => vue.getUint32(t + p, petit);
  const dans = (p, n) => t + p >= 0 && t + p + n <= octets.length;
  /** Entrées d'un répertoire (IFD) : Map balise → { type, nombre, valeur (position des données ou valeur courte) }. */
  const repertoire = (p) => {
    const entrees = new Map();
    if (!dans(p, 2)) return entrees;
    const n = u16(p);
    for (let i = 0; i < n && dans(p + 2 + i * 12, 12); i++) {
      const e = p + 2 + i * 12;
      entrees.set(u16(e), { type: u16(e + 2), nombre: u32(e + 4), valeur: e + 8 });
    }
    return entrees;
  };
  const ifd0 = repertoire(u32(4));
  const pointeurGps = ifd0.get(0x8825);
  if (!pointeurGps) return null;
  const gps = repertoire(u32(pointeurGps.valeur));
  const lettre = (balise) => {
    const e = gps.get(balise);
    return e ? String.fromCharCode(octets[t + e.valeur]) : '';
  };
  /** 3 fractions (degrés, minutes, secondes) → degrés décimaux. */
  const degres = (balise) => {
    const e = gps.get(balise);
    if (!e || e.type !== 5 || e.nombre < 3) return null;
    const p = u32(e.valeur);
    if (!dans(p, 24)) return null;
    const [d, m, s] = [0, 1, 2].map((k) => {
      const bas = u32(p + k * 8 + 4);
      return bas ? u32(p + k * 8) / bas : 0;
    });
    return d + m / 60 + s / 3600;
  };
  const lat = degres(2), lon = degres(4);
  if (lat == null || lon == null || (lat === 0 && lon === 0)) return null;
  return { latitude: lettre(1) === 'S' ? -lat : lat, longitude: lettre(3) === 'W' ? -lon : lon };
}
