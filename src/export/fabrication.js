// Fabrication du fichier de la fenêtre « Exporter » (0.403.0, demande n° 39) : TOUT ce qui est coché, dans UN SEUL
// fichier du format choisi (décision d20) :
// - PDF : le plan (levés, volumes, dessins, coupes, fond), puis les tableaux des points, puis les contrôles ;
// - DXF : un calque par liste de points (préfixe = nom de la liste), les surfaces / dessins / parcelles, les plans du projet ;
// - CSV : les points dans un seul tableau (colonne « Liste »), puis volumes, contrôles, implantations ; TXT : les points ;
// - LandXML : les surfaces ;
// - Image (0.404.0) : les coupes et les vues 3D cochées, l'une sous l'autre dans une seule image PNG.
// 0.404.0 (étape 2) : un élément venu d'une appli (vue 3D, mesure rapide, plan de chantier…) porte sa propre fabrication :
// element.fabriquer = { pdf, dxf, png } → fonction ({ selection, dire }) qui renvoie un Blob (PDF, PNG), un texte (DXF)
// ou { contenu, avertissement }. Ses morceaux viennent après ceux du projet.
// Les morceaux viennent des exports d'avant (creerPdf, pdfPoints, genererDxf…) ; « sources » est donné par main.js.
import { genererDxf, genererDxfMesures } from './dxf.js';
import { genererCsv, genererCsvMesures } from './csv.js';
import { octetsDxf } from './dxf-recale.js';
import { txtPoints } from './points.js';
import { fusionnerDxf, csvListesReunies, assemblerCsv, fusionnerPdf, empilerImages, coupesACote } from './assemblage.js';
import { contenuDuNom } from './categories-export.js';
import { lireCalquesPdf, dateSuisse, reglagesPhoto, infosBlocsDxf } from './ecran.js';
import { zipDxfAvecPhoto } from './dxf-photo.js';
import { lireMiseEnPage, texteFeuille } from './mise-en-page.js';
import { lireCartouche } from './cartouche.js';
import { ecrireLandXML, geometrieDeSurface } from '../topo/landxml.js';
import { dxfReseaux, csvReseaux } from './reseaux-export.js';
import { csvMetre } from '../topo/metre.js';
import { plageAltitudes, equidistanceAuto } from '../topo/courbes.js';

/**
 * sources (main.js) :
 * - donneesPlan(selection) : { nomProjet, stocks, resultats, comparaisons, volumes, levesSeuls, dessinSurfaces, points,
 *   fichierPoints, parcelles, dessins, photos, cartouche, coupes } (comme l'ancien « Plan et volumes ») ;
 * - liste(id) : { titre, points, roles, photos, chantier } d'une liste de points ou d'un dessin (null si inconnue) ;
 * - photosAvecDessins(photos) (promesse) ; pointsDesSurfaces(stocks) : points des levés des surfaces (contours du DXF) ;
 * - pdfControles() (promesse d'un Blob), csvControles(), csvImplantations() ;
 * - planDxf(id) : { texte (DXF R12), avertissement } d'un plan du projet ;
 * - dxfCoupes(ids) : texte DXF des coupes (à plat) ; imageCoupe(id) (promesse d'un Blob PNG) ;
 * - mesures(ids) : { mesures: [{ mesure, resultat }] (calculées), points } ; reseaux(ids) ; postesMetre() (0.405.0) ;
 * - nomFichier(contenu, date) : nom sans extension (modèle affaire_contenu_date).
 * Renvoie { blob, nom, resume, quandFerme, avertissement } ; une erreur (Error) dit pourquoi rien n'est fabriqué.
 */
export async function fabriquerExport({ format, selection, categories, conteneur, sources, dire = () => {} }) {
  const coches = (cle) => (categories.find((c) => c.cle === cle)?.elements ?? []).filter((e) => selection.has(e.id)).map((e) => e.id);
  const date = lireCartouche(conteneur).date;
  const nom = sources.nomFichier(contenuDuNom(categories, selection), date);
  const listes = () => [...coches('listes'), ...coches('dessins')].map((id) => sources.liste(id)).filter((l) => l?.points?.length);
  const avertissements = [];
  // Éléments des applis cochés qui savent se fabriquer dans ce format (dans l'ordre de la liste).
  const elementsApplis = categories.flatMap((c) => c.elements).filter((e) => selection.has(e.id) && typeof e.fabriquer?.[format] === 'function');
  async function morceauxApplis() {
    const morceaux = [];
    for (const e of elementsApplis) {
      dire(`${e.nom}…`);
      const r = await e.fabriquer[format]({ selection, dire });
      const contenu = r?.contenu ?? r;
      if (r?.avertissement) avertissements.push(r.avertissement);
      if (contenu) morceaux.push({ contenu, element: e });
    }
    return morceaux;
  }
  const avertissement = () => avertissements.join(' ') || null;

  if (format === 'pdf') return fabriquerPdf();
  if (format === 'dxf') return fabriquerDxf();
  if (format === 'csv' || format === 'txt') return fabriquerTableaux();
  if (format === 'png') return fabriquerImage();
  if (format === 'photos') return fabriquerPhotos();
  if (format === 'landxml') return fabriquerLandXml();
  throw new Error('Ce format ne se fabrique pas ici.');

  /**
   * 0.498.0 (n° 171) : photos des points des listes cochées (et des points de contrôle) : un ZIP avec chaque photo en
   * JPG, nommée comme son point (dessins incrustés), et « photos.csv » (point, Est, Nord, altitude, type, remarque…).
   */
  async function fabriquerPhotos() {
    const lesListes = [...listes(), ...(coches('controles').length ? [sources.liste('controle:points')] : [])].filter((l) => l?.photos?.length);
    if (!lesListes.length) throw new Error('Aucune photo de point dans ce qui est coché.');
    dire('Préparation des photos…');
    const { preparerExportPhotos, octetsDeLImage } = await import('../topo/export-photos.js');
    const { zipper } = await import('../recap/xlsx.js');
    for (const l of lesListes) l.photos = await sources.photosAvecDessins(l.photos);
    const { fichiers, csv } = preparerExportPhotos(lesListes);
    const dansLeZip = [];
    let illisibles = 0;
    for (const f of fichiers) {
      const octets = octetsDeLImage(f.photo.image);
      if (octets) dansLeZip.push([f.nom, octets]);
      else illisibles += 1;
    }
    if (!dansLeZip.length) throw new Error('Aucune photo lisible dans ce qui est coché.');
    if (illisibles) avertissements.push(`${illisibles} photo(s) illisible(s), pas dans le fichier.`);
    dansLeZip.push(['photos.csv', new TextEncoder().encode('\ufeff' + csv)]);
    return { blob: new Blob([zipper(dansLeZip)], { type: 'application/zip' }), nom: `${nom}.zip`, resume: `${dansLeZip.length - 1} photo(s) et le tableau photos.csv`, avertissement: avertissement() };
  }

  async function fabriquerPdf() {
    const morceaux = [];
    let resume = null;
    const champ = (cle) => conteneur.querySelector(`[data-champ="${cle}"]`)?.checked !== false;
    const avecPlan = champ('pdf-plan');
    const donnees = sources.donneesPlan(avecPlan ? selection : new Set());
    const rienAuPlan = !donnees.resultats.length && !donnees.comparaisons.length && !donnees.points.length && !donnees.dessins.length && !donnees.levesSeuls.length;
    // 0.404.0 : des coupes seules (rien d'autre sur le plan) = seulement leurs feuilles, comme l'ancien export de la fenêtre Coupe.
    const coupesSeules = rienAuPlan ? sources.donneesPlan(new Set(coches('coupes'))).coupes : [];
    if (coupesSeules.length) {
      const { creerPdfCoupes } = await import('./pdf.js');
      const doc = creerPdfCoupes({ coupes: coupesSeules, cartouche: { ...donnees.cartouche, dessinePar: lireCartouche(conteneur).dessinePar || donnees.cartouche.dessinePar } });
      if (doc) morceaux.push(doc.output('blob'));
      else avertissements.push('Rien à dessiner dans les coupes (aucune surface, aucun point ni objet traversé).');
    } else if (avecPlan && !rienAuPlan) {
      dire('Préparation du plan…');
      // La bibliothèque PDF n'est chargée qu'au premier export (l'appli démarre plus vite).
      const { creerPdf } = await import('./pdf.js');
      const calques = { ...lireCalquesPdf(conteneur), photo: selection.has('fond:photo'), cadastre: selection.has('fond:cadastre'), dessinerPlans: sources.dessinerPlans?.(selection) };
      const cartouche = lireCartouche(conteneur);
      const { document, echelle, format: papier, orientation, messageFond } = await creerPdf({
        ...donnees,
        parcelles: selection.has('fond:parcelles') ? donnees.parcelles ?? [] : [],
        calques,
        cartouche: { affaire: donnees.cartouche.affaire ?? '', lieu: donnees.cartouche.lieu ?? '', date: dateSuisse(cartouche.date), dessinePar: cartouche.dessinePar, fichierPoints: donnees.fichierPoints },
        ...lireMiseEnPage(conteneur),
      });
      morceaux.push(document.output('blob'));
      resume = texteFeuille(papier, orientation, echelle);
      if (messageFond) avertissements.push(messageFond);
    }
    if (champ('pdf-tableaux')) {
      const { pdfPoints } = await import('./pdf-points.js');
      const avecPhotos = conteneur.querySelector('[data-calque="photos"]')?.checked !== false;
      for (const l of listes()) {
        dire(`Tableau « ${l.titre} »…`);
        morceaux.push(pdfPoints({ titre: l.titre, points: l.points, roles: l.roles, cartouche: { affaire: donnees.cartouche.affaire ?? '', date: dateSuisse(date), dessinePar: lireCartouche(conteneur).dessinePar }, photos: avecPhotos && l.photos?.length ? await sources.photosAvecDessins(l.photos) : [] }));
      }
    }
    if (coches('controles').length) morceaux.push(await sources.pdfControles());
    // 0.405.0 : mesures de Calculs (longueurs, aires) : leur propre plan, à la suite.
    const lesMesures = coches('longueurs').length ? sources.mesures(coches('longueurs')) : null;
    if (lesMesures?.mesures.length) {
      dire('Plan des mesures…');
      const { creerPdfMesures } = await import('./pdf-mesures.js');
      const cartouche = lireCartouche(conteneur);
      const { document: doc, messageFond } = await creerPdfMesures({
        mesures: lesMesures.mesures,
        points: lesMesures.points,
        calques: { photo: selection.has('fond:photo'), cadastre: selection.has('fond:cadastre'), photoAttenuee: true, dessinerPlans: sources.dessinerPlans?.(selection) },
        cartouche: { affaire: donnees.cartouche.affaire ?? '', lieu: donnees.cartouche.lieu ?? '', date: dateSuisse(cartouche.date), dessinePar: cartouche.dessinePar, fichierPoints: donnees.fichierPoints },
        ...lireMiseEnPage(conteneur),
      });
      morceaux.push(doc.output('blob'));
      if (messageFond && !avertissements.includes(messageFond)) avertissements.push(messageFond);
    }
    for (const { contenu } of await morceauxApplis()) morceaux.push(contenu);
    if (!morceaux.length) throw new Error(avertissement() ?? 'Rien à mettre dans le PDF : coche une liste, un volume, un dessin, une coupe ou les contrôles (et « Plan » ou « Tableaux des points » dans les réglages).');
    dire('Assemblage du PDF…');
    return { blob: await fusionnerPdf(morceaux), nom: `${nom}.pdf`, resume, avertissement: avertissement() };
  }

  async function fabriquerDxf() {
    const morceaux = [];
    // Une liste = ses propres calques (« LV-STOCK_20.05-POINTS », « …-NOMS », Levé chantier compris).
    for (const id of coches('listes')) {
      const l = sources.liste(id);
      if (!l?.points?.length) continue;
      morceaux.push({ texte: genererDxf({ points: l.points, chantier: l.chantier, blocsPoints: infosBlocsDxf(conteneur) }), prefixe: l.titre });
    }
    // Surfaces, dessins et numéros de parcelles : calques TRIANGLES_<nom>, SURFACE_<nom>, CONTOURS, DESSINS, PARCELLES.
    const d = sources.donneesPlan(selection);
    const { stocks, resultats, surfaces } = d.dessinSurfaces;
    const parcelles = selection.has('fond:parcelles') ? d.parcelles ?? [] : [];
    if (stocks.length || surfaces.length || d.dessins.length || parcelles.length) {
      const triangles = resultats.flatMap((r) => r.trianglesDessus ?? []);
      const plage = triangles.length ? plageAltitudes(triangles) : null;
      const pointsContours = sources.pointsDesSurfaces(stocks);
      morceaux.push({
        texte: genererDxf({ points: pointsContours, stocks, resultats, surfaces, equidistance: plage ? equidistanceAuto(plage.min, plage.max) : null, dessins: d.dessins, parcelles }),
        sans: ['POINTS', 'NOMS', 'ALTITUDES'], // les points sont dans les calques de leur liste (si elle est cochée)
      });
    }
    // Plans du projet (DXF calés, dessin DAO, bâtiments) : leurs calques gardent leur nom.
    // 0.409.0 : et les plans calés (catégorie à part, n° 57).
    for (const e of categories.filter((c) => c.cle === 'fond' || c.cle === 'cales').flatMap((c) => c.elements ?? [])) {
      if (!selection.has(e.id) || !e.plan) continue;
      const plan = sources.planDxf(e.id);
      if (!plan?.texte) continue;
      morceaux.push({ texte: plan.texte });
      if (plan.avertissement) avertissements.push(plan.avertissement);
    }
    // 0.405.0 : réseaux (polylignes 3D au fil d'eau) et mesures de Calculs (calque MESURES).
    if (coches('reseaux').length) morceaux.push({ texte: dxfReseaux(sources.reseaux(coches('reseaux'))) });
    const lesMesures = coches('longueurs').length ? sources.mesures(coches('longueurs')) : null;
    if (lesMesures?.mesures.length) morceaux.push({ texte: genererDxfMesures(lesMesures) });
    // 0.404.0 : éléments des applis, puis les coupes (dessinées à plat : X = distance, Y = altitude). Avec un dessin en
    // MN95, les coupes sont posées à sa droite (20 m du bord, même haut) au lieu de rester près de 0,0 (demande du 03.12).
    const applis = await morceauxApplis();
    for (const { contenu, element } of applis) morceaux.push({ texte: contenu, prefixe: element.prefixeDxf ?? '' });
    const enMN95 = morceaux.length > 0;
    if (coches('coupes').length) {
      const coupes = sources.dxfCoupes(coches('coupes'));
      morceaux.push({ texte: enMN95 ? coupesACote(coupes, morceaux.map((m) => m.texte)) : coupes });
    }
    const coupesSeules = !enMN95;
    if (!morceaux.length) throw new Error(avertissement() ?? 'Rien à mettre dans le DXF : coche une liste, une surface, un dessin, une mesure, un réseau, les parcelles, un plan ou une coupe.');
    const avecPhoto = conteneur.querySelector('[data-champ="geotiff"]')?.checked;
    const texteDxf = fusionnerDxf(morceaux);
    // 0.474.0 (n° 147) : avec la photo aérienne, un seul fichier ZIP : DXF (photo liée) + JPG + JGW, autour de TOUT le dessin
    // (avant : GeoTIFF à part, seulement après la fermeture de la fenêtre et seulement autour des points : souvent rien).
    if (avecPhoto && !coupesSeules) {
      const reglages = reglagesPhoto(conteneur);
      if (reglages.erreur) throw new Error(reglages.erreur);
      const zip = await zipDxfAvecPhoto(texteDxf, nom, reglages, dire);
      return { ...zip, avertissement: avertissement() };
    }
    return {
      blob: new Blob([octetsDxf(texteDxf)], { type: 'application/dxf' }),
      nom: `${nom}.dxf`,
      resume: coupesSeules ? 'coupes dessinées à plat : distance, altitude' : `coordonnées MN95, altitudes en Z, un calque par élément${coches('coupes').length ? ' ; coupes à plat, à droite du dessin' : ''}`,
      avertissement: avertissement(),
    };
  }

  function fabriquerTableaux() {
    const lesListes = listes();
    if (format === 'txt') {
      if (!lesListes.length) throw new Error('Rien à mettre dans le TXT : coche une liste de points ou un dessin.');
      return { blob: new Blob([lesListes.map((l) => txtPoints(l.points)).join('')], { type: 'text/plain;charset=utf-8' }), nom: `${nom}.txt`, resume: 'nom, Est, Nord, altitude' };
    }
    const sections = [];
    if (lesListes.length) sections.push({ titre: 'Points', texte: csvListesReunies(lesListes.map((l) => ({ nom: l.titre, points: l.points, roles: l.roles }))) });
    if (coches('volumes').length) {
      const volumes = sources.donneesPlan(selection).volumes.filter(({ resultat }) => resultat && !resultat.erreurs);
      if (volumes.length) sections.push({ titre: 'Volumes', texte: genererCsv(volumes) });
    }
    if (coches('controles').length) sections.push({ titre: 'Contrôles', texte: sources.csvControles() });
    if (coches('implantations').length) sections.push({ titre: 'Implantations', texte: sources.csvImplantations() });
    // 0.405.0 : mesures de Calculs, réseaux, métré.
    if (coches('longueurs').length) {
      const { mesures } = sources.mesures(coches('longueurs'));
      if (mesures.length) sections.push({ titre: 'Mesures', texte: `${genererCsvMesures(mesures).replace(/(\r\n)+$/, '')}\r\n` });
    }
    if (coches('reseaux').length) sections.push({ titre: 'Réseaux', texte: csvReseaux(sources.reseaux(coches('reseaux'))) });
    if (coches('metre').length) {
      const postes = sources.postesMetre();
      if (postes.length) sections.push({ titre: 'Métré', texte: `${csvMetre(postes)}\r\n` });
    }
    const texte = assemblerCsv(sections);
    if (!texte.trim()) throw new Error('Rien à mettre dans le CSV : coche une liste, un volume calculé, une mesure, les contrôles, les implantations, un réseau ou le métré.');
    // Le caractère invisible au début aide Excel à lire les accents.
    return { blob: new Blob(['﻿' + texte], { type: 'text/csv;charset=utf-8' }), nom: `${nom}.csv`, resume: sections.length > 1 ? `${sections.length} tableaux l'un sous l'autre` : null };
  }

  async function fabriquerImage() {
    const images = [];
    for (const id of coches('coupes')) {
      dire('Image de la coupe…');
      try {
        images.push(await sources.imageCoupe(id));
      } catch (erreur) {
        avertissements.push(erreur?.message ?? 'Une coupe n\'a pas pu être dessinée.');
      }
    }
    for (const { contenu } of await morceauxApplis()) images.push(contenu);
    const pleines = images.filter(Boolean);
    if (!pleines.length) throw new Error(avertissement() ?? 'Rien à mettre dans l\'image : coche une coupe ou une vue 3D.');
    return { blob: await empilerImages(pleines), nom: `${nom}.png`, resume: pleines.length > 1 ? `${pleines.length} images l'une sous l'autre` : null, avertissement: avertissement() };
  }

  function fabriquerLandXml() {
    const { nomProjet, dessinSurfaces, points } = sources.donneesPlan(selection);
    const { stocks, resultats, surfaces } = dessinSurfaces;
    // Contour et lignes de rupture du levé dans le fichier (0.133.0, pour Mensura qui refait la triangulation).
    const avecContour = conteneur.querySelector('[data-champ="landxml-contour"]')?.checked;
    const pointsContours = [...points, ...sources.pointsDesSurfaces(stocks)];
    const liste = [
      ...stocks.map((stock, i) => ({ nom: stock.nom, triangles: resultats[i]?.trianglesDessus ?? [], ...(avecContour ? geometrieDeSurface(stock, pointsContours) : {}) })),
      ...surfaces,
    ].filter((s) => s.triangles.length > 0);
    if (!liste.length) throw new Error('Aucune surface à mettre dans le LandXML : coche une surface (Volumes et surfaces).');
    return { blob: new Blob([ecrireLandXML(liste, nomProjet)], { type: 'application/xml' }), nom: `${nom}.xml`, resume: `${liste.length} surface(s)` };
  }
}
