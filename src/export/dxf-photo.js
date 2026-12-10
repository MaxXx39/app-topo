// DXF + photo aérienne swisstopo dans un seul ZIP (0.474.0, demande n° 147) : le DXF en R2000 avec la photo liée (IMAGE),
// la photo en JPG et son fichier de position .jgw. Internet nécessaire (service WMS de swisstopo, voir geotiff.js).
import { zipper } from '../recap/xlsx.js';
import { fabriquerJpeg } from './geotiff.js';
import { versR2000, emprisesDuDxf, imageLiee, fichierDePosition } from './dxf-image.js';
import { octetsDxf } from './dxf-recale.js';

const encodeur = new TextEncoder();

/**
 * texte : DXF R12 de Topo ; nom : nom du fichier sans extension ; marge (m) autour du dessin ; pixel (m).
 * dire(texte) : messages d'avancement. Renvoie { blob (ZIP), nom, resume } ; erreur compréhensible si c'est impossible.
 */
export async function zipDxfAvecPhoto(texte, nom, { marge = 30, pixel = 0.25 } = {}, dire = () => {}) {
  // 0.503.0 (n° 177) : une photo par groupe de données (plus une seule photo énorme quand les données sont éloignées).
  const emprises = emprisesDuDxf(texte, marge, pixel);
  if (!emprises.length) throw new Error('Photo aérienne : le DXF n\'a aucune coordonnée');
  const plusieurs = emprises.length > 1;
  const fichiers = [];
  const images = [];
  for (const [i, emprise] of emprises.entries()) {
    const base = plusieurs ? `${nom}_photo-${i + 1}` : `${nom}_photo`;
    const quelle = plusieurs ? `Photo aérienne ${i + 1} / ${emprises.length}` : 'Photo aérienne';
    let photo;
    try {
      photo = await fabriquerJpeg(emprise, pixel, (fait, total) => dire(`${quelle} : morceau ${fait} / ${total}…`));
    } catch (erreur) {
      throw new Error(`${quelle} impossible (pas de connexion ?) : ${erreur.message}`);
    }
    images.push(imageLiee(emprise, `${base}.jpg`, pixel));
    fichiers.push([`${base}.jpg`, new Uint8Array(await photo.arrayBuffer())]);
    fichiers.push([`${base}.jgw`, encodeur.encode(fichierDePosition({ estMin: emprise.estMin, nordMax: emprise.nordMax, pixel }))]);
  }
  fichiers.unshift([`${nom}.dxf`, octetsDxf(versR2000(texte, images))]); // Windows-1252 comme les autres DXF (accents)
  const taille = (e) => `${Math.round(e.estMax - e.estMin)} × ${Math.round(e.nordMax - e.nordMin)} m`;
  return {
    blob: new Blob([zipper(fichiers)], { type: 'application/zip' }),
    nom: `${nom}.zip`,
    resume: plusieurs
      ? `ZIP : DXF (photos liées, garder les JPG à côté) + ${emprises.length} photos, une par groupe de données (JPG + JGW, MN95, source swisstopo)`
      : `ZIP : DXF (photo liée, garder le JPG à côté) + photo ${taille(emprises[0])} (JPG + JGW, MN95, source swisstopo)`,
  };
}
