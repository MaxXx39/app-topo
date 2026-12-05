// Export d'une mesure rapide (0.158.0, validé le 08.11) :
// - PDF (A4 portrait) : le croquis de la mesure (points numérotés, longueur 2D de chaque côté),
//   le résumé (longueurs, Δh, pente ou périmètres et surfaces), puis les tableaux des points et des
//   côtés, sur autant de feuilles que nécessaire ;
// - DXF (R12, MN95) : calques MESURE_POINTS (points 3D), MESURE_NOMS (numéro / nom), MESURE_LIGNES
//   (polyligne 3D, fermée dès 3 points) et MESURE_TEXTES (longueur de chaque côté, résumé).
import { jsPDF } from 'jspdf';
import { cartouchePiedDePage, nordCommun, barreCommune, miseCommune } from './feuille-commune.js';
import { formaterNombre } from '../topo/format.js';
import { pointsDuCote, figureDecoupee } from '../topo/mesure-rapide.js';
import { COULEURS } from './pdf.js';
import { ECHELLES, barreEchellePapier } from './echelle.js';
import { ecrireDxf, xyz, texteCentre, texteAscii, polyligne3D } from './dxf.js';

const MARGE = 15; // mm
// Cadre du croquis sur la feuille (mm) ; 0.159.0 : une image de fond (photo swisstopo et / ou plans DXF)
// peut y être posée, faite à la même échelle (voir cadreDuCroquis).
export const LARGEUR_CROQUIS = 210 - 2 * MARGE;
export const HAUTEUR_CROQUIS = 110;
const VIOLET = [124, 58, 237];
// Échelles du croquis : celles du plan imprimé, avec des plus grandes pour les petites mesures.
const ECHELLES_MESURE = [1, 2, 5, 10, 20, 25, 50, ...ECHELLES];

const nombre = (valeur) => (valeur == null ? '—' : formaterNombre(valeur));
const pente = (valeur) => (valeur == null ? '—' : `${valeur.toFixed(2)} %`);

/** Lignes du résumé : [libellé, valeur]. */
export function lignesResume(mesure) {
  const { points, cotes, ferme } = mesure;
  if (points.length === 1) {
    const p = points[0];
    return [['Nom', p.nom || '—'], ['Est', nombre(p.est)], ['Nord', nombre(p.nord)], ['Altitude', nombre(p.altitude)]];
  }
  if (points.length === 2) {
    const c = cotes[0];
    return [
      ['Longueur 2D', `${nombre(c.longueur2d)} m`], ['Longueur 3D', `${nombre(c.longueur3d)} m`],
      ['Altitude 1', nombre(points[0].altitude)], ['Altitude 2', nombre(points[1].altitude)],
      ['Δh', `${nombre(c.deltaH)} m`], ['Pente', pente(c.pente)],
    ];
  }
  if (points.length >= 3 && !ferme) {
    return [['Longueur 2D', `${nombre(mesure.longueur2d)} m`], ['Longueur 3D', `${nombre(mesure.longueur3d)} m`]];
  }
  if (points.length >= 3) {
    return [
      ['Périmètre 2D', `${nombre(ferme.perimetre2d)} m`], ['Périmètre 3D', `${nombre(ferme.perimetre3d)} m`],
      ['Surface 2D', `${nombre(ferme.surface2d)} m²`], ['Surface 3D', `${nombre(ferme.surface3d)} m²`],
    ];
  }
  return [];
}

/** Nom affiché d'un point de la mesure : son nom s'il en a un, sinon son numéro. */
const nomDuPoint = (p, i) => p.nom || String(i + 1);

/**
 * Échelle et centre du croquis : { echelle (mm de feuille par m), estCentre, nordCentre, zone } où zone =
 * { estMin, estMax, nordMin, nordMax } couvre tout le cadre (pour fabriquer l'image de fond).
 */
export function cadreDuCroquis(points, l = LARGEUR_CROQUIS, h = HAUTEUR_CROQUIS) {
  const est = points.map((p) => p.est);
  const nord = points.map((p) => p.nord);
  const [eMin, eMax, nMin, nMax] = [Math.min(...est), Math.max(...est), Math.min(...nord), Math.max(...nord)];
  const etendue = Math.max(eMax - eMin, nMax - nMin, 1);
  const ajustee = Math.min((l - 24) / Math.max(eMax - eMin, etendue * 0.2), (h - 24) / Math.max(nMax - nMin, etendue * 0.2));
  // 0.161.0 : échelle normalisée (1:50, 1:100…), la plus grande qui laisse tout dans le cadre.
  const denominateur = ECHELLES_MESURE.find((e) => 1000 / e <= ajustee) ?? ECHELLES_MESURE.at(-1);
  const echelle = 1000 / denominateur;
  const estCentre = (eMin + eMax) / 2;
  const nordCentre = (nMin + nMax) / 2;
  const [demiL, demiH] = [l / 2 / echelle, h / 2 / echelle];
  return { echelle, denominateur, estCentre, nordCentre, zone: { estMin: estCentre - demiL, estMax: estCentre + demiL, nordMin: nordCentre - demiH, nordMax: nordCentre + demiH } };
}

/**
 * PDF de la mesure. { mesure, titre, cartouche: { affaire, date }, fond: image JPEG (data URL) du
 * cadre entier ou null } → Blob.
 */
export function pdfMesureRapide({ mesure, titre = 'Mesure rapide', cartouche = {}, fond = null }) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const largeur = 210 - 2 * MARGE;
  let y = 18;
  doc.setTextColor(...COULEURS.texte);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(titre, MARGE, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...COULEURS.gris);
  doc.text([cartouche.affaire ? `Affaire ${cartouche.affaire}` : null, cartouche.date || null, cartouche.dessinePar ? `Dessiné par ${cartouche.dessinePar}` : null].filter(Boolean).join(' · '), 210 - MARGE, y, { align: 'right' });
  doc.setFillColor(...COULEURS.ambre);
  doc.rect(MARGE, y + 2, 24, 0.9, 'F');
  y += 8;
  y = croquis(doc, mesure, MARGE, y, largeur, HAUTEUR_CROQUIS, fond) + 6;
  // Résumé.
  doc.setTextColor(...COULEURS.texte);
  doc.setFontSize(10);
  for (const [libelle, valeur] of lignesResume(mesure)) {
    doc.setFont('helvetica', 'normal');
    // Les polices du PDF n'ont pas « Δ » : « Diff. altitude ».
    doc.text(libelle.replace('Δh', 'Diff. altitude'), MARGE, y);
    doc.setFont('helvetica', 'bold');
    doc.text(valeur, MARGE + 45, y);
    y += 5.5;
  }
  y += 4;
  // Tableaux.
  y = tableau(doc, y, 'Points', ['N°', 'Nom', 'Est', 'Nord', 'Altitude'], [12, 48, 40, 40, 30],
    mesure.points.map((p, i) => [String(i + 1), p.nom || '—', nombre(p.est), nombre(p.nord), nombre(p.altitude)]));
  if (mesure.cotes.length > 0) {
    y = tableau(doc, y + 4, 'Côtés', ['Côté', 'Long. 2D', 'Long. 3D', 'Diff. alt.', 'Pente'], [30, 37, 37, 33, 33],
      mesure.cotes.map((c) => [`${c.de} - ${c.a}`, nombre(c.longueur2d), nombre(c.longueur3d), nombre(c.deltaH), pente(c.pente)]));
  }
  // 0.377.0 : cartouche de la mise en page commune en bas de page.
  cartouchePiedDePage(doc, { largeur: 210, hauteur: 297 }, y, { ...cartouche, titre }, { format: 'a4', sens: 'portrait', marge: MARGE });
  return doc.output('blob');
}

/** Croquis de la mesure dans le cadre (x, y, l, h) mm, à l'échelle, nord en haut. Renvoie le bas du cadre. */
function croquis(doc, { points, cotes }, x, y, l, h, fond = null) {
  if (fond) doc.addImage(fond, 'JPEG', x, y, l, h);
  doc.setDrawColor(...COULEURS.triangle);
  doc.setLineWidth(0.2);
  doc.rect(x, y, l, h);
  const { echelle, denominateur, estCentre, nordCentre } = cadreDuCroquis(points, l, h);
  const versPage = (p) => [x + l / 2 + (p.est - estCentre) * echelle, y + h / 2 - (p.nord - nordCentre) * echelle];
  doc.setDrawColor(...VIOLET);
  doc.setLineWidth(0.5);
  doc.setFontSize(7);
  for (const c of cotes) {
    const [x1, y1] = versPage(points[c.de - 1]);
    const [x2, y2] = versPage(points[c.a - 1]);
    // 0.429.0 (n° 99) : côté en arc = petits segments ; la longueur au milieu de l'arc.
    const arc = c.arc ? pointsDuCote(points[c.de - 1], points[c.a - 1]).map(versPage) : [];
    const trace = [[x1, y1], ...arc, [x2, y2]];
    for (let k = 1; k < trace.length; k += 1) doc.line(...trace[k - 1], ...trace[k]);
    const [mx, my] = arc.length ? arc[Math.floor(arc.length / 2)] : [(x1 + x2) / 2, (y1 + y2) / 2];
    doc.setTextColor(...VIOLET);
    doc.text(nombre(c.longueur2d), mx, my - 1, { align: 'center' });
  }
  doc.setFillColor(...VIOLET);
  doc.setTextColor(...COULEURS.texte);
  points.forEach((p, i) => {
    const [px, py] = versPage(p);
    doc.circle(px, py, 1, 'F');
    doc.text(nomDuPoint(p, i), px + 1.8, py - 1.8);
  });
  // 0.377.0 : flèche du Nord et barre d'échelle de la mise en page commune (sinon les anciennes).
  const r = miseCommune();
  if (r) {
    const k = 297 / 420;
    const t = 12 * k * (r.nordTaille / 100);
    nordCommun(doc, x + l - 1.1 * t, y + 1.25 * t, k, r);
    barreCommune(doc, x + 6, y + h - 9, 40, k, r, denominateur);
    return y + h;
  }
  // Nord.
  doc.setDrawColor(...COULEURS.texte);
  doc.line(x + l - 8, y + 14, x + l - 8, y + 5);
  doc.line(x + l - 8, y + 5, x + l - 10, y + 8);
  doc.line(x + l - 8, y + 5, x + l - 6, y + 8);
  doc.text('N', x + l - 8, y + 18, { align: 'center' });
  // Échelle (0.161.0) : « Échelle 1:500 » et une barre ronde (en bas à gauche du cadre).
  const barre = barreEchellePapier(denominateur, 40);
  doc.setLineWidth(0.4);
  doc.line(x + 4, y + h - 8, x + 4 + barre.mm, y + h - 8);
  doc.line(x + 4, y + h - 9.5, x + 4, y + h - 6.5);
  doc.line(x + 4 + barre.mm, y + h - 9.5, x + 4 + barre.mm, y + h - 6.5);
  doc.setFontSize(8);
  doc.text(`${barre.metres} m`, x + 4 + barre.mm / 2, y + h - 10, { align: 'center' });
  doc.setFont('helvetica', 'bold');
  doc.text(`Échelle 1:${denominateur}`, x + 4, y + h - 3);
  doc.setFont('helvetica', 'normal');
  return y + h;
}

/** Tableau avec titre ; nouvelle feuille si besoin (en-têtes répétés). Renvoie le y après le tableau. */
function tableau(doc, y, titre, entetes, colonnes, lignes) {
  const hauteurLigne = 5.5;
  const entete = (yy, suite) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...COULEURS.texte);
    doc.text(suite ? `${titre} (suite)` : titre, MARGE, yy);
    yy += 5;
    doc.setFontSize(8.5);
    let xx = MARGE;
    entetes.forEach((t, i) => {
      doc.text(t, xx + 1, yy);
      xx += colonnes[i];
    });
    doc.setDrawColor(...COULEURS.texte);
    doc.line(MARGE, yy + 1.5, MARGE + colonnes.reduce((a, b) => a + b, 0), yy + 1.5);
    doc.setFont('helvetica', 'normal');
    return yy + hauteurLigne;
  };
  if (y > 297 - MARGE - 20) {
    doc.addPage('a4', 'portrait');
    y = 18;
  }
  y = entete(y, false);
  for (const ligne of lignes) {
    if (y > 297 - MARGE) {
      doc.addPage('a4', 'portrait');
      y = entete(18, true);
    }
    let xx = MARGE;
    ligne.forEach((valeur, i) => {
      doc.text(String(valeur), xx + 1, y);
      xx += colonnes[i];
    });
    y += hauteurLigne;
  }
  return y;
}

/** Texte du DXF de la mesure (MN95 ; altitude inconnue écrite à 0). */
export function dxfMesureRapide(mesure) {
  const calques = new Map([['MESURE_POINTS', 6], ['MESURE_NOMS', 8], ['MESURE_LIGNES', 6], ['MESURE_TEXTES', 6]]);
  const entites = [];
  mesure.points.forEach((p, i) => {
    entites.push(['0', 'POINT', '8', 'MESURE_POINTS', ...xyz(p, 0)]);
    entites.push(['0', 'TEXT', '8', 'MESURE_NOMS', ...xyz({ est: p.est + 0.2, nord: p.nord + 0.2, altitude: p.altitude }, 0), '40', '0.3', '1', texteAscii(nomDuPoint(p, i))]);
  });
  if (mesure.points.length >= 2) {
    // 0.429.0 (n° 99) : les côtés en arc sont découpés en petits segments dans la polyligne.
    entites.push(...polyligne3D(figureDecoupee(mesure.points, Boolean(mesure.ferme)), Boolean(mesure.ferme), 'MESURE_LIGNES'));
    for (const c of mesure.cotes) {
      let a = mesure.points[c.de - 1];
      let b = mesure.points[c.a - 1];
      const arc = c.arc ? pointsDuCote(a, b) : [];
      if (arc.length >= 2) {
        const k = Math.floor(arc.length / 2);
        [a, b] = [arc[k - 1], arc[k + 1] ?? b];
      }
      let angle = (Math.atan2(b.nord - a.nord, b.est - a.est) * 180) / Math.PI;
      if (angle > 90) angle -= 180;
      if (angle < -90) angle += 180;
      const milieu = { est: (a.est + b.est) / 2, nord: (a.nord + b.nord) / 2, altitude: 0 };
      entites.push(texteCentre(milieu, 0.25, angle, texteAscii(`${formaterNombre(c.longueur2d)} m`), 'MESURE_TEXTES'));
    }
  }
  // Résumé : sous le point le plus au sud-ouest, une ligne de texte par valeur.
  const depart = { est: Math.min(...mesure.points.map((p) => p.est)), nord: Math.min(...mesure.points.map((p) => p.nord)) - 1, altitude: 0 };
  lignesResume(mesure).forEach(([libelle, valeur], i) => {
    entites.push(['0', 'TEXT', '8', 'MESURE_TEXTES', ...xyz({ ...depart, nord: depart.nord - i * 0.5 }, 0), '40', '0.3', '1', texteAscii(`${libelle.replace('Δh', 'Dh')} : ${valeur}`)]);
  });
  return ecrireDxf(calques, entites);
}
