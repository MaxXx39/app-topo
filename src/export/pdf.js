// Export PDF : une feuille paysage (A4, ou A3 si le plan ne tient pas en A4 à l'échelle choisie)
// avec le plan à l'échelle, les volumes et un cartouche,
// puis une feuille par calcul limité au contour d'une surface (remblai / déblai en couleurs).
// Les photos des surfaces se placent dans la colonne de droite, sous la légende (sur une feuille
// à part seulement s'il n'y a pas la place).
// Le plan est dessiné en traits (vectoriel) : il reste net à l'impression et au zoom.
// Toutes les mesures sur la feuille sont en millimètres.
import { photosAvecDessins } from '../photos/annotation.js';
import { jsPDF } from 'jspdf';
import { formaterNombre } from '../topo/format.js';
import { placerEtiquettes, pointInterieur } from '../plan/etiquettes.js';
import { choisirEchelle, barreEchellePapier, choisirFormat, miseEnPage } from './echelle.js';
import { courbesDeNiveau, bandesDeNiveau, equidistanceAuto, plageAltitudes, estMaitresse, chainerCourbes, cotesDesCourbes, texteCote } from '../topo/courbes.js';
import { couleurRVB } from '../plan/couleurs.js';
import { zonesRemblaiDeblai } from '../plan/ecarts.js';
import { FONDS, niveauDeZoom, tuilesPourZone, garderLesTraits } from '../plan/fond.js';
import { grouperParNature } from '../volumes/calculs.js';
import { preparerDessinCoupe, texteEchellesCoupe } from '../coupes/dessin.js';
import { longueurCoupe } from '../topo/coupe.js';
import { lireLibelles, couleurDuNom, couleurDeLigne } from '../leve/libelles.js';
// Logo Perrin, dans le fichier PDF (image JPEG de 406 × 104 pixels, écrite dans le code).
import { imageLogo } from '../topo/entreprise.js';
import { contenuDuPlan, zoneDe } from './zone-plan.js';
// 0.377.0 : mise en page commune des PDF (mêmes cartouche, Nord, barre d'échelle et titre que Plans de chantier, en vrais traits)
import { miseCommune, nordCommun, barreCommune, cartoucheCommun, titreCommun } from './feuille-commune.js';
import { tailleElements, cartoucheEnColonne, titreDansCadre, champsDuCartouche, lignesEtiquette } from '../topo/mise-en-page.js';

import { dessinerChantierPdf, dessinerFormePdf, dessinerLegendeTypesPdf } from './chantier-pdf.js';
export { zoneDe };

// Calques du plan imprimé, et leur état par défaut.
export const CALQUES_PDF = {
  triangles: true,
  noms: true,
  altitudes: false,
  ecarts: true,
  photos: true,
  courbes: false,
  couleurs: false,
  photo: false,
  photoAttenuee: true,
  cadastre: false,
};
// Résolution de la photo aérienne dans le PDF (points par pouce).
const DPI_FOND = 150;

// Cartouche en bas de la colonne : le logo (case de 12 mm), puis 7 lignes de 6 mm.
const HAUTEUR_LOGO_CARTOUCHE = 12;
const LOGO = { hauteur: 8 }; // mm, hauteur du logo du cartouche
const LIGNES_CARTOUCHE = 7;
const HAUTEUR_LIGNE_CARTOUCHE = 6;

// Mise en page de la feuille en cours (voir appliquerFormat) : feuille, cadre du plan,
// colonne de droite et haut du cartouche (mm). A4 paysage par défaut : 297 × 210 mm.
let PAGE;
let CADRE_PLAN;
let COLONNE;
let Y_CARTOUCHE;

/**
 * Prend la mise en page d'un format de feuille ('a4' ou 'a3'), pour les dessins qui suivent.
 * Renvoie { page, cadrePlan, colonne, yCartouche } (mm), pour les autres PDF (mesures).
 */
export function appliquerFormat(format, orientation = 'paysage') {
  const mise = miseEnPage(format, orientation);
  PAGE = mise.page;
  CADRE_PLAN = mise.cadrePlan;
  COLONNE = mise.colonne;
  Y_CARTOUCHE = PAGE.hauteur - PAGE.marge - 2 - HAUTEUR_LOGO_CARTOUCHE - LIGNES_CARTOUCHE * HAUTEUR_LIGNE_CARTOUCHE;
  PAGE.format = format;
  // Mise en page commune : le cartouche est plus bas (36 mm en A3) ; la colonne descend jusqu'à lui.
  const r = miseCommune();
  if (r) Y_CARTOUCHE = r.cartoucheActif ? boitesCartoucheCommun(r).haut - 2 : PAGE.hauteur - PAGE.marge - 2;
  return { page: PAGE, cadrePlan: CADRE_PLAN, colonne: COLONNE, yCartouche: Y_CARTOUCHE };
}
appliquerFormat('a4');

/** Couleur « #rrggbb » → [rouge, vert, bleu] (0 à 255). */
function hexEnRvb(hex) {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) || 0);
}

export const COULEURS = {
  texte: [27, 43, 54],
  gris: [95, 109, 119],
  ambre: [246, 171, 7],
  contour: [220, 38, 38],
  ligne: [234, 88, 12],
  triangle: [170, 178, 184],
};

/**
 * Crée le document PDF.
 * - stocks, resultats : calculs de volume de la feuille principale : surface 1 (nom = nom du calcul,
 *   description = phrase qui décrit le calcul) et volume (voir calculerVolumeSurface)
 * - points : tous les points importés
 * - cartouche : { affaire, lieu, date, dessinePar, fichierPoints }
 * - echelleImposee : dénominateur de l'échelle voulue (500 pour 1:500), ou null pour la choisir
 *   automatiquement (la plus détaillée qui fait tout tenir sur une A4). Avec une échelle imposée,
 *   la feuille passe en A3 si le plan ne tient pas en A4 ; s'il dépasse encore, il est coupé
 *   au cadre et un avertissement est renvoyé. Le plan est toujours centré sur les surfaces.
 * - calques : calques à imprimer (voir CALQUES_PDF)
 * - comparaisons : calculs dans le contour d'une surface, liste de { nom, description, resultat } (voir
 *   comparerSurfaces) : ajoutés sous le tableau des volumes, puis une feuille chacun
 * - photos : liste de { surface (nom), legende, date (ISO), image (JPEG), largeur, hauteur }, à placer
 *   sous la légende de la première feuille
 * - coupes : coupes à imprimer [{ nom, debut, fin, exageration, profils: [{ nom, nature, lignes }] }] :
 *   leur trait sur le plan, et une feuille « Coupes » (A4)
 * - dessins : dessins de Calculs › Dessin [{ ferme, lignes, points: [{ nom, est, nord }] }] : traits
 *   violets et nom des sommets sur le plan
 * Renvoie (après chargement éventuel de la photo aérienne)
 * { document, echelle, format, messageFond } : document jsPDF, échelle utilisée, format de la
 * première feuille ('a4' ou 'a3'), et un message (fond non mis, plan coupé...) ou null.
 */
export async function creerPdf({ stocks, resultats, points, cartouche, echelleImposee = null, papier = 'auto', orientation = 'paysage', calques = {}, comparaisons = [], photos = [], coupes = [], dessins = [], levesSeuls = [], parcelles = [], etiquettesPoints = [], chantiers = [], typesLeves = [], stylesPoints = new Map() }) {
  // 0.535.0 (n° 201, R1 / R3) : levés chantier comme à l'écran (chantiers, stylesPoints : point → { forme, couleur, texte }),
  // et légende des types levés (typesLeves) à la place du cadre « Volumes » quand il n'y a pas de stock.
  const choix = { ...CALQUES_PDF, ...calques, etiquettesRegles: etiquettesPoints, chantiers, typesLeves, stylesPoints };
  // Remblai / déblai et couleurs selon l'altitude ne se lisent pas l'un sur l'autre.
  if (choix.ecarts) choix.couleurs = false;
  const messages = [];
  // Le document est créé avec sa première feuille, dont le format dépend du plan.
  let doc = null;
  let premierFormat = null;
  // Feuilles des plans : papier et orientation choisis (0.151.0) ; coupes et photos : A4 paysage.
  const nouvelleFeuille = (format, sens = 'paysage') => {
    appliquerFormat(format, sens);
    const orientationPdf = sens === 'portrait' ? 'portrait' : 'landscape';
    if (!doc) {
      doc = new jsPDF({ orientation: orientationPdf, unit: 'mm', format });
      doc.setFont('helvetica', 'normal');
      premierFormat = format;
    } else {
      doc.addPage(format, orientationPdf);
    }
  };
  /** Format de la feuille d'un plan (voir choisirFormat), et avertissement si le plan dépasse la feuille. */
  const formatDuPlan = (zone) => {
    if (!zone) return papier && papier !== 'auto' ? papier : 'a4';
    const { format, depasse } = choisirFormat(zone.estMax - zone.estMin, zone.nordMax - zone.nordMin, echelleImposee, { papier, orientation });
    const alerte = `à l'échelle 1:${echelleImposee}, le plan dépasse la feuille ${format.toUpperCase()} : il est coupé au cadre (choisis une échelle plus petite ou un papier plus grand)`;
    if (depasse && !messages.includes(alerte)) messages.push(alerte);
    return format;
  };

  const calcules = stocks.map((stock, i) => ({ stock, resultat: resultats[i] })).filter(({ resultat }) => resultat && !resultat.erreurs);
  const comparaisonsCalculees = comparaisons.filter(({ resultat }) => resultat && !resultat.erreurs && resultat.trianglesEcart?.length > 0);
  let echelle = null;
  // Photos encore à placer : sous la légende de la première feuille si elles y tiennent.
  // Photos avec leurs dessins (cercle, flèche…) incrustés (0.124.0).
  let photosAPlacer = choix.photos ? await photosAvecDessins(photos) : [];
  const placerPhotos = (yLibre) => {
    if (photosAPlacer.length > 0 && dessinerPhotosColonne(doc, photosAPlacer, yLibre)) photosAPlacer = [];
  };

  // Feuille des volumes (sauf s'il n'y a que des comparaisons)
  if (calcules.length > 0 || comparaisonsCalculees.length === 0) {
    const contenu = contenuDuPlan(calcules, points, coupes, dessins, levesSeuls);
    nouvelleFeuille(formatDuPlan(contenu.zone), orientation);
    dessinerCadres(doc);
    const plan = await dessinerPlan(doc, calcules, contenu, echelleImposee, choix, coupes, dessins, levesSeuls, parcelles);
    const yLibre = dessinerColonne(doc, calcules, { ...cartouche, echelle: plan.echelle }, { choix, relief: plan.relief, ecarts: plan.legendeEcarts, comparaisons });
    placerPhotos(yLibre);
    echelle = plan.echelle;
    if (plan.messageFond) messages.push(plan.messageFond);
  }

  // Une feuille par calcul dans un contour : remblai (rouge) et déblai (jaune)
  for (const comparaison of comparaisonsCalculees) {
    nouvelleFeuille(formatDuPlan(zoneDe(comparaison.resultat.trianglesEcart.flat())), orientation);
    dessinerCadres(doc);
    const page = await dessinerPageComparaison(doc, comparaison, cartouche, echelleImposee, choix);
    placerPhotos(page.yLibre);
    echelle ??= page.echelle;
    if (page.messageFond && !messages.includes(page.messageFond)) messages.push(page.messageFond);
  }
  // Feuilles des coupes (A4) : 3 coupes par feuille au plus (0.370.0 : nombre libre de coupes).
  const coupesDessinables = coupes.filter(coupeDessinable);
  for (let debut = 0; debut < coupesDessinables.length; debut += COUPES_PAR_PAGE) {
    nouvelleFeuille('a4');
    dessinerPageCoupes(doc, coupesDessinables.slice(debut, debut + COUPES_PAR_PAGE), cartouche);
  }
  // Photos qui ne tiennent pas dans la colonne : 4 par feuille, à la suite
  for (let debut = 0; debut < photosAPlacer.length; debut += PHOTOS_PAR_PAGE) {
    nouvelleFeuille('a4');
    dessinerPagePhotos(doc, photosAPlacer.slice(debut, debut + PHOTOS_PAR_PAGE), cartouche);
  }
  return { document: doc, echelle, format: premierFormat, orientation, messageFond: messages.join(' ; ') || null };
}

export const PHOTOS_PAR_PAGE = 4;
const HAUTEUR_TEXTE_PHOTO = 3.2; // mm, sous chaque photo de la colonne
const HAUTEUR_MIN_PHOTO = 14; // mm : en dessous, les photos vont sur une feuille à part

/**
 * Place des photos dans une zone (mm) en les gardant le plus grandes possible : essaie 1, 2, 3...
 * colonnes et garde la disposition où la plus petite photo est la plus grande.
 * - photos : liste de { largeur, hauteur } (pixels, pour les proportions)
 * - zone : { x, y, largeur, hauteur } (mm)
 * Renvoie la position de chaque photo [{ x, y, largeur, hauteur }] (mm), ou null si elles
 * seraient trop petites (moins de HAUTEUR_MIN_PHOTO de haut).
 */
export function disposerPhotos(photos, zone, hauteurTexte = HAUTEUR_TEXTE_PHOTO, ecart = 2) {
  let meilleure = null;
  for (let colonnes = 1; colonnes <= photos.length; colonnes++) {
    const rangees = Math.ceil(photos.length / colonnes);
    const largeurCase = (zone.largeur - (colonnes - 1) * ecart) / colonnes;
    const hauteurCase = (zone.hauteur - (rangees - 1) * ecart) / rangees - hauteurTexte;
    if (largeurCase <= 0 || hauteurCase <= 0) continue;
    const cases = photos.map((photo, i) => {
      const facteur = Math.min(largeurCase / photo.largeur, hauteurCase / photo.hauteur);
      const largeur = photo.largeur * facteur;
      const hauteur = photo.hauteur * facteur;
      return {
        x: zone.x + (i % colonnes) * (largeurCase + ecart) + (largeurCase - largeur) / 2,
        y: zone.y + Math.floor(i / colonnes) * (hauteurCase + hauteurTexte + ecart),
        largeur,
        hauteur,
      };
    });
    const plusPetite = Math.min(...cases.map((c) => c.largeur * c.hauteur));
    if (!meilleure || plusPetite > meilleure.plusPetite) meilleure = { cases, plusPetite };
  }
  if (!meilleure || Math.min(...meilleure.cases.map((c) => c.hauteur)) < HAUTEUR_MIN_PHOTO) return null;
  return meilleure.cases;
}

/**
 * Photos dans la colonne de droite, entre "yHaut" (fin de la légende) et le cartouche.
 * Renvoie vrai si elles y tiennent (sinon rien n'est dessiné).
 */
function dessinerPhotosColonne(doc, photos, yHaut) {
  const zone = { x: COLONNE.x, y: yHaut + 4, largeur: COLONNE.largeur, hauteur: Y_CARTOUCHE - 3 - (yHaut + 4) };
  const cases = zone.hauteur > 0 ? disposerPhotos(photos, zone) : null;
  if (!cases) return false;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(...COULEURS.texte);
  doc.text('Photos', COLONNE.x, yHaut + 2.5);
  photos.forEach((photo, i) => {
    const { x, y, largeur, hauteur } = cases[i];
    doc.addImage(photo.image, 'JPEG', x, y, largeur, hauteur);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.5);
    const texte = [photo.surface, photo.legende].filter(Boolean).join(' - ');
    doc.text(doc.splitTextToSize(texte, largeur)[0], x, y + hauteur + 2.3);
  });
  return true;
}

/** Feuille de photos : titre, puis 2 × 2 photos avec leur légende (surface et légende). */
export function dessinerPagePhotos(doc, photos, cartouche) {
  trait(doc, COULEURS.texte, 0.4);
  doc.rect(PAGE.marge, PAGE.marge, PAGE.largeur - 2 * PAGE.marge, PAGE.hauteur - 2 * PAGE.marge);
  doc.setTextColor(...COULEURS.texte);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Photos', 14, 17);
  doc.setFillColor(...COULEURS.ambre);
  doc.rect(14, 19, 24, 0.9, 'F');
  // Rappel de l'affaire et de la date en haut à droite
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...COULEURS.gris);
  const entete = [cartouche.affaire ? `Affaire ${cartouche.affaire}` : null, cartouche.date || null].filter(Boolean).join(' · ');
  doc.text(entete, PAGE.largeur - 14, 17, { align: 'right' });

  // Grille 2 × 2 : chaque photo garde ses proportions dans sa case.
  const zone = { x: 14, y: 25, largeur: PAGE.largeur - 28, hauteur: PAGE.hauteur - 25 - 13 };
  const ecart = 6;
  const largeurCase = (zone.largeur - ecart) / 2;
  const hauteurCase = (zone.hauteur - ecart) / 2;
  const hauteurLegende = 7;
  photos.forEach((photo, i) => {
    const x = zone.x + (i % 2) * (largeurCase + ecart);
    const y = zone.y + Math.floor(i / 2) * (hauteurCase + ecart);
    const facteur = Math.min(largeurCase / photo.largeur, (hauteurCase - hauteurLegende) / photo.hauteur);
    const l = photo.largeur * facteur;
    const h = photo.hauteur * facteur;
    doc.addImage(photo.image, 'JPEG', x + (largeurCase - l) / 2, y, l, h);
    doc.setFontSize(8);
    doc.setTextColor(...COULEURS.texte);
    doc.setFont('helvetica', 'bold');
    const titre = doc.splitTextToSize([photo.surface, photo.legende].filter(Boolean).join(' - '), l)[0];
    doc.text(titre, x + (largeurCase - l) / 2, y + h + 4.5);
    doc.setFont('helvetica', 'normal');
  });
}

/** Cadre général de la feuille et cadre du plan. */
export function dessinerCadres(doc) {
  trait(doc, COULEURS.texte, 0.4);
  doc.rect(PAGE.marge, PAGE.marge, PAGE.largeur - 2 * PAGE.marge, PAGE.hauteur - 2 * PAGE.marge);
  doc.rect(CADRE_PLAN.x, CADRE_PLAN.y, CADRE_PLAN.largeur, CADRE_PLAN.hauteur);
}

/**
 * Échelle et passage terrain (m) -> feuille (mm) pour faire tenir la zone dans le cadre du plan.
 * zone = { estMin, estMax, nordMin, nordMax } (m). Le Nord est en haut de la feuille.
 */
export function preparerProjection(zone, echelleImposee) {
  const echelle =
    echelleImposee ??
    choisirEchelle(
      zone.estMax - zone.estMin,
      zone.nordMax - zone.nordMin,
      CADRE_PLAN.largeur - 20,
      CADRE_PLAN.hauteur - 30, // place pour la barre d'échelle en bas
    );
  const mmParMetre = 1000 / echelle;
  const centre = { est: (zone.estMin + zone.estMax) / 2, nord: (zone.nordMin + zone.nordMax) / 2 };
  const milieuCadre = { x: CADRE_PLAN.x + CADRE_PLAN.largeur / 2, y: CADRE_PLAN.y + (CADRE_PLAN.hauteur - 10) / 2 };
  return {
    echelle,
    mmParMetre,
    versPapier: (p) => ({
      x: milieuCadre.x + (p.est - centre.est) * mmParMetre,
      y: milieuCadre.y - (p.nord - centre.nord) * mmParMetre,
    }),
    versTerrain: (x, y) => ({
      est: centre.est + (x - milieuCadre.x) / mmParMetre,
      nord: centre.nord - (y - milieuCadre.y) / mmParMetre,
    }),
  };
}

/** Remblai (rouge) et déblai (jaune) par paliers, sous le reste du dessin. Renvoie la légende, ou null. */
function dessinerEcartsPdf(doc, trianglesEcart, versPapier, palier) {
  if (trianglesEcart.length === 0) return null;
  const { zones, legende } = zonesRemblaiDeblai(trianglesEcart, palier);
  // Couleurs pleines (sans transparence) avec un contour de la même couleur : aucun trait
  // ne se voit entre deux morceaux voisins.
  for (const { couleur, polygone } of zones) {
    doc.setFillColor(...couleur);
    trait(doc, couleur, 0.05);
    polygonePlein(doc, polygone.map(versPapier), 'FD');
  }
  return legende;
}

/**
 * Fond swisstopo, puis découpe au cadre du plan.
 * Renvoie { messageFond, sources } : message du fond (ou null) et mentions des fonds dessinés.
 */
export async function preparerCadrePlan(doc, projection, choix) {
  let fond = { message: null, sources: [] };
  if (choix.photo || choix.cadastre) fond = await dessinerFondPdf(doc, projection.versTerrain, projection.mmParMetre, choix);
  // 0.420.0 (demande n° 95) : plans DXF du projet cochés dans Exporter, en fond (au-dessus de la photo, sous le reste).
  if (choix.dessinerPlans) dessinerPlansPdf(doc, projection, choix.dessinerPlans);
  // Tout ce qui sort du cadre du plan est coupé (utile si l'échelle imposée est trop grande).
  doc.saveGraphicsState();
  doc.rect(CADRE_PLAN.x, CADRE_PLAN.y, CADRE_PLAN.largeur, CADRE_PLAN.hauteur, null);
  doc.clip();
  doc.discardPath();
  return { messageFond: fond.message, sources: fond.sources };
}

/** Après le dessin du plan : fin de la découpe, barre d'échelle, Nord et mention des sources des fonds. */
export function terminerCadrePlan(doc, echelle, sources) {
  doc.restoreGraphicsState();
  dessinerBarreEchelle(doc, echelle);
  dessinerNord(doc);
  // 0.377.0 : titre de la mise en page commune (bandeau en haut du cadre du plan), s'il est choisi
  const r = miseCommune();
  if (r?.titrePage.actif) {
    const k = tailleElements(PAGE);
    titreCommun(doc, titreDansCadre(CADRE_PLAN, k, r), k, r, champsDuCartouche({ echelle }, r, texteFormat()));
  }
  if (sources.length > 0) {
    // Mention obligatoire de la source du fond
    doc.setFontSize(5.5);
    doc.setTextColor(...COULEURS.texte);
    doc.text(sources.join(' · '), CADRE_PLAN.x + CADRE_PLAN.largeur - 1.5, CADRE_PLAN.y + CADRE_PLAN.hauteur - 1.5, { align: 'right' });
  }
}

/**
 * Feuille d'une comparaison : plan du remblai / déblai (toujours en couleurs) et volumes.
 * Renvoie { echelle, messageFond }.
 */
async function dessinerPageComparaison(doc, { nom, description, resultat }, cartouche, echelleImposee, choix) {
  const projection = preparerProjection(zoneDe(resultat.trianglesEcart.flat()), echelleImposee);
  const { messageFond, sources } = await preparerCadrePlan(doc, projection, choix);
  const legende = dessinerEcartsPdf(doc, resultat.trianglesEcart, projection.versPapier, choix.palier);
  terminerCadrePlan(doc, projection.echelle, sources);

  // Colonne de droite : titre, volumes, légende, cartouche
  const x = COLONNE.x;
  let y = dessinerTitre(doc, 'Volume entre deux surfaces');
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text(doc.splitTextToSize(nom, COLONNE.largeur)[0], x, y);
  y += 4.5;
  if (description) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...COULEURS.gris);
    const texte = doc.splitTextToSize(description, COLONNE.largeur);
    doc.text(texte, x, y);
    y += texte.length * 2.8;
    doc.setTextColor(...COULEURS.texte);
  }
  y += 1.5;
  doc.setFontSize(7.5);
  const lignes = [
    ['Remblai', `${formaterNombre(resultat.remblai)} m³`, true],
    ['Déblai', `${formaterNombre(resultat.deblai)} m³`, true],
    ['Différence (remblai - déblai)', `${formaterNombre(resultat.remblai - resultat.deblai)} m³`, false],
    ['Surface calculée', `${formaterNombre(resultat.surfacePlan)} m²`, false],
  ];
  for (const [titre, valeur, gras] of lignes) {
    doc.setFont('helvetica', 'normal');
    doc.text(titre, x, y);
    doc.setFont('helvetica', gras ? 'bold' : 'normal');
    doc.text(valeur, x + COLONNE.largeur - 1, y, { align: 'right' });
    y += 4.6;
  }
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(...COULEURS.gris);
  const remarques = [];
  if (resultat.surfaceNonCouverte > 0) remarques.push(`${formaterNombre(resultat.surfaceNonCouverte)} m² non couverts par la surface 2 (non comptés).`);
  if (resultat.surfaceZone - resultat.surfacePlan > 0.01) {
    remarques.push(`${formaterNombre(resultat.surfaceZone - resultat.surfacePlan)} m² de la zone non couverts par la surface 1 (non comptés).`);
  }
  y += 1;
  for (const remarque of remarques) {
    const texte = doc.splitTextToSize(remarque, COLONNE.largeur);
    doc.text(texte, x, y);
    y += texte.length * 2.8;
  }
  doc.setTextColor(...COULEURS.texte);
  if (legende) y = dessinerLegendeEcarts(doc, x, y + 3, legende);
  dessinerCartouche(doc, { ...cartouche, echelle: projection.echelle });
  return { echelle: projection.echelle, messageFond, yLibre: y };
}


/**
 * Dessine le plan dans son cadre, à l'échelle normalisée qui fait tout tenir (ou imposée),
 * centré sur les surfaces. contenu : voir contenuDuPlan.
 * Renvoie { echelle, messageFond, relief, legendeEcarts } (relief : plage d'altitudes et
 * équidistance ; legendeEcarts : paliers remblai / déblai ; pour les légendes).
 */
async function dessinerPlan(doc, calcules, { parNom, pointsMontres, zone }, echelleImposee, choix, coupes = [], dessins = [], levesSeuls = [], parcelles = []) {
  if (!zone) return { echelle: echelleImposee ?? 500, messageFond: null, relief: null, legendeEcarts: null };
  const projection = preparerProjection(zone, echelleImposee);
  const { echelle, versPapier } = projection;
  const { messageFond, sources } = await preparerCadrePlan(doc, projection, choix);

  // Remblai (rouge) / déblai (jaune) par paliers : écart entre le dessus et la base de chaque stock
  const legendeEcarts = choix.ecarts
    ? dessinerEcartsPdf(doc, calcules.flatMap(({ resultat }) => resultat.trianglesEcart ?? []), versPapier, choix.palier)
    : null;

  // Couleurs selon l'altitude et courbes de niveau (surface du dessus des stocks)
  const tousTriangles = [...calcules.flatMap(({ resultat }) => resultat.trianglesDessus), ...levesSeuls.flatMap((l) => l.triangles)];
  let relief = null;
  if ((choix.couleurs || choix.courbes) && tousTriangles.length > 0) {
    const plage = plageAltitudes(tousTriangles);
    const equidistance = choix.equidistance ?? equidistanceAuto(plage.min, plage.max);
    relief = { plage, equidistance };
    if (choix.couleurs) {
      doc.saveGraphicsState();
      doc.setGState(new doc.GState({ opacity: 0.7 }));
      for (const { altitude, polygone } of bandesDeNiveau(tousTriangles, equidistance)) {
        doc.setFillColor(...couleurRVB(altitude + equidistance / 2, plage));
        polygonePlein(doc, polygone.map(versPapier));
      }
      doc.restoreGraphicsState();
    }
    if (choix.courbes) {
      const segments = courbesDeNiveau(tousTriangles, equidistance);
      for (const { altitude, a, b } of segments) {
        trait(doc, [107, 79, 42], estMaitresse(altitude, equidistance) ? 0.35 : 0.1);
        const pa = versPapier(a);
        const pb = versPapier(b);
        doc.line(pa.x, pa.y, pb.x, pb.y);
      }
      ecrireCotesCourbes(doc, segments, equidistance, versPapier);
    }
  }

  // Triangles du dessus
  if (choix.triangles) {
    trait(doc, COULEURS.triangle, 0.08);
    for (const triangle of tousTriangles) {
      const [a, b, c] = triangle.map(versPapier);
      doc.line(a.x, a.y, b.x, b.y);
      doc.line(b.x, b.y, c.x, c.y);
      doc.line(c.x, c.y, a.x, a.y);
    }
  }

  // Lignes de rupture puis contours
  const polyligne = (listeNoms, fermee, noms = parNom) => {
    const sommets = listeNoms.map((nom) => noms.get(nom)).filter(Boolean).map(versPapier);
    for (let i = 0; i + 1 < sommets.length; i++) doc.line(sommets[i].x, sommets[i].y, sommets[i + 1].x, sommets[i + 1].y);
    if (fermee && sommets.length >= 3) doc.line(sommets.at(-1).x, sommets.at(-1).y, sommets[0].x, sommets[0].y);
  };
  // Lignes de rupture : couleur de leur libellé (HT en bleu…) si elle est choisie.
  const libelles = lireLibelles();
  for (const { stock } of calcules) {
    for (const ligne of stock.lignesRupture ?? []) {
      const couleur = couleurDeLigne(ligne, libelles);
      trait(doc, couleur ? hexEnRvb(couleur) : COULEURS.ligne, 0.25);
      polyligne(ligne.noms, ligne.fermee);
    }
  }
  // Levés seuls (0.107.4) : lignes de rupture et contour, avec les points de leur levé.
  for (const leve of levesSeuls) {
    const nomsLeve = new Map(leve.points.map((p) => [p.nom, p]));
    for (const ligne of leve.lignesRupture) {
      const couleur = couleurDeLigne(ligne, libelles);
      trait(doc, couleur ? hexEnRvb(couleur) : COULEURS.ligne, 0.25);
      polyligne(ligne.noms, ligne.fermee, nomsLeve);
    }
    trait(doc, COULEURS.contour, 0.35);
    polyligne(leve.contour, true, nomsLeve);
  }
  trait(doc, COULEURS.contour, 0.35);
  for (const { stock } of calcules) polyligne(stock.contour ?? [], true);

  dessinerChantierPdf(doc, choix.chantiers, versPapier, echelle);
  dessinerDessinsPdf(doc, dessins, versPapier, choix);
  dessinerParcellesPdf(doc, parcelles, versPapier, zone);
  dessinerPointsPdf(doc, pointsMontres, versPapier, echelle, choix);

  // Nom et volume de chaque stock, dans une étiquette blanche
  for (const { stock, resultat } of calcules) {
    const centreStock = pointInterieur(resultat.trianglesDessus);
    if (!centreStock) continue;
    const { x, y } = versPapier(centreStock);
    const lignes = [stock.nom, `Remblai ${formaterNombre(resultat.remblai)} m³`];
    if (resultat.deblai > 0) lignes.push(`Déblai ${formaterNombre(resultat.deblai)} m³`);
    // Étiquette plus petite aux petites échelles (1:1000 et plus), pour moins cacher le plan.
    const taille = echelle >= 1000 ? 5.5 : 7;
    const interligne = taille * 0.46;
    doc.setFontSize(taille);
    const largeur = Math.max(...lignes.map((l) => doc.getTextWidth(l))) + 3;
    const hauteur = lignes.length * interligne + 1.6;
    doc.setFillColor(255, 255, 255);
    trait(doc, COULEURS.contour, 0.25);
    doc.roundedRect(x - largeur / 2, y - hauteur / 2, largeur, hauteur, 1, 1, 'FD');
    lignes.forEach((ligne, i) => {
      doc.setFont('helvetica', i === 0 ? 'bold' : 'normal');
      doc.text(ligne, x, y - hauteur / 2 + 0.8 + interligne * (i + 0.85), { align: 'center' });
    });
    doc.setFont('helvetica', 'normal');
  }
  dessinerTraitsCoupes(doc, coupes, versPapier);
  terminerCadrePlan(doc, echelle, sources);
  return { echelle, messageFond, relief, legendeEcarts };
}

/** Numéros de parcelles du cadastre (0.249.0) : texte magenta en italique, centré, seulement ceux qui sont dans la zone du plan. */
function dessinerParcellesPdf(doc, parcelles, versPapier, zone) {
  if (!parcelles?.length) return;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7);
  doc.setTextColor(192, 38, 211);
  for (const p of parcelles) {
    if (zone && (p.est < zone.estMin || p.est > zone.estMax || p.nord < zone.nordMin || p.nord > zone.nordMax)) continue;
    const { x, y } = versPapier(p);
    doc.text(String(p.numero), x, y, { align: 'center' });
  }
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...COULEURS.texte);
}

/** Dessins (Calculs › Dessin) : traits violets, sommets en petits carrés et leur nom (calque « noms »). */
function dessinerDessinsPdf(doc, dessins, versPapier, choix) {
  const violet = [124, 58, 237];
  for (const dessin of dessins) {
    const papier = dessin.points.map(versPapier);
    trait(doc, violet, 0.3);
    if (dessin.lignes) {
      for (let i = 0; i + 1 < papier.length; i++) doc.line(papier[i].x, papier[i].y, papier[i + 1].x, papier[i + 1].y);
      if (dessin.ferme && papier.length >= 3) doc.line(papier.at(-1).x, papier.at(-1).y, papier[0].x, papier[0].y);
    }
    doc.setFillColor(...violet);
    doc.setFontSize(5.5);
    doc.setTextColor(...violet);
    papier.forEach((p, i) => {
      doc.rect(p.x - 0.5, p.y - 0.5, 1, 1, 'F');
      if (choix.noms) doc.text(dessin.points[i].nom, p.x + 0.9, p.y - 0.7);
    });
    doc.setTextColor(...COULEURS.texte);
  }
}

/**
 * Points (petits ronds) et, selon les calques, leur nom et leur altitude (en gris, en dessous),
 * placés sans chevauchement comme sur l'écran. Taille du texte selon l'échelle (1:250 et plus détaillé : plus grand).
 */
export function dessinerPointsPdf(doc, pointsMontres, versPapier, echelle, choix) {
  // 0.535.0 (n° 201, R34) : les entrées / sorties d'une chambre ne sont pas des points du plan (le tuyau en part).
  pointsMontres = pointsMontres.filter((p) => !p.chantier?.raccord);
  const styles = choix.stylesPoints ?? new Map();
  const positions = pointsMontres.map(versPapier);
  // Couleur du libellé du nom (P-RG-1 : regard en noir…), sinon la couleur du texte.
  const libelles = lireLibelles();
  positions.forEach(({ x, y }, i) => {
    // Point d'annotation (0.180.3) : rond en pointillés sarcelle, comme à l'écran.
    if (pointsMontres[i].annotation) {
      doc.setDrawColor(...hexEnRvb('#7c4a1e'));
      doc.setLineWidth(0.25);
      doc.setLineDashPattern([0.8, 1], 0);
      doc.circle(x, y, 1.7, 'S');
      doc.setLineDashPattern([], 0);
      return;
    }
    // Point du levé chantier (R1) : le symbole de son type, à la couleur de sa nature.
    const style = styles.get(pointsMontres[i]);
    if (style) return dessinerFormePdf(doc, style.forme, x, y, 0.8, style.couleur);
    const couleur = couleurDuNom(pointsMontres[i].nom, libelles);
    doc.setFillColor(...(couleur ? hexEnRvb(couleur) : COULEURS.texte));
    doc.circle(x, y, 0.3, 'F');
  });
  // 0.506.0 (n° 179) : étiquettes par règles (comme sur le plan) : ces points n'ont plus leur nom habituel.
  const regles = choix.etiquettesRegles ?? [];
  if (regles.length) {
    const sur = (e) => pointsMontres.some((p) => Math.abs(p.est - e.est) < 0.0005 && Math.abs(p.nord - e.nord) < 0.0005);
    const dessinees = regles.filter(sur);
    dessinerEtiquettesReglesPdf(doc, dessinees, versPapier);
    const faits = new Set(dessinees.map((e) => `${e.est.toFixed(3)},${e.nord.toFixed(3)}`));
    pointsMontres = pointsMontres.filter((p) => !faits.has(`${p.est.toFixed(3)},${p.nord.toFixed(3)}`));
    positions.splice(0, positions.length, ...pointsMontres.map(versPapier));
  }
  // 0.377.0 : étiquettes réglées dans la mise en page commune (infos choisies, style, taille)
  const et = miseCommune()?.etiquettes;
  if (et?.actif) return dessinerEtiquettesPdf(doc, pointsMontres, positions, et);
  const tailleNom = echelle <= 250 ? 6 : 5; // points (typographiques)
  const hauteurNom = tailleNom * 0.3528; // 1 point = 0.3528 mm
  doc.setFontSize(tailleNom);
  doc.setTextColor(...COULEURS.texte);
  if (choix.noms || choix.altitudes) {
    // Étiquette de chaque point : son nom et / ou son altitude (m, 3 décimales), sur une ou deux lignes.
    // R1 : sous une chambre, sa profondeur et son radier (texte de son style).
    const textes = pointsMontres.map((p) => [choix.noms ? p.nom : null, choix.altitudes ? formaterNombre(p.altitude) : null, styles.get(p)?.texte || null].filter(Boolean));
    const interligne = hauteurNom * 1.15;
    const places = placerEtiquettes(
      positions.map(({ x, y }, i) => ({
        x,
        y,
        largeur: Math.max(...textes[i].map((t) => doc.getTextWidth(t))),
        hauteur: hauteurNom + (textes[i].length - 1) * interligne,
      })),
      0.6,
    );
    places.forEach((place, i) => {
      if (!place) return;
      const lignes = textes[i];
      lignes.forEach((ligne, k) => {
        // Le nom en noir, l'altitude en gris en dessous.
        const estAltitude = k > 0 || !choix.noms;
        doc.setTextColor(...(estAltitude ? COULEURS.gris : COULEURS.texte));
        doc.text(ligne, place.x, place.y - (lignes.length - 1 - k) * interligne, { align: place.aGauche ? 'right' : 'left' });
      });
    });
    doc.setTextColor(...COULEURS.texte);
  }
}

/**
 * 0.506.0 (n° 179) : étiquettes par règles dans le PDF, comme à l'écran (styles A Cadre, B Trait, C Bulle). Le décalage
 * gardé à l'écran (pixels) devient des mm (1 px = 0,2 mm) ; texte en 6 pt.
 */
export function dessinerEtiquettesReglesPdf(doc, etiquettes, versPapier) {
  const MM = 0.2;
  const taille = 6;
  const h = taille * 0.3528;
  const interligne = h * 1.25;
  const marge = 0.8;
  for (const e of etiquettes) {
    const p = versPapier({ est: e.est, nord: e.nord });
    doc.setFontSize(taille);
    const largeurs = e.lignes.map((t, i) => { doc.setFont('helvetica', i === 0 ? 'bold' : 'normal'); return doc.getTextWidth(t); });
    const l = Math.max(...largeurs) + 2 * marge;
    const haut = h + (e.lignes.length - 1) * interligne + 2 * marge;
    const x0 = p.x + (e.dx >= 0 ? e.dx * MM : e.dx * MM - l);
    const y0 = p.y + e.dy * MM - haut / 2;
    const couleur = hexEnRvb(e.couleur);
    const bord = { x: Math.max(x0, Math.min(p.x, x0 + l)), y: Math.max(y0, Math.min(p.y, y0 + haut)) };
    const attache = bord.x === x0 || bord.x === x0 + l ? { x: bord.x, y: y0 + haut / 2 } : { x: x0 + l / 2, y: bord.y };
    if (e.style === 'B') {
      const yTrait = y0 + marge + h + 0.3;
      trait(doc, couleur, 0.25);
      doc.line(p.x, p.y, e.dx >= 0 ? x0 : x0 + l, yTrait);
      doc.line(x0, yTrait, x0 + l, yTrait);
    } else {
      trait(doc, e.style === 'A' ? COULEURS.texte : couleur, 0.2);
      doc.line(p.x, p.y, attache.x, attache.y);
      if (e.style === 'A') {
        const a = Math.atan2(attache.y - p.y, attache.x - p.x);
        const q = (d) => [p.x + Math.cos(a + d) * 1.4, p.y + Math.sin(a + d) * 1.4];
        doc.setFillColor(...COULEURS.texte);
        doc.triangle(p.x, p.y, ...q(0.35), ...q(-0.35), 'F');
      }
    }
    if (e.style === 'A') { doc.setFillColor(255, 255, 255); trait(doc, COULEURS.texte, 0.15); doc.rect(x0, y0, l, haut, 'FD'); }
    if (e.style === 'C') {
      doc.setFillColor(255, 255, 255); trait(doc, couleur, 0.25); doc.rect(x0, y0, l, haut, 'FD');
      doc.setFillColor(...couleur); doc.rect(x0, y0, l, h + 2 * marge * 0.8, 'F');
    }
    e.lignes.forEach((t, k) => {
      doc.setFont('helvetica', k === 0 ? 'bold' : 'normal');
      doc.setTextColor(...(e.style === 'C' && k === 0 ? [255, 255, 255] : COULEURS.texte));
      doc.text(t, x0 + marge, y0 + marge + h * 0.85 + k * interligne);
    });
  }
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...COULEURS.texte);
}

/**
 * 0.377.0 : étiquettes des points selon la mise en page commune : lignes choisies (topo/mise-en-page.js lignesEtiquette),
 * style « simple » (texte), « encadre » (cadre blanc bordé) ou « bulle » (cadre posé plus loin + trait vers le point) ;
 * placées sans chevauchement (placerEtiquettes, comme à l'écran).
 */
function dessinerEtiquettesPdf(doc, points, positions, et) {
  const taille = et.taille;
  const h = taille * 0.3528;
  const interligne = h * 1.2;
  const marge = et.style === 'simple' ? 0 : 0.8;
  doc.setFontSize(taille);
  const textes = points.map((p) => lignesEtiquette(p, et.champs));
  const decal = et.style === 'bulle' ? 4 : 0.6;
  const places = placerEtiquettes(positions.map(({ x, y }, i) => ({
    x, y,
    largeur: textes[i].length ? Math.max(...textes[i].map((t) => doc.getTextWidth(t))) + 2 * marge : 0,
    hauteur: textes[i].length ? h + (textes[i].length - 1) * interligne + 2 * marge : 0,
  })), decal);
  places.forEach((place, i) => {
    const lignes = textes[i];
    if (!place || !lignes.length) return;
    const l = Math.max(...lignes.map((t) => doc.getTextWidth(t))) + 2 * marge;
    const haut = h + (lignes.length - 1) * interligne + 2 * marge;
    const x0 = place.aGauche ? place.x - l : place.x;
    const y0 = place.y - haut + marge + h * 0.25;
    if (et.style === 'bulle') {
      trait(doc, COULEURS.gris, 0.15);
      doc.line(positions[i].x, positions[i].y, place.aGauche ? x0 + l : x0, y0 + haut / 2);
    }
    if (et.style !== 'simple') {
      doc.setFillColor(255, 255, 255);
      trait(doc, COULEURS.texte, 0.15);
      doc.rect(x0, y0, l, haut, 'FD');
    }
    doc.setTextColor(...COULEURS.texte);
    lignes.forEach((t, k) => {
      doc.setFont('helvetica', k === 0 && et.champs[0] === 'nom' ? 'bold' : 'normal');
      doc.text(t, x0 + marge, y0 + marge + h * 0.85 + k * interligne);
    });
  });
  doc.setFont('helvetica', 'normal');
}

/**
 * Photo aérienne et/ou cadastre swisstopo sous le plan : les tuiles sont chargées,
 * assemblées dans une image de la taille du cadre, puis posées dans le PDF.
 * Chaque couche est indépendante : si le cadastre ne se charge pas, la photo reste.
 * Renvoie { message, sources } : message (pas de connexion, cadastre remplacé...) ou null,
 * et la mention de la source de chaque fond dessiné.
 */
/**
 * Plans DXF en fond d'un PDF (0.420.0, demande n° 95) : dessinés en image (comme à l'écran, à 60 % d'opacité)
 * dans le cadre du plan. dessiner(canvas, vue) vient de main.js (dessinerPlansDxf des plans cochés).
 */
function dessinerPlansPdf(doc, { versTerrain, mmParMetre }, dessiner) {
  if (typeof document === 'undefined') return;
  const pixelsParMm = DPI_FOND / 25.4;
  const largeur = Math.round(CADRE_PLAN.largeur * pixelsParMm);
  const hauteur = Math.round(CADRE_PLAN.hauteur * pixelsParMm);
  const centre = versTerrain(CADRE_PLAN.x + CADRE_PLAN.largeur / 2, CADRE_PLAN.y + CADRE_PLAN.hauteur / 2);
  const plans = document.createElement('canvas');
  try {
    dessiner(plans, { estCentre: centre.est, nordCentre: centre.nord, echelle: mmParMetre * pixelsParMm, largeur, hauteur, rotation: 0 });
    const toile = document.createElement('canvas');
    toile.width = largeur;
    toile.height = hauteur;
    const ctx = toile.getContext('2d');
    ctx.globalAlpha = 0.6;
    ctx.drawImage(plans, 0, 0);
    doc.addImage(toile.toDataURL('image/png'), 'PNG', CADRE_PLAN.x, CADRE_PLAN.y, CADRE_PLAN.largeur, CADRE_PLAN.hauteur);
  } catch {
    // Plan refusé par le navigateur (trop grand…) : le PDF sort sans ce fond, le reste est dessiné.
  }
}

async function dessinerFondPdf(doc, versTerrain, mmParMetre, choix) {
  if (typeof document === 'undefined') return { message: 'fond non disponible ici', sources: [] };
  const pixelsParMm = DPI_FOND / 25.4;
  const largeurPx = Math.round(CADRE_PLAN.largeur * pixelsParMm);
  const hauteurPx = Math.round(CADRE_PLAN.hauteur * pixelsParMm);
  const hautGauche = versTerrain(CADRE_PLAN.x, CADRE_PLAN.y);
  const basDroite = versTerrain(CADRE_PLAN.x + CADRE_PLAN.largeur, CADRE_PLAN.y + CADRE_PLAN.hauteur);
  const metresParPixel = 1 / (mmParMetre * pixelsParMm);
  const z = niveauDeZoom(metresParPixel);
  const tuiles = tuilesPourZone({ estMin: hautGauche.est, estMax: basDroite.est, nordMin: basDroite.nord, nordMax: hautGauche.nord }, z);
  if (tuiles.length > 200) return { message: 'fond non mis : plan trop étendu pour la photo aérienne', sources: [] };

  const toile = document.createElement('canvas');
  toile.width = largeurPx;
  toile.height = hauteurPx;
  const contexte = toile.getContext('2d');
  contexte.fillStyle = '#ffffff';
  contexte.fillRect(0, 0, largeurPx, hauteurPx);

  const couches = [choix.photo ? 'satellite' : null, choix.cadastre ? 'cadastre' : null].filter(Boolean);
  const NOMS_COUCHES = { satellite: 'photo aérienne', cadastre: 'cadastre' };
  const messages = [];
  const sources = [];
  for (const couche of couches) {
    const source = FONDS[couche];
    let images = await chargerTuiles(tuiles, source);
    // Cadastre : seuls les traits restent, le reste est transparent (on voit la photo dessous).
    if (source.traitsSeulement) images = images.map((image) => (image ? traitsOuRien(image) : null));
    const manquantes = images.filter((image) => !image).length;
    if (manquantes === images.length) {
      messages.push(`${NOMS_COUCHES[couche]} non disponible (pas de connexion ?)`);
      continue;
    }
    if (manquantes > 0) messages.push(`${NOMS_COUCHES[couche]} : ${manquantes} tuile(s) sur ${images.length} non chargée(s)`);
    // Photo aérienne atténuée : posée à 50 % sur le fond blanc, le plan se lit mieux par-dessus.
    contexte.globalAlpha = couche === 'satellite' && choix.photoAttenuee ? 0.5 : 1;
    tuiles.forEach((tuile, i) => {
      if (!images[i]) return;
      const x = (tuile.est - hautGauche.est) * mmParMetre * pixelsParMm;
      const y = (hautGauche.nord - tuile.nord) * mmParMetre * pixelsParMm;
      const cote = tuile.cote * mmParMetre * pixelsParMm;
      contexte.drawImage(images[i], x, y, cote + 0.5, cote + 0.5);
    });
    contexte.globalAlpha = 1;
    sources.push(source.attribution);
  }
  if (sources.length > 0) {
    try {
      doc.addImage(toile.toDataURL('image/jpeg', 0.85), 'JPEG', CADRE_PLAN.x, CADRE_PLAN.y, CADRE_PLAN.largeur, CADRE_PLAN.hauteur);
    } catch {
      return { message: 'fond swisstopo refusé par le navigateur : PDF créé sans le fond', sources: [] };
    }
  }
  return { message: messages.join(' ; ') || null, sources };
}

/** Tuile du cadastre réduite à ses traits, ou null si le navigateur refuse de la lire. */
function traitsOuRien(image) {
  try {
    return garderLesTraits(image);
  } catch {
    return null;
  }
}

/**
 * Charge les tuiles d'un fond. Renvoie une image par tuile, ou null pour celles qui
 * n'ont pas pu être chargées (le reste du fond est quand même dessiné).
 */
async function chargerTuiles(tuiles, fond) {
  const resultats = await Promise.allSettled(tuiles.map((t) => chargerImage(fond.url(t.z, t.colonne, t.ligne))));
  return resultats.map((r) => (r.status === 'fulfilled' ? r.value : null));
}

/** Charge une image (tuile) en autorisant son usage dans le PDF. */
function chargerImage(adresse) {
  return new Promise((resoudre, rejeter) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resoudre(image);
    image.onerror = () => rejeter(new Error(`image non chargée : ${adresse}`));
    image.src = adresse;
  });
}

/** Polygone rempli (style 'F' : sans contour, 'FD' : avec contour), sommets en mm sur la feuille. */
export function polygonePlein(doc, sommets, style = 'F') {
  const [premier, ...suivants] = sommets;
  const ecarts = suivants.map((p, i) => {
    const precedent = i === 0 ? premier : suivants[i - 1];
    return [p.x - precedent.x, p.y - precedent.y];
  });
  doc.lines(ecarts, premier.x, premier.y, [1, 1], style, true);
}

/** Cadres du cartouche commun en bas de la colonne de droite (voir topo/mise-en-page.js). */
function boitesCartoucheCommun(r) {
  return cartoucheEnColonne({ x: COLONNE.x, largeur: COLONNE.largeur, hauteurPage: PAGE.hauteur, marge: 10 }, tailleElements(PAGE), r);
}

/** Barre d'échelle en bas à gauche du plan : 4 cases noires et blanches, et l'échelle écrite. */
function dessinerBarreEchelle(doc, echelle) {
  const r = miseCommune();
  if (r) return barreCommune(doc, CADRE_PLAN.x + 6, CADRE_PLAN.y + CADRE_PLAN.hauteur - 9, 60, tailleElements(PAGE), r, echelle);
  const { metres, mm } = barreEchellePapier(echelle, 60);
  const x = CADRE_PLAN.x + 6;
  const y = CADRE_PLAN.y + CADRE_PLAN.hauteur - 9;
  trait(doc, COULEURS.texte, 0.2);
  for (let i = 0; i < 4; i++) {
    doc.setFillColor(...(i % 2 === 0 ? COULEURS.texte : [255, 255, 255]));
    doc.rect(x + (i * mm) / 4, y, mm / 4, 1.6, 'FD');
  }
  doc.setFontSize(6.5);
  doc.setTextColor(...COULEURS.texte);
  doc.text('0', x, y - 1, { align: 'center' });
  doc.text(`${metres} m`, x + mm, y - 1, { align: 'center' });
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text(`Échelle 1:${echelle}`, x + mm + 6, y + 1.6);
  doc.setFont('helvetica', 'normal');
}

/** Flèche du Nord en haut à droite du plan. */
function dessinerNord(doc) {
  const r = miseCommune();
  if (r) {
    const k = tailleElements(PAGE);
    const t = 12 * k * (r.nordTaille / 100);
    const titre = titreDansCadre(CADRE_PLAN, k, r);
    return nordCommun(doc, CADRE_PLAN.x + CADRE_PLAN.largeur - 1.1 * t, CADRE_PLAN.y + (titre?.h ?? 0) + 1.25 * t, k, r);
  }
  const x = CADRE_PLAN.x + CADRE_PLAN.largeur - 10;
  const y = CADRE_PLAN.y + 8;
  doc.setFillColor(...COULEURS.texte);
  doc.triangle(x, y - 4, x - 2.2, y + 3, x + 2.2, y + 3, 'F');
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('N', x, y + 7, { align: 'center' });
  doc.setFont('helvetica', 'normal');
}

/** Titre de la colonne de droite, souligné en ambre. Renvoie la position (mm) de la ligne suivante. */
export function dessinerTitre(doc, titre) {
  const y = 17;
  doc.setTextColor(...COULEURS.texte);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(titre, COLONNE.x, y);
  doc.setFillColor(...COULEURS.ambre);
  doc.rect(COLONNE.x, y + 2, 24, 0.9, 'F');
  return y + 9;
}

/**
 * Légende remblai / déblai : une rangée de cases par côté, avec la valeur de chaque palier.
 * Renvoie la position (mm) de la ligne suivante.
 */
function dessinerLegendeEcarts(doc, x, y, legende) {
  const largeur = COLONNE.largeur - 8;
  for (const [titre, classes] of [['Remblai', legende.remblai], ['Déblai', legende.deblai]]) {
    if (classes.length === 0) continue;
    doc.setFontSize(6.5);
    doc.setTextColor(...COULEURS.texte);
    doc.setFont('helvetica', 'bold');
    doc.text(`${titre} (épaisseur en m, palier ${legende.palier} m)`, x, y);
    doc.setFont('helvetica', 'normal');
    y += 1.5;
    const pas = largeur / classes.length;
    classes.forEach((classe, i) => {
      doc.setFillColor(...classe.couleur);
      doc.rect(x + i * pas, y, pas, 3, 'F');
    });
    // Valeur de chaque limite de palier (une sur deux s'il y a beaucoup de paliers)
    doc.setFontSize(5.5);
    const saut = pas < 5 ? 2 : 1;
    const limites = [0, ...classes.map((c) => c.a)];
    limites.forEach((valeur, i) => {
      if (i % saut !== 0 && i !== limites.length - 1) return;
      const ancre = i === 0 ? 'left' : i === limites.length - 1 ? 'right' : 'center';
      doc.text(String(Math.round(valeur * 1000) / 1000), x + i * pas, y + 5.5, { align: ancre });
    });
    y += 9;
  }
  return y;
}

/** Colonne de droite : titre, tableau des volumes, remarques, légendes et cartouche. */
function dessinerColonne(doc, calcules, cartouche, { choix, relief, ecarts, comparaisons }) {
  const x = COLONNE.x;
  // 0.535.0 (n° 201, R3) : levé sans stock (réseau…) : légende des types levés à la place du cadre « Volumes ».
  if (calcules.length === 0 && !comparaisons.some(({ resultat }) => resultat && !resultat.erreurs)) {
    let yl = choix.typesLeves?.length ? dessinerLegendeTypesPdf(doc, choix.typesLeves, x, dessinerTitre(doc, 'Légende'), COLONNE.largeur) : dessinerTitre(doc, 'Légende');
    if (choix.courbes && relief) {
      doc.setFontSize(6.5);
      trait(doc, [107, 79, 42], 0.5);
      doc.line(x, yl - 1, x + 6, yl - 1);
      doc.setTextColor(...COULEURS.gris);
      doc.text(`Courbes de niveau (équidistance ${relief.equidistance} m)`, x + 9, yl);
      yl += 4;
    }
    dessinerCartouche(doc, cartouche);
    return yl;
  }
  let y = dessinerTitre(doc, 'Volumes');

  // Tableau : Nom | Base | Surface | Remblai | Déblai
  const colonnes = [
    { titre: 'Nom', largeur: 21, aligne: 'left' },
    { titre: 'Base', largeur: 8, aligne: 'left' },
    { titre: 'Surface m²', largeur: 17, aligne: 'right' },
    { titre: 'Remblai m³', largeur: 17, aligne: 'right' },
    { titre: 'Déblai m³', largeur: 17, aligne: 'right' },
  ];
  const ecrireLigne = (valeurs, gras) => {
    doc.setFont('helvetica', gras ? 'bold' : 'normal');
    let cx = x;
    colonnes.forEach((colonne, i) => {
      const tx = colonne.aligne === 'right' ? cx + colonne.largeur - 1 : cx;
      doc.text(String(valeurs[i]), tx, y, { align: colonne.aligne });
      cx += colonne.largeur;
    });
    y += 4.4;
  };
  doc.setFontSize(7);
  doc.setTextColor(...COULEURS.gris);
  ecrireLigne(colonnes.map((c) => c.titre), true);
  trait(doc, COULEURS.gris, 0.15);
  doc.line(x, y - 3, x + COLONNE.largeur, y - 3);
  doc.setTextColor(...COULEURS.texte);
  // Lignes rangées par nature de la surface 1, avec un total par nature (jamais un total
  // qui additionne des stocks et des terrassements).
  const groupes = grouperParNature(calcules.map((ligne) => ({ ...ligne, nature: ligne.stock.nature })));
  for (const { lignes, total } of groupes) {
    for (const { stock, resultat } of lignes) {
      const nom = stock.nom.length > 14 ? `${stock.nom.slice(0, 13)}…` : stock.nom;
      ecrireLigne([nom, resultat.mode, formaterNombre(resultat.surfacePlan), formaterNombre(resultat.remblai), formaterNombre(resultat.deblai)]);
    }
    if (total) {
      doc.line(x, y - 3, x + COLONNE.largeur, y - 3);
      ecrireLigne([total.titre, '', formaterNombre(total.surfacePlan), formaterNombre(total.remblai), formaterNombre(total.deblai)], true);
    }
  }
  if (calcules.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.text('Aucun stock calculé.', x, y);
    y += 4.4;
  }

  // Calculs dans le contour d'une surface (une feuille chacun, à la suite)
  const comparaisonsCalculees = comparaisons.filter(({ resultat }) => resultat && !resultat.erreurs);
  if (comparaisonsCalculees.length > 0) {
    y += 3;
    doc.setFontSize(7);
    doc.setTextColor(...COULEURS.gris);
    doc.setFont('helvetica', 'bold');
    doc.text('Dans un contour', x, y);
    doc.text('Remblai m³', x + 63, y, { align: 'right' });
    doc.text('Déblai m³', x + COLONNE.largeur - 1, y, { align: 'right' });
    y += 4.4;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...COULEURS.texte);
    for (const { nom, resultat } of comparaisonsCalculees) {
      doc.text(nom.length > 26 ? `${nom.slice(0, 25)}…` : nom, x, y);
      doc.text(formaterNombre(resultat.remblai), x + 63, y, { align: 'right' });
      doc.text(formaterNombre(resultat.deblai), x + COLONNE.largeur - 1, y, { align: 'right' });
      y += 4.4;
    }
  }

  // Remarques : base de chaque calcul, avec la nature des surfaces, et surfaces non couvertes
  y += 2;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(...COULEURS.gris);
  const remarques = [
    'Base A : ligne basse (points du contour). Base Z : plan à une altitude. Base B : comparaison à une surface de référence.',
    ...calcules
      .filter(({ stock }) => stock.description)
      .map(({ stock }) => `${stock.nom} : ${stock.description}.`),
    ...calcules
      .filter(({ resultat }) => resultat.surfaceNonCouverte > 0)
      .map(({ stock, resultat }) => `Attention ${stock.nom} : ${formaterNombre(resultat.surfaceNonCouverte)} m² non couverts par la base.`),
  ];
  for (const remarque of remarques) {
    const lignes = doc.splitTextToSize(remarque, COLONNE.largeur);
    doc.text(lignes, x, y);
    y += lignes.length * 2.8;
  }

  // Légende
  y += 3;
  const legende = [
    [COULEURS.contour, 'Contour du stock'],
    [COULEURS.ligne, 'Ligne de rupture'],
    choix.triangles ? [COULEURS.triangle, 'Triangulation du dessus'] : null,
    choix.courbes && relief ? [[107, 79, 42], `Courbes de niveau (équidistance ${relief.equidistance} m)`] : null,
  ].filter(Boolean);
  for (const [couleur, texte] of legende) {
    trait(doc, couleur, 0.5);
    doc.line(x, y - 1, x + 6, y - 1);
    doc.text(texte, x + 8, y);
    y += 3.4;
  }
  if (choix.couleurs && relief) {
    // Échelle des couleurs : du plus bas au plus haut
    const largeur = 50;
    const pas = 20;
    for (let i = 0; i < pas; i++) {
      const altitude = relief.plage.min + ((i + 0.5) / pas) * (relief.plage.max - relief.plage.min);
      doc.setFillColor(...couleurRVB(altitude, relief.plage));
      doc.rect(x + (i * largeur) / pas, y - 2, largeur / pas + 0.1, 2.5, 'F');
    }
    doc.text(formaterNombre(relief.plage.min), x, y + 3);
    doc.text(`${formaterNombre(relief.plage.max)} m`, x + largeur, y + 3, { align: 'right' });
    y += 7;
  }
  if (ecarts) y = dessinerLegendeEcarts(doc, x, y + 1, ecarts);

  dessinerCartouche(doc, cartouche);
  // Fin de la légende : les photos peuvent se placer en dessous.
  return y;
}

/** Cartouche en bas à droite : logo, puis affaire, lieu, date, dessiné par, échelle, coordonnées, fichier. */
export function dessinerCartouche(doc, cartouche) {
  const r = miseCommune();
  if (r) {
    if (!r.cartoucheActif) return;
    const { cartouche: K, texteCartouche: T, kc } = boitesCartoucheCommun(r);
    return cartoucheCommun(doc, K, T, kc, r, champsDuCartouche(cartouche, r, texteFormat()));
  }
  const x = COLONNE.x;
  // Cartouche en bas à droite
  const lignesCartouche = [
    ['Affaire', cartouche.affaire || '-'],
    ['Désignation', cartouche.lieu || '-'],
    ['Date', cartouche.date || '-'],
    ['Dessiné par', cartouche.dessinePar || '-'],
    ['Échelle', cartouche.texteEchelle ?? `1:${cartouche.echelle}`],
    ['Coordonnées', 'MN95 (m)'],
    ['Fichier de points', cartouche.fichierPoints || '-'],
  ];
  const hauteurLigne = HAUTEUR_LIGNE_CARTOUCHE;
  trait(doc, COULEURS.texte, 0.3);
  // Case du logo, en haut du cartouche
  doc.rect(x, Y_CARTOUCHE, COLONNE.largeur, HAUTEUR_LOGO_CARTOUCHE);
  // 0.406.0 : logo par défaut du fichier entreprise (aucun sans fichier), à ses proportions, 8 mm de haut au plus.
  const logo = imageLogo('defaut');
  if (logo) {
    try {
      const { width, height } = doc.getImageProperties(logo);
      const h = Math.min(LOGO.hauteur, ((COLONNE.largeur - 4) * height) / width);
      doc.addImage(logo, x + 2, Y_CARTOUCHE + (HAUTEUR_LOGO_CARTOUCHE - h) / 2, (h * width) / height, h);
    } catch {
      // image illisible : la case reste vide
    }
  }
  const yCartouche = Y_CARTOUCHE + HAUTEUR_LOGO_CARTOUCHE;
  doc.rect(x, yCartouche, COLONNE.largeur, lignesCartouche.length * hauteurLigne);
  lignesCartouche.forEach(([titre, valeur], i) => {
    const yl = yCartouche + i * hauteurLigne;
    if (i > 0) doc.line(x, yl, x + COLONNE.largeur, yl);
    doc.setFontSize(6);
    doc.setTextColor(...COULEURS.gris);
    doc.setFont('helvetica', 'normal');
    doc.text(titre, x + 1.5, yl + 2.4);
    doc.setFontSize(8);
    doc.setTextColor(...COULEURS.texte);
    doc.setFont('helvetica', 'bold');
    const texte = doc.splitTextToSize(String(valeur), COLONNE.largeur - 3)[0];
    doc.text(texte, x + 1.5, yl + 5.2);
  });
  doc.setFont('helvetica', 'normal');
}

/** « A4 paysage » : format de la feuille en cours. */
function texteFormat() {
  return `${String(PAGE.format ?? 'a4').toUpperCase()} ${PAGE.orientation ?? 'paysage'}`;
}

/** Trait de chaque coupe sur le plan (tirets bleu nuit), avec son nom à chaque bout (A et A'). */
function dessinerTraitsCoupes(doc, coupes, versPapier) {
  for (const coupe of coupes) {
    const a = versPapier(coupe.debut);
    const b = versPapier(coupe.fin);
    trait(doc, COULEURS.texte, 0.4);
    doc.setLineDashPattern([2, 1], 0);
    doc.line(a.x, a.y, b.x, b.y);
    doc.setLineDashPattern([], 0);
    const longueur = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const [ux, uy] = [(b.x - a.x) / longueur, (b.y - a.y) / longueur];
    doc.setFillColor(...COULEURS.texte);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...COULEURS.texte);
    for (const [bout, texte, sens] of [[a, coupe.nom, -1], [b, `${coupe.nom}'`, 1]]) {
      doc.circle(bout.x, bout.y, 0.6, 'F');
      doc.text(texte, bout.x + sens * ux * 3.5, bout.y + sens * uy * 3.5 + 1.2, { align: 'center' });
    }
    doc.setFont('helvetica', 'normal');
  }
}

/**
 * PDF d'une vue 3D (0.373.0) : A4 paysage, l'image dans le cadre du plan (proportions gardées), à droite le titre
 * (nom de la vue), la note « sans échelle » et le cartouche. image : data URL PNG ; largeur, hauteur : pixels de l'image.
 */
export function creerPdfVue3d({ image, largeur, hauteur, cartouche = {}, titre = 'Vue 3D', note = '' }) {
  appliquerFormat('a4', 'paysage');
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  doc.setFont('helvetica', 'normal');
  dessinerCadres(doc);
  const k = Math.min((CADRE_PLAN.largeur - 4) / largeur, (CADRE_PLAN.hauteur - 4) / hauteur);
  const [l, h] = [largeur * k, hauteur * k];
  doc.addImage(image, 'PNG', CADRE_PLAN.x + (CADRE_PLAN.largeur - l) / 2, CADRE_PLAN.y + (CADRE_PLAN.hauteur - h) / 2, l, h);
  const y = dessinerTitre(doc, doc.splitTextToSize(titre, COLONNE.largeur)[0]);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...COULEURS.gris);
  doc.text(doc.splitTextToSize(`Vue en perspective, sans échelle.${note ? ` ${note}` : ''} Coordonnées MN95, altitudes en m.`, COLONNE.largeur), COLONNE.x, y);
  dessinerCartouche(doc, { ...cartouche, texteEchelle: 'sans échelle (3D)' });
  return doc;
}

/** Coupes par feuille A4 (0.370.0). */
export const COUPES_PAR_PAGE = 3;

/** Vrai si la coupe a quelque chose à dessiner (surfaces, points, objets…). coupe : { profils, optionsDessin }. */
function coupeDessinable(coupe) {
  return Boolean(coupe.debut && coupe.fin && preparerDessinCoupe(coupe, coupe.profils ?? [], 100, 60, coupe.optionsDessin ?? {}));
}

/**
 * PDF des coupes seules (0.370.0, Exporter de la fenêtre Coupe) : A4 paysage, 3 coupes par feuille, cartouche.
 * coupes : [{ ...coupe, profils, optionsDessin }]. Renvoie le document jsPDF (null s'il n'y a rien à dessiner).
 */
export function creerPdfCoupes({ coupes, cartouche }) {
  const dessinables = coupes.filter(coupeDessinable);
  if (dessinables.length === 0) return null;
  appliquerFormat('a4', 'paysage');
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  doc.setFont('helvetica', 'normal');
  for (let debut = 0; debut < dessinables.length; debut += COUPES_PAR_PAGE) {
    if (debut > 0) doc.addPage('a4', 'landscape');
    dessinerPageCoupes(doc, dessinables.slice(debut, debut + COUPES_PAR_PAGE), cartouche);
  }
  return doc;
}

/**
 * Feuille « Coupes » : les coupes l'une sous l'autre dans le cadre de gauche ; à droite le titre,
 * les échelles de chaque coupe, la légende des surfaces et le cartouche.
 */
function dessinerPageCoupes(doc, coupes, cartouche) {
  dessinerCadres(doc);
  const hauteurCoupe = CADRE_PLAN.hauteur / coupes.length;
  const dessins = coupes.map((coupe, i) => {
    const zone = { x: CADRE_PLAN.x + 3, y: CADRE_PLAN.y + i * hauteurCoupe + 4, largeur: CADRE_PLAN.largeur - 6, hauteur: hauteurCoupe - 8 };
    const dessin = preparerDessinCoupe(coupe, coupe.profils ?? [], zone.largeur, zone.hauteur, coupe.optionsDessin ?? {});
    if (i > 0) {
      trait(doc, COULEURS.gris, 0.2);
      doc.line(CADRE_PLAN.x, CADRE_PLAN.y + i * hauteurCoupe, CADRE_PLAN.x + CADRE_PLAN.largeur, CADRE_PLAN.y + i * hauteurCoupe);
    }
    // Le dessin, ajusté au relief, est centré en hauteur dans sa part de la feuille.
    dessinerCoupePdf(doc, dessin, zone.x, zone.y + (zone.hauteur - dessin.hauteurTotale) / 2);
    return { coupe, dessin };
  });

  // Colonne de droite : titre, échelles, légende, cartouche
  const x = COLONNE.x;
  let y = dessinerTitre(doc, 'Coupes');
  for (const { coupe, dessin } of dessins) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...COULEURS.texte);
    doc.text(dessin.titre, x, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...COULEURS.gris);
    doc.text(`${texteEchellesCoupe(dessin)} · longueur ${formaterNombre(longueurCoupe(coupe.debut, coupe.fin))} m`, x, y + 3.2);
    y += 8;
  }
  // Légende : une couleur par surface traversée
  const legende = new Map();
  for (const { dessin } of dessins) for (const { nom, couleur } of dessin.courbes) if (!legende.has(nom)) legende.set(nom, couleur);
  y += 2;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(...COULEURS.texte);
  doc.text('Surfaces', x, y);
  y += 3.5;
  doc.setFont('helvetica', 'normal');
  for (const [nom, couleur] of legende) {
    trait(doc, couleur, 0.6);
    doc.line(x, y - 0.8, x + 6, y - 0.8);
    doc.text(doc.splitTextToSize(nom, COLONNE.largeur - 9)[0], x + 8, y);
    y += 3.6;
  }
  doc.setFontSize(6);
  doc.setTextColor(...COULEURS.gris);
  doc.text(doc.splitTextToSize('Altitudes et longueurs en m. Coupes tracées sur le plan (A – A\', B – B\'…). Rond vide : point posé sur la surface.', COLONNE.largeur), x, y + 2);
  const texteEchelle = dessins.map(({ dessin }) => `1:${dessin.echelle}`).join(' / ');
  dessinerCartouche(doc, { ...cartouche, texteEchelle });
}

/** Dessine une coupe préparée par preparerDessinCoupe (mesures en mm), décalée de (ox, oy). */
function dessinerCoupePdf(doc, dessin, ox, oy) {
  const { cadre } = dessin;
  const X = (x) => ox + x;
  const Y = (y) => oy + y;
  const xFin = dessin.cotesX.at(-1).x; // fin de la coupe (A')
  // Quadrillage léger aux cotes
  trait(doc, [221, 226, 230], 0.1);
  for (const { x } of dessin.cotesX) doc.line(X(x), Y(cadre.y), X(x), Y(cadre.y + cadre.hauteur));
  for (const { y } of dessin.cotesY) doc.line(X(cadre.x), Y(y), X(xFin), Y(y));
  // Axes
  trait(doc, COULEURS.texte, 0.25);
  doc.line(X(cadre.x), Y(cadre.y), X(cadre.x), Y(cadre.y + cadre.hauteur));
  doc.line(X(cadre.x), Y(cadre.y + cadre.hauteur), X(xFin), Y(cadre.y + cadre.hauteur));
  // Cotes de longueur (en bas) et d'altitude (à gauche)
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6);
  doc.setTextColor(...COULEURS.gris);
  for (const { x, texte } of dessin.cotesX) doc.text(texte, X(x), Y(cadre.y + cadre.hauteur + 3.6), { align: 'center' });
  for (const { y, texte } of dessin.cotesY) doc.text(texte, X(cadre.x - 1), Y(y + 0.9), { align: 'right' });
  // Noms des extrémités (A et A') et titre
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...COULEURS.texte);
  for (const { x, texte } of dessin.extremites) doc.text(texte, X(x), Y(cadre.y - 1.5), { align: 'center' });
  doc.setFontSize(7);
  // 0.370.0 : titre au-dessus des noms A / A' (il les recouvrait quand la coupe prend toute la largeur).
  doc.text(`${dessin.titre}   ${texteEchellesCoupe(dessin)}`, X(cadre.x + cadre.largeur), Y(cadre.y - 5.2), { align: 'right' });
  doc.setFont('helvetica', 'normal');
  // 0.370.0 : profondeur de vue (couleur éclaircie), objets coupés, tranchées et tuyaux, limites du cadastre.
  const ligneBrisee = (pts) => {
    for (let i = 0; i + 1 < pts.length; i++) doc.line(X(pts[i].x), Y(pts[i].y), X(pts[i + 1].x), Y(pts[i + 1].y));
  };
  for (const { couleur, lignes } of dessin.arrieres ?? []) {
    trait(doc, eclaircir(couleur, 0.7), 0.25);
    for (const ligne of lignes) ligneBrisee(ligne);
  }
  for (const o of dessin.objets ?? []) {
    const rvb = hexEnRvb(o.couleur ?? '#64748b');
    trait(doc, o.pale ? eclaircir(rvb, 0.7) : rvb, 0.25);
    if (o.ferme && o.points.length >= 3) {
      doc.setFillColor(...eclaircir(rvb, o.pale ? 0.92 : 0.8));
      polygonePlein(doc, o.points.map((p) => ({ x: X(p.x), y: Y(p.y) })), 'FD');
    } else ligneBrisee(o.points);
  }
  for (const t of dessin.tuyaux ?? []) {
    const rvb = hexEnRvb(t.couleur ?? '#64748b');
    if (t.forme.length > 1) {
      trait(doc, [146, 64, 14], 0.2);
      doc.setLineDashPattern([0.8, 0.5], 0);
      ligneBrisee(t.forme);
      doc.setLineDashPattern([], 0);
    }
    trait(doc, rvb, 0.3);
    doc.setFillColor(...eclaircir(rvb, 0.6));
    doc.ellipse(X(t.cx), Y(t.cy), t.rx, t.ry, 'FD');
  }
  trait(doc, [101, 163, 13], 0.4);
  for (const l of dessin.limites ?? []) doc.line(X(l.x), Y(l.y - 3), X(l.x), Y(l.y + 1));
  // Profils des surfaces
  for (const { couleur, lignes } of dessin.courbes) {
    trait(doc, couleur, 0.45);
    for (const ligne of lignes) ligneBrisee(ligne);
  }
  // Points proches (rond plein ; rond vide s'il est posé sur la surface) et leur nom.
  doc.setFontSize(5);
  doc.setTextColor(...COULEURS.texte);
  for (const p of dessin.points ?? []) {
    trait(doc, COULEURS.texte, 0.2);
    doc.setFillColor(...(p.posee ? [255, 255, 255] : COULEURS.texte));
    doc.circle(X(p.x), Y(p.y), 0.6, 'FD');
    doc.text(String(p.nom ?? ''), X(p.x), Y(p.y - 1.3), { align: 'center' });
  }
  // Mesures : trait pointillé et texte au milieu.
  for (const m of dessin.mesures ?? []) {
    trait(doc, COULEURS.texte, 0.25);
    doc.setLineDashPattern([1, 0.6], 0);
    doc.line(X(m.x1), Y(m.y1), X(m.x2), Y(m.y2));
    doc.setLineDashPattern([], 0);
    doc.setFont('helvetica', 'bold');
    doc.text(m.texte, X((m.x1 + m.x2) / 2), Y(Math.min(m.y1, m.y2) - 1.5), { align: 'center' });
    doc.setFont('helvetica', 'normal');
  }
}

/** Couleur [R, V, B] mélangée avec du blanc (part = 0 : la couleur, 1 : blanc). */
function eclaircir([r, v, b], part) {
  return [r, v, b].map((c) => Math.round(c + (255 - c) * part));
}

/** Choisit la couleur et l'épaisseur (mm) des traits. */
export function trait(doc, couleur, epaisseur) {
  doc.setDrawColor(...couleur);
  doc.setLineWidth(epaisseur);
}

/**
 * Cotes des courbes maîtresses (0.154.0) : altitude tous les 20 m le long de la courbe, dans son
 * sens (jamais à l'envers), centrée sur la courbe. segments : sortie de courbesDeNiveau.
 */
export function ecrireCotesCourbes(doc, segments, equidistance, versPapier) {
  const maitresses = segments.filter((s) => estMaitresse(s.altitude, equidistance));
  const cotes = cotesDesCourbes(chainerCourbes(maitresses), 20);
  if (cotes.length === 0) return;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5);
  doc.setTextColor(107, 79, 42);
  for (const cote of cotes.slice(0, 1500)) {
    const p = versPapier(cote);
    const texte = texteCote(cote.altitude);
    const largeur = doc.getTextWidth(texte);
    const r = (cote.angle * Math.PI) / 180;
    // Centré : on recule d'une demi-largeur le long de la courbe, et d'un demi-corps vers le bas.
    const x = p.x - (largeur / 2) * Math.cos(r) + 0.6 * Math.sin(r);
    const y = p.y + (largeur / 2) * Math.sin(r) + 0.6 * Math.cos(r);
    doc.text(texte, x, y, { angle: cote.angle });
  }
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...COULEURS.texte);
}
