// Export « Cadastre · Swisstopo · photo » en un clic (0.121.0) : un ZIP avec le DXF (voir pack-dxf.js)
// et la photo aérienne swisstopo en GeoTIFF (déjà placée en MN95, voir geotiff.js ; internet nécessaire).
import { nomFichierExport } from '../outils/nom-fichier.js';
import { zipper } from '../recap/xlsx.js';
import { genererDxfPaquet } from './pack-dxf.js';
import { octetsDxf } from './dxf-recale.js';
import { txtPoints } from './points.js';
import { emprisePhoto, fabriquerGeotiff, PIXELS_MAX } from './geotiff.js';
import { planDuCadastre } from '../plan/listes-points.js';
import { nomDeFichierProjet } from '../projet/projet.js';
import { genererDxfPlan } from './dxf-recale.js';
import { NOM_CALQUE_PARCELLES } from '../topo/cadastre.js';

/** Plan du cadastre sans les numéros de parcelles (calque CADASTRE_PARCELLES), pour l'export « sans numéros » (n° 62). */
export function sansNumerosDeParcelles(plan) {
  if (!plan?.contenu) return plan;
  return { ...plan, contenu: { ...plan.contenu, textes: (plan.contenu.textes ?? []).filter((t) => plan.calques[t.c]?.nom !== NOM_CALQUE_PARCELLES) } };
}

/** Ce que le projet peut donner : { cadastres: [{ leve, plan }], surfaces (swisstopo) }. */
export function contenuDuPaquet(projet) {
  return {
    cadastres: projet.leves.filter((l) => l.cadastre).map((leve) => ({ leve, plan: planDuCadastre(projet, leve) })),
    surfaces: projet.surfaces.filter((s) => s.type === 'swisstopo'),
    // 0.377.0 : bâtiments swisstopo (plans 2D « Bâtiment Swisstopo N », pas les maquettes 3D)
    batiments: (projet.plansDxf ?? []).filter((p) => p.batiments && !p.contenu?.maquette && p.contenu),
  };
}

/**
 * Fabrique le ZIP. options : { cadastre, swisstopo, photo (cases cochées), marge (m), resolution (m) }.
 * trianglesDe(surface) : triangles de la surface ; pointsDe(surface) : ses points ; dire(texte) : avancement.
 * Renvoie { blob, nom } ou { erreur }.
 */
export async function fabriquerPaquet(projet, options, { trianglesDe, pointsDe, dire = () => {} }) {
  const { cadastres, surfaces, batiments } = contenuDuPaquet(projet);
  const cadastresVoulus = options.cadastre ? cadastres : [];
  // 0.377.0 (demande du 30.11) : plusieurs surfaces Swisstopo : celle choisie (options.surfaceId ; vide = toutes)
  const surfacesVoulues = options.swisstopo ? surfaces.filter((s) => !options.surfaceId || s.id === options.surfaceId) : [];
  const batimentsVoulus = options.batiments ? batiments : [];
  if (cadastresVoulus.length + surfacesVoulues.length + batimentsVoulus.length === 0) return { erreur: 'Rien à exporter : coche le cadastre, la surface Swisstopo ou les bâtiments (ou importe-les d\'abord).' };
  const fichiers = [];
  const base = nomDeFichierProjet(projet);
  const nomPaquet = nomFichierExport(base, 'cadastre_swisstopo');
  // Surface Swisstopo : en TXT (points, au départ) ou en DXF (faces 3D, dans le même DXF que le cadastre).
  const surfaceEnDxf = options.formatSurface === 'dxf';
  // Cadastre : les lignes seulement ; les points (CAD-n) sur demande.
  // 0.411.0 (n° 62) : numéros de parcelles au choix (case « Avec les numéros des parcelles », cochée au départ).
  const pourDxf = cadastresVoulus.map(({ leve, plan }) => ({ leve: options.cadastrePoints ? leve : { ...leve, points: [] }, plan: options.cadastreNumeros === false ? sansNumerosDeParcelles(plan) : plan }));
  const dxfSurface = surfaceEnDxf ? surfacesVoulues : [];
  const contenuDxf = pourDxf.some(({ leve, plan }) => plan || leve.points.length > 0) || dxfSurface.length > 0;
  if (contenuDxf) {
    dire('DXF : écriture…');
    const texte = genererDxfPaquet({
      cadastres: pourDxf,
      swisstopo: dxfSurface.map((s) => ({ triangles: trianglesDe(s) ?? [] })),
    });
    fichiers.push([`${nomPaquet}.dxf`, octetsDxf(texte)]);
  }
  if (surfacesVoulues.length > 0 && !surfaceEnDxf) {
    const points = surfacesVoulues.flatMap((s) => pointsDe(s) ?? []);
    fichiers.push([`${base}_swisstopo_points.txt`, new TextEncoder().encode(txtPoints(points))]);
  }
  // Bâtiments : un DXF par plan de bâtiments (emprises, nom, altitudes), en MN95.
  for (const b of batimentsVoulus) fichiers.push([`${nomFichierExport(base, String(b.nom).replace(/\s+/g, '_'))}.dxf`, octetsDxf(genererDxfPlan(b))]);
  if (fichiers.length === 0) return { erreur: 'Rien à exporter : le cadastre n\'a pas de lignes (coche « Points du cadastre » si tu veux ses points).' };
  if (options.photo) {
    // La photo couvre tous les points exportés (cadastre et surface), avec la marge choisie.
    const points = [...cadastresVoulus.flatMap(({ leve }) => leve.points), ...surfacesVoulues.flatMap((s) => pointsDe(s) ?? []),
      ...batimentsVoulus.flatMap((b) => (b.contenu?.traits ?? []).flatMap((t) => [0, 2].filter((i) => t.p.length > i).map((i) => ({ est: (b.origine?.est ?? 0) + t.p[i], nord: (b.origine?.nord ?? 0) + t.p[i + 1] }))))];
    const emprise = emprisePhoto(points, options.marge, options.resolution);
    if (!emprise) return { erreur: 'Photo aérienne : aucun point sur lequel la placer.' };
    if (emprise.largeur * emprise.hauteur > PIXELS_MAX) {
      return { erreur: `Photo aérienne trop grande (${emprise.largeur} × ${emprise.hauteur} pixels) : choisis un pixel plus grand ou une marge plus petite.` };
    }
    try {
      const blob = await fabriquerGeotiff(emprise, options.resolution, (fait, total) => dire(`Photo aérienne : morceau ${fait} / ${total}…`));
      fichiers.push([`${base}_swissimage.tif`, new Uint8Array(await blob.arrayBuffer())]);
    } catch (erreur) {
      return { erreur: `Photo aérienne impossible (pas de connexion ?) : ${erreur.message}` };
    }
  }
  dire('ZIP : assemblage…');
  return { blob: new Blob([zipper(fichiers)], { type: 'application/zip' }), nom: `${nomPaquet}.zip` };
}
