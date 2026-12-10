// PDF d'une liste de points (0.104.2, Projet › Exporter › Listes de points) : un tableau avec toutes
// les infos connues de chaque point (mêmes colonnes que le CSV), sur A4 paysage, autant de feuilles
// que nécessaire. Option : des feuilles de photos à la suite (les photos rattachées aux points).
import { jsPDF } from 'jspdf';
import { cartouchePiedDePage } from './feuille-commune.js';
import { TITRES_INFOS, TITRES_CHANTIER, TITRES_ANNOTATION, infosDuPoint, avecChantier, infosChantier, avecAnnotation, infosAnnotation, TITRES_QUI, infosQui } from './points.js';
import { appliquerFormat, dessinerPagePhotos, PHOTOS_PAR_PAGE, COULEURS } from './pdf.js';

const MARGE = 10; // mm
const HAUTEUR_LIGNE = 5.2;
// Largeur et alignement des colonnes (mm ; total 277 = largeur utile de l'A4 paysage). g = gauche, d = droite.
const COLONNES = [
  ['g', 27], ['d', 24], ['d', 24], ['d', 19], ['g', 27], ['g', 17], ['g', 16], ['d', 14], ['d', 14], ['g', 17], ['d', 11], ['d', 11], ['d', 11], ['d', 15], ['d', 13], ['g', 17], ['g', 22], ['g', 26], // 0.502.0 : + Utilisateur, Appareil (largeurs ramenées à 277 mm)
];
// Levé chantier (0.175.0) : colonnes propres (total 277 mm), sans les précisions GNSS.
// 0.492.0 (n° 162) : colonne « Type » (nom complet) après le libellé. 0.497.0 : colonne « Largeur » avant la remarque.
const COLONNES_CHANTIER = [['g', 23], ['d', 22], ['d', 22], ['d', 19], ['g', 12], ['g', 16], ['g', 16], ['g', 13], ['d', 12], ['d', 10], ['d', 18], ['d', 16], ['d', 16], ['d', 15], ['g', 14], ['d', 9], ['g', 10], ['g', 14], ['g', 20], ['g', 22], ['g', 26]]; // 0.502.0 : + Utilisateur, Appareil ; 0.501.0 : + « Autres listes » (les largeurs sont ramenées à 277 mm)
// Annotations (0.180.0) : colonnes propres (total 277 mm), les remarques ont la plus grande place.
const COLONNES_ANNOTATION = [['g', 30], ['d', 24], ['d', 24], ['d', 19], ['g', 20], ['g', 14], ['g', 20], ['d', 14], ['g', 112]];
const TITRES_PDF_CHANTIER = [...TITRES_INFOS.slice(0, 4), ...TITRES_CHANTIER, ...TITRES_QUI];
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
  const lignesDuTableau = points.map((p) => (annotation ? infosAnnotation(p) : chantier ? [...infosDuPoint(p, roles).slice(0, 4), ...infosChantier(p), ...infosQui(p)] : [...infosDuPoint(p, roles), avecPhoto.has(p.nom) ? 'oui' : '', ...infosQui(p)]));
  // 0.245.0 (audit) : les colonnes vides pour tous les points sont retirées (nom, Est, Nord et altitude restent) ; les autres s'élargissent.
  const gardees = toutesColonnes.map((_, i) => i < 4 || lignesDuTableau.length === 0 || lignesDuTableau.some((l) => String(l[i] ?? '').trim() !== ''));
  const largeurTotale = 277; // largeur utile de l'A4 paysage (mm)
  const largeurGardee = toutesColonnes.reduce((somme, [, largeur], i) => somme + (gardees[i] ? largeur : 0), 0);
  const facteur = largeurTotale / largeurGardee;
  const colonnes = toutesColonnes.filter((_, i) => gardees[i]).map(([aligne, largeur]) => [aligne, largeur * facteur]);
  const titres = tousTitres.filter((_, i) => gardees[i]);
  const garder = (l) => l.filter((_, i) => gardees[i]);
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
    return enteteTableau(doc, 24, titres, colonnes);
  };
  let y = feuille();
  for (const l of lignesDuTableau) {
    if (y > 210 - MARGE - HAUTEUR_LIGNE) y = feuille();
    ligne(doc, y, garder(l), false, colonnes);
    y += HAUTEUR_LIGNE;
  }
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
  doc.setFillColor(232, 236, 239);
  doc.rect(MARGE, y - 3.8, 277, HAUTEUR_LIGNE, 'F');
  ligne(doc, y, titres, true, colonnes);
  return y + HAUTEUR_LIGNE;
}

/** Une ligne de texte, une case par colonne (texte coupé s'il ne tient pas). */
function ligne(doc, y, textes, gras, colonnes) {
  doc.setFont('helvetica', gras ? 'bold' : 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(...COULEURS.texte);
  let x = MARGE;
  colonnes.forEach(([aligne, largeur], i) => {
    const texte = doc.splitTextToSize(String(textes[i] ?? ''), largeur - 2)[0] ?? '';
    doc.text(texte, aligne === 'd' ? x + largeur - 1 : x + 1, y, { align: aligne === 'd' ? 'right' : 'left' });
    x += largeur;
  });
  if (!gras) {
    doc.setDrawColor(225, 229, 232);
    doc.setLineWidth(0.1);
    doc.line(MARGE, y + 1.4, MARGE + 277, y + 1.4);
  }
}
