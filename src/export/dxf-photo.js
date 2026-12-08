// DXF + photo aérienne swisstopo dans un seul ZIP (0.474.0, demande n° 147) : le DXF en R2000 avec la photo liée (IMAGE),
// la photo en JPG et son fichier de position .jgw. Internet nécessaire (service WMS de swisstopo, voir geotiff.js).
import { zipper } from '../recap/xlsx.js';
import { fabriquerJpeg } from './geotiff.js';
import { versR2000, empriseDuDxf, imageLiee, fichierDePosition } from './dxf-image.js';
import { octetsDxf } from './dxf-recale.js';

const encodeur = new TextEncoder();

/**
 * texte : DXF R12 de Topo ; nom : nom du fichier sans extension ; marge (m) autour du dessin ; pixel (m).
 * dire(texte) : messages d'avancement. Renvoie { blob (ZIP), nom, resume } ; erreur compréhensible si c'est impossible.
 */
export async function zipDxfAvecPhoto(texte, nom, { marge = 30, pixel = 0.25 } = {}, dire = () => {}) {
  const emprise = empriseDuDxf(texte, marge, pixel);
  if (!emprise) throw new Error('Photo aérienne : le DXF n\'a aucune coordonnée');
  const jpg = `${nom}_photo.jpg`;
  let photo;
  try {
    photo = await fabriquerJpeg(emprise, pixel, (fait, total) => dire(`Photo aérienne : morceau ${fait} / ${total}…`));
  } catch (erreur) {
    throw new Error(`Photo aérienne impossible (pas de connexion ?) : ${erreur.message}`);
  }
  const dxf = versR2000(texte, [imageLiee(emprise, jpg, pixel)]);
  const fichiers = [
    [`${nom}.dxf`, octetsDxf(dxf)], // Windows-1252 comme les autres DXF (accents)
    [jpg, new Uint8Array(await photo.arrayBuffer())],
    [`${nom}_photo.jgw`, encodeur.encode(fichierDePosition({ estMin: emprise.estMin, nordMax: emprise.nordMax, pixel }))],
  ];
  const largeur = Math.round(emprise.estMax - emprise.estMin);
  const hauteur = Math.round(emprise.nordMax - emprise.nordMin);
  return {
    blob: new Blob([zipper(fichiers)], { type: 'application/zip' }),
    nom: `${nom}.zip`,
    resume: `ZIP : DXF (photo liée, garder le JPG à côté) + photo ${largeur} × ${hauteur} m (JPG + JGW, MN95, source swisstopo)`,
  };
}
