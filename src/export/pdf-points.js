// PDF d'une liste de points (0.104.2, Projet › Exporter › Listes de points) : un tableau avec toutes
// les infos connues de chaque point (mêmes colonnes que le CSV), sur A4 paysage, autant de feuilles
// que nécessaire. Option : des feuilles de photos à la suite (les photos rattachées aux points).
import { jsPDF } from 'jspdf';
import { cartouchePiedDePage, hauteurCartouchePied } from './feuille-commune.js';
import { TITRES_INFOS, TITRES_CHANTIER, TITRES_ANNOTATION, infosDuPoint, avecChantier, infosChantier, avecAnnotation, infosAnnotation, TITRES_QUI, infosQui, typeDuLibelle } from './points.js';
import { pointsParFamille } from '../topo/familles-points.js';
import { appliquerFormat, dessinerPagePhotos, PHOTOS_PAR_PAGE, COULEURS } from './pdf.js';

const MARGE = 10; // mm
const HAUTEUR_LIGNE = 5.2;
// Largeur et alignement des colonnes (mm ; total 277 = largeur utile de l'A4 paysage). g = gauche, d = droite.
const COLONNES = [
  ['g', 27], ['d', 24], ['d', 24], ['d', 19], ['g', 27], ['g', 17], ['g', 16], ['d', 14], ['d', 14], ['g', 17], ['d', 11], ['d', 11], ['d', 11], ['d', 15], ['d', 13], ['g', 17], ['g', 22], ['g', 26], // 0.502.0 : + Utilisateur, Appareil (largeurs ramenées à 277 mm)
];
// Levé chantier (0.175.0) : colonnes propres (total 277 mm), sans les précisions GNSS.
// 0.492.0 (n° 162) : colonne « Type » (nom complet) après le libellé. 0.497.0 : colonne « Largeur » avant la remarque.
const COLONNES_CHANTIER = [['g', 23], ['d', 22], ['d', 22], ['d', 19], ['g', 12], ['g', 16], ['g', 16], ['g', 13], ['d', 12], ['d', 10], ['d', 18], ['d', 16], ['d', 16], ['d', 15], ['g', 14], ['d', 9], ['g', 10], ['g', 12], ['g', 14], ['g', 20], ['g', 22], ['g', 26]]; // 0.539.0 : + Côté (bordure) ; 0.502.0 : + Utilisateur, Appareil ; 0.501.0 : + « Autres listes » (les largeurs sont ramenées à 277 mm)
// Annotations (0.180.0) : colonnes propres (total 277 mm), les remarques ont la plus grande place.
const COLONNES_ANNOTATION = [['g', 30], ['d', 24], ['d', 24], ['d', 19], ['g', 20], ['g', 14], ['g', 20], ['d', 14], ['g', 112]];
const TITRES_PDF_CHANTIER = [...TITRES_INFOS.slice(0, 4), ...TITRES_CHANTIER.map((t) => (t === 'Nombre' ? 'Nb' : t)), ...TITRES_QUI];
const TITRES = [...TITRES_INFOS.map((t) => t.replace('Précision', 'Préc.').replace('Âge corrections', 'Âge corr.').replace('Satellites', 'Sat.')), 'Photo', ...TITRES_QUI];

/**
 * Crée le PDF. { titre (nom de la liste), points, roles (Map nom → rôle), cartouche ({ affaire, date }),
 * photos (facultatif : [{ point, image (JPEG), largeur, hauteur, legende, surface }]) }. Renvoie un Blob.
 */
export function pdfPoints({ titre, points, roles = new Map(), cartouche = {}, photos = [] }) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const avecPhoto = new Set(photos.map((p) => p.point).filter(Boolean));
  let page = 0;
  const annotation = avecAnnotation(points);
  const chantier = !annotation && avecChantier(points);
  const toutesColonnes = annotation ? COLONNES_ANNOTATION : chantier ? COLONNES_CHANTIER : COLONNES;
  const tousTitres = annotation ? TITRES_ANNOTATION : chantier ? TITRES_PDF_CHANTIER : TITRES;
  const infos = (p) => (annotation ? infosAnnotation(p) : chantier ? [...infosDuPoint(p, roles).slice(0, 4), ...infosChantier(p), ...infosQui(p)] : [...infosDuPoint(p, roles), avecPhoto.has(p.nom) ? 'oui' : '', ...infosQui(p)]);
  const largeurTotale = 277; // largeur utile de l'A4 paysage (mm)
  // 0.539.0 (n° 203) : levé chantier : un tableau par famille (chambres, tuyaux, bordures…), chacun avec ses colonnes.
  const sections = (chantier ? pointsParFamille(points, typeDuLibelle) : [{ titre: null, points }]).map(({ titre: titreSection, points: pts }) => {
    const lignesDuTableau = pts.map(infos);
    // 0.245.0 (audit) : les colonnes vides pour tous les points sont retirées (nom, Est, Nord et altitude restent) ; les autres s'élargissent.
    const gardees = toutesColonnes.map((_, i) => i < 4 || lignesDuTableau.length === 0 || lignesDuTableau.some((l) => String(l[i] ?? '').trim() !== ''));
    const largeurGardee = toutesColonnes.reduce((somme, [, largeur], i) => somme + (gardees[i] ? largeur : 0), 0);
    const facteur = largeurTotale / largeurGardee;
    const colonnes = toutesColonnes.filter((_, i) => gardees[i]).map(([aligne, largeur]) => [aligne, largeur * facteur]);
    const garder = (l) => l.filter((_, i) => gardees[i]);
    return { titre: titreSection, colonnes, titres: tousTitres.filter((_, i) => gardees[i]), lignes: lignesDuTableau.map(garder) };
  });
  const feuille = () => {
    if (page++ > 0) doc.addPage('a4', 'landscape');
    doc.setTextColor(...COULEURS.texte);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text(page === 1 ? titre : `${titre} (suite)`, MARGE, 14);
    doc.setFillColor(...COULEURS.ambre);
    doc.rect(MARGE, 16, 24, 0.9, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COULEURS.gris);
    const entete = [cartouche.affaire ? `Affaire ${cartouche.affaire}` : null, `${points.length} point(s)`, cartouche.date || null, cartouche.dessinePar ? `Dessiné par ${cartouche.dessinePar}` : null].filter(Boolean).join(' · ');
    doc.text(entete, 297 - MARGE, 14, { align: 'right' });
    return 24;
  };
  const titreDeSection = (y, texte) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...COULEURS.texte);
    doc.text(texte, MARGE, y);
    return y + 5;
  };
  let y = feuille();
  // 0.535.0 (n° 201, R2) : place du cartouche en bas de la dernière page : si les dernières lignes ne la laissent pas, une
  // partie d'entre elles passe sur la page suivante, avec le cartouche (plus de page avec le cartouche seul).
  const basPage = 210 - MARGE;
  const basDerniere = basPage - hauteurCartouchePied({ largeur: 297, hauteur: 210 }, MARGE);
  sections.forEach((section, k) => {
    const derniere = k === sections.length - 1;
    const hauteurs = section.lignes.map((l) => hauteurLigne(doc, l, section.colonnes));
    const hauteurEntete = hauteurLigne(doc, section.titres, section.colonnes, true);
    // Le titre de la famille, ses titres de colonnes et au moins une ligne restent ensemble.
    if (y + (section.titre ? 5 : 0) + hauteurEntete + (hauteurs[0] ?? 0) > basPage) y = feuille();
    if (section.titre) y = titreDeSection(y + (y > 30 ? 3 : 0), section.titre);
    y = enteteTableau(doc, y, section.titres, section.colonnes);
    hauteurs.forEach((h, i) => {
      const reste = hauteurs.slice(i).reduce((a, b) => a + b, 0);
      const tientIci = y + h <= basPage;
      // Tout le reste tient sur cette page mais pas avec le cartouche : la dernière ligne au moins part sur la suivante.
      const laisserPlace = derniere && i === hauteurs.length - 1 && y + reste > basDerniere && y > 40;
      if (!tientIci || laisserPlace) {
        y = feuille();
        if (section.titre) y = titreDeSection(y, `${section.titre} (suite)`);
        y = enteteTableau(doc, y, section.titres, section.colonnes);
      }
      ligne(doc, y, section.lignes[i], false, section.colonnes);
      y += h;
    });
  });
  if (points.length === 0) {
    doc.setFontSize(9);
    doc.text('Aucun point.', MARGE + 2, y + 2);
  }
  // 0.377.0 : cartouche de la mise en page commune, en bas de la dernière page du tableau.
  cartouchePiedDePage(doc, { largeur: 297, hauteur: 210 }, y, { ...cartouche, titre }, { format: 'a4', sens: 'paysage', marge: MARGE });
  // Feuilles de photos à la suite (case « avec les photos »).
  if (photos.length > 0) {
    appliquerFormat('a4');
    for (let debut = 0; debut < photos.length; debut += PHOTOS_PAR_PAGE) {
      doc.addPage('a4', 'landscape');
      dessinerPagePhotos(doc, photos.slice(debut, debut + PHOTOS_PAR_PAGE), cartouche);
    }
  }
  return doc.output('blob');
}

/** Ligne de titres du tableau (fond gris) ; renvoie le y de la première ligne de points. */
function enteteTableau(doc, y, titres, colonnes) {
  const h = hauteurLigne(doc, titres, colonnes, true);
  doc.setFillColor(232, 236, 239);
  doc.rect(MARGE, y - 3.8, 277, h, 'F');
  ligne(doc, y, titres, true, colonnes);
  return y + h;
}

const INTERLIGNE = 2.5; // mm entre les deux lignes d'une case
/** 0.535.0 (n° 201, R27) : le texte d'une case sur 2 lignes au plus (« Angle de bâtiment » n'est plus coupé). */
function lignesDeCase(doc, texte, largeur) {
  const morceaux = doc.splitTextToSize(String(texte ?? ''), largeur - 2);
  if (morceaux.length <= 2) return morceaux;
  return [morceaux[0], `${doc.splitTextToSize(morceaux.slice(1).join(' '), largeur - 3)[0]}…`];
}

/** Hauteur d'une ligne du tableau (mm) : 1 ou 2 lignes de texte selon la case la plus longue. */
function hauteurLigne(doc, textes, colonnes, gras = false) {
  doc.setFont('helvetica', gras ? 'bold' : 'normal');
  doc.setFontSize(6.8);
  const deux = colonnes.some(([, largeur], i) => lignesDeCase(doc, textes[i], largeur).length > 1);
  return HAUTEUR_LIGNE + (deux ? INTERLIGNE : 0);
}

/** Une ligne de texte, une case par colonne (2 lignes au plus par case). */
function ligne(doc, y, textes, gras, colonnes) {
  doc.setFont('helvetica', gras ? 'bold' : 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(...COULEURS.texte);
  let x = MARGE;
  let deux = false;
  colonnes.forEach(([aligne, largeur], i) => {
    const morceaux = lignesDeCase(doc, textes[i], largeur);
    if (morceaux.length > 1) deux = true;
    morceaux.forEach((texte, k) => doc.text(texte, aligne === 'd' ? x + largeur - 1 : x + 1, y + k * INTERLIGNE, { align: aligne === 'd' ? 'right' : 'left' }));
    x += largeur;
  });
  if (!gras) {
    doc.setDrawColor(225, 229, 232);
    doc.setLineWidth(0.1);
    doc.line(MARGE, y + 1.4 + (deux ? INTERLIGNE : 0), MARGE + 277, y + 1.4 + (deux ? INTERLIGNE : 0));
  }
}
