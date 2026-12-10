// Export « Photos » de la page Exporter (0.498.0, demande n° 171) : un fichier ZIP avec chaque photo en JPG, nommée
// comme son point, et un tableau CSV (photos.csv) qui dit pour chaque photo : fichier, liste, point, Est, Nord,
// altitude, type, nature, remarque, légende. Ici : seulement les noms et le tableau (pas d'écran, pas d'image).

/** Nom de fichier sûr : lettres sans accent, chiffres, point, tiret ; le reste devient « _ » ; « photo » si vide. */
export function nomDeFichierSur(texte) {
  const net = String(texte ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9.-]+/g, '_').replace(/^[_.]+|[_.]+$/g, '');
  return net || 'photo';
}

/** Un champ CSV : entre guillemets s'il contient un point-virgule, un guillemet ou un retour à la ligne. */
const champ = (valeur) => {
  const texte = String(valeur ?? '');
  return /[;"\r\n]/.test(texte) ? `"${texte.replaceAll('"', '""')}"` : texte;
};

/** Nombre à 3 décimales (mètres), jamais « -0.000 » ; vide si inconnu. */
const fixe3 = (valeur) => {
  if (typeof valeur !== 'number' || !Number.isFinite(valeur)) return '';
  const texte = valeur.toFixed(3);
  return /^-0\.0+$/.test(texte) ? texte.slice(1) : texte;
};

export const TITRES_PHOTOS = ['Fichier', 'Liste', 'Point', 'Est', 'Nord', 'Altitude', 'Type', 'Nature', 'Remarque', 'Légende'];

/**
 * Prépare l'export. listes : [{ titre, points: [{ nom, est, nord, altitude, chantier? }], photos: [{ point?, legendePhoto?,
 * legende?, image }] }]. Renvoie { fichiers: [{ nom (« P-CH-1.jpg »), photo }], csv (texte, séparateur « ; ») }.
 * Une photo sans point (photo de tout le levé) s'appelle « <liste>_photo ». Deux photos du même nom : « -2 », « -3 »…
 */
export function preparerExportPhotos(listes) {
  const pris = new Map(); // nom de base → nombre déjà utilisé
  const fichiers = [];
  const lignes = [TITRES_PHOTOS];
  for (const liste of listes) {
    const parNom = new Map((liste.points ?? []).map((p) => [p.nom, p]));
    for (const photo of liste.photos ?? []) {
      if (!photo?.image) continue;
      const point = photo.point ? parNom.get(photo.point) : null;
      const base = nomDeFichierSur(point ? point.nom : `${liste.titre}_photo`);
      const rang = (pris.get(base.toLowerCase()) ?? 0) + 1;
      pris.set(base.toLowerCase(), rang);
      const nom = `${base}${rang > 1 ? `-${rang}` : ''}.jpg`;
      fichiers.push({ nom, photo });
      const c = point?.chantier ?? {};
      lignes.push([
        nom, liste.titre ?? '', point?.nom ?? '', fixe3(point?.est), fixe3(point?.nord), fixe3(point?.altitude),
        c.libelleNom || c.libelle || '', c.nature ?? '', c.remarque ?? (point?.annotation?.remarques ?? []).join(' | '), photo.legendePhoto ?? photo.legende ?? '',
      ]);
    }
  }
  return { fichiers, csv: lignes.map((l) => l.map(champ).join(';')).join('\r\n') + '\r\n' };
}

/** Octets d'une image « data:image/jpeg;base64,… » (Uint8Array) ; null si ce n'est pas une image en base 64. */
export function octetsDeLImage(image) {
  const debut = String(image ?? '').match(/^data:image\/[a-z+]+;base64,/i);
  if (!debut) return null;
  const binaire = atob(image.slice(debut[0].length));
  const octets = new Uint8Array(binaire.length);
  for (let i = 0; i < binaire.length; i++) octets[i] = binaire.charCodeAt(i);
  return octets;
}
