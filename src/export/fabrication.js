// Fabrication du fichier de la fenêtre « Exporter » (0.403.0, demande n° 39) : TOUT ce qui est coché, dans UN SEUL
// fichier du format choisi (décision d20) :
// - PDF : le plan (levés, volumes, dessins, coupes, fond), puis les tableaux des points, puis les contrôles ;
// - DXF : un calque par liste de points (préfixe = nom de la liste), les surfaces / dessins / parcelles, les plans du projet ;
// - CSV : les points dans un seul tableau (colonne « Liste »), puis volumes, contrôles, implantations ; TXT : les points ;
// - LandXML : les surfaces.
// Les morceaux viennent des exports d'avant (creerPdf, pdfPoints, genererDxf…) ; « sources » est donné par main.js.
import { genererDxf } from './dxf.js';
import { genererCsv } from './csv.js';
import { octetsDxf } from './dxf-recale.js';
import { txtPoints } from './points.js';
import { fusionnerDxf, csvListesReunies, assemblerCsv, fusionnerPdf } from './assemblage.js';
import { contenuDuNom } from './categories-export.js';
import { lireCalquesPdf, dateSuisse, exporterGeotiff } from './ecran.js';
import { lireMiseEnPage, texteFeuille } from './mise-en-page.js';
import { lireCartouche } from './cartouche.js';
import { ecrireLandXML, geometrieDeSurface } from '../topo/landxml.js';
import { plageAltitudes, equidistanceAuto } from '../topo/courbes.js';

/**
 * sources (main.js) :
 * - donneesPlan(selection) : { nomProjet, stocks, resultats, comparaisons, volumes, levesSeuls, dessinSurfaces, points,
 *   fichierPoints, parcelles, dessins, photos, cartouche, coupes } (comme l'ancien « Plan et volumes ») ;
 * - liste(id) : { titre, points, roles, photos, chantier } d'une liste de points ou d'un dessin (null si inconnue) ;
 * - photosAvecDessins(photos) (promesse) ; pointsDesSurfaces(stocks) : points des levés des surfaces (contours du DXF) ;
 * - pdfControles() (promesse d'un Blob), csvControles(), csvImplantations() ;
 * - planDxf(id) : { texte (DXF R12), avertissement } d'un plan du projet ;
 * - nomFichier(contenu, date) : nom sans extension (modèle affaire_contenu_date).
 * Renvoie { blob, nom, resume, quandFerme, avertissement } ; une erreur (Error) dit pourquoi rien n'est fabriqué.
 */
export async function fabriquerExport({ format, selection, categories, conteneur, sources, dire = () => {} }) {
  const coches = (cle) => (categories.find((c) => c.cle === cle)?.elements ?? []).filter((e) => selection.has(e.id)).map((e) => e.id);
  const date = lireCartouche(conteneur).date;
  const nom = sources.nomFichier(contenuDuNom(categories, selection), date);
  const listes = () => [...coches('listes'), ...coches('dessins')].map((id) => sources.liste(id)).filter((l) => l?.points?.length);

  if (format === 'pdf') return fabriquerPdf();
  if (format === 'dxf') return fabriquerDxf();
  if (format === 'csv' || format === 'txt') return fabriquerTableaux();
  if (format === 'landxml') return fabriquerLandXml();
  throw new Error('Ce format ne se fabrique pas ici.');

  async function fabriquerPdf() {
    const morceaux = [];
    let resume = null;
    let avertissement = null;
    const champ = (cle) => conteneur.querySelector(`[data-champ="${cle}"]`)?.checked !== false;
    const avecPlan = champ('pdf-plan');
    const donnees = sources.donneesPlan(avecPlan ? selection : new Set());
    const rienAuPlan = !donnees.resultats.length && !donnees.points.length && !donnees.dessins.length && !donnees.levesSeuls.length && !donnees.coupes.length;
    if (avecPlan && !rienAuPlan) {
      dire('Préparation du plan…');
      // La bibliothèque PDF n'est chargée qu'au premier export (l'appli démarre plus vite).
      const { creerPdf } = await import('./pdf.js');
      const calques = { ...lireCalquesPdf(conteneur), photo: selection.has('fond:photo'), cadastre: selection.has('fond:cadastre') };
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
      if (messageFond) avertissement = messageFond;
    }
    if (champ('pdf-tableaux')) {
      const { pdfPoints } = await import('./pdf-points.js');
      const avecPhotos = conteneur.querySelector('[data-calque="photos"]')?.checked !== false;
      for (const l of listes()) {
        dire(`Tableau « ${l.titre} »…`);
        morceaux.push(pdfPoints({ titre: l.titre, points: l.points, roles: l.roles, cartouche: { affaire: donnees.cartouche.affaire ?? '', date: dateSuisse(date) }, photos: avecPhotos && l.photos?.length ? await sources.photosAvecDessins(l.photos) : [] }));
      }
    }
    if (coches('controles').length) morceaux.push(await sources.pdfControles());
    if (!morceaux.length) throw new Error('Rien à mettre dans le PDF : coche une liste, un volume, un dessin, une coupe ou les contrôles (et « Plan » ou « Tableaux des points » dans les réglages).');
    dire('Assemblage du PDF…');
    return { blob: await fusionnerPdf(morceaux), nom: `${nom}.pdf`, resume, avertissement };
  }

  function fabriquerDxf() {
    const morceaux = [];
    const avertissements = [];
    const tousLesPoints = [];
    // Une liste = ses propres calques (« LV-STOCK_20.05-POINTS », « …-NOMS », Levé chantier compris).
    for (const id of coches('listes')) {
      const l = sources.liste(id);
      if (!l?.points?.length) continue;
      morceaux.push({ texte: genererDxf({ points: l.points, chantier: l.chantier }), prefixe: l.titre });
      tousLesPoints.push(...l.points);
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
      tousLesPoints.push(...pointsContours, ...surfaces.flatMap((s) => (s.triangles ?? []).flat()), ...d.dessins.flatMap((x) => x.points ?? []));
    }
    // Plans du projet (DXF calés, dessin DAO, bâtiments) : leurs calques gardent leur nom.
    for (const e of categories.find((c) => c.cle === 'fond')?.elements ?? []) {
      if (!selection.has(e.id) || !e.plan) continue;
      const plan = sources.planDxf(e.id);
      if (!plan?.texte) continue;
      morceaux.push({ texte: plan.texte });
      if (plan.avertissement) avertissements.push(plan.avertissement);
    }
    if (!morceaux.length) throw new Error('Rien à mettre dans le DXF : coche une liste, une surface, un dessin, les parcelles ou un plan du projet.');
    const avecPhoto = conteneur.querySelector('[data-champ="geotiff"]')?.checked;
    return {
      blob: new Blob([octetsDxf(fusionnerDxf(morceaux))], { type: 'application/dxf' }),
      nom: `${nom}.dxf`,
      resume: 'coordonnées MN95, altitudes en Z, un calque par élément',
      avertissement: avertissements.join(' ') || null,
      quandFerme: avecPhoto ? () => exporterGeotiff(conteneur, tousLesPoints, nom, dire) : null,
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
    const texte = assemblerCsv(sections);
    if (!texte.trim()) throw new Error('Rien à mettre dans le CSV : coche une liste, un volume calculé, les contrôles ou les implantations.');
    // Le caractère invisible au début aide Excel à lire les accents.
    return { blob: new Blob(['﻿' + texte], { type: 'text/csv;charset=utf-8' }), nom: `${nom}.csv`, resume: sections.length > 1 ? `${sections.length} tableaux l'un sous l'autre` : null };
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
