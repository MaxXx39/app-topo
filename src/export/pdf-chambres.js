// PDF des chambres d'un levé chantier (0.517.0, demande n° 185) : feuilles A4 paysage, un tableau par chambre
// (la chambre, puis ses arrivées et ses sorties). Feuille simple : titre, affaire et date en haut, n° de page en bas.
import { jsPDF } from 'jspdf';
import { tableauDesChambres } from '../topo/chambres.js';
import { profondeurDuTuyau } from '../topo/editeur-chambre.js';

// Colonnes montrées (indices dans tableauDesChambres) et leur largeur en mm. 0.535.0 (n° 201, R26) : une seule colonne
// « Photos » et un schéma de la chambre à gauche de son tableau (SCHEMA mm) : le tableau prend le reste (273 − SCHEMA).
const SCHEMA = 58;
const LARGEURS = [[1, 34], [2, 17], [3, 15], [4, 25], [5, 25], [6, 19], [7, 15], [8, 19], [9, 14], [10, 19], [11, 15], [12, 28], [15, 20]];
const TOTAL = LARGEURS.reduce((s, [, l]) => s + l, 0);
const COLONNES = LARGEURS.map(([i, l]) => [i, (l * (273 - SCHEMA)) / TOTAL]);
const MARGE = 12, HAUTEUR = 5.4;

/** Crée le PDF. chambres : voir chambresDuLeve ; { affaire, leve (nom du levé), date (texte) }. Renvoie un Blob. */
export function pdfDesChambres(chambres, { affaire = '', leve = '', date = '', pieces = [] } = {}) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const { entetes, lignes } = tableauDesChambres(chambres, pieces);
  let page = 1;
  let y = 0;
  const entete = () => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('Chambres', MARGE, 14);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text([affaire, leve, date].filter(Boolean).join(' · '), MARGE + 26, 14);
    doc.text(`Page ${page}`, 297 - MARGE, 203, { align: 'right' });
    y = 22;
  };
  const rangee = (textes, { gras = false, fond = null } = {}) => {
    if (fond) {
      doc.setFillColor(...fond);
      doc.rect(MARGE + SCHEMA, y - 3.8, 297 - 2 * MARGE - SCHEMA, HAUTEUR, 'F');
    }
    doc.setFont('helvetica', gras ? 'bold' : 'normal');
    doc.setFontSize(7.5);
    let x = MARGE + SCHEMA + 1;
    for (const [indice, largeur] of COLONNES) {
      const texte = doc.splitTextToSize(String(textes[indice] ?? ''), largeur - 1.5)[0] ?? '';
      doc.text(texte, x, y);
      x += largeur;
    }
    y += HAUTEUR;
  };
  const sautSiBesoin = (lignesAVenir) => {
    if (y + lignesAVenir * HAUTEUR <= 198) return;
    doc.addPage('a4', 'landscape');
    page += 1;
    entete();
  };
  entete();
  if (chambres.length === 0) doc.text('Aucune chambre dans ce levé.', MARGE, y + 4);
  let i = 0;
  for (const ch of chambres) {
    const nb = 1 + ch.raccords.length;
    // Le schéma (40 mm de haut) et le tableau de la chambre restent sur la même page.
    sautSiBesoin(Math.max(nb + 1, 8));
    const haut = y - 3.8;
    rangee(entetes, { gras: true, fond: [229, 231, 235] });
    for (let k = 0; k < nb; k += 1) {
      sautSiBesoin(1);
      rangee(lignes[i + k], { gras: k === 0, fond: k === 0 ? [254, 249, 195] : null });
    }
    dessinerSchema(doc, ch, MARGE + SCHEMA / 2 - 2, haut + 21);
    y = Math.max(y, haut + 44);
    i += nb;
    y += 3;
  }
  // 0.535.0 (n° 201, R12) : pièces posées sur les tuyaux (Té, Y…) à la fin, FE calculé marqué « ≈ ».
  if (i < lignes.length) {
    sautSiBesoin(Math.min(lignes.length - i + 2, 8));
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('Pièces posées', MARGE, y);
    y += 5;
    rangee(entetes, { gras: true, fond: [229, 231, 235] });
    for (; i < lignes.length; i += 1) {
      sautSiBesoin(1);
      rangee(lignes[i]);
    }
  }
  return doc.output('blob');
}

/**
 * Schéma d'une chambre (R26) vu de dessus, Nord en haut, centré en (cx, cy) mm : la chambre (rond ou carré), chaque
 * entrée / sortie dans sa direction (du centre vers son point) avec une flèche vers la chambre (entrée) ou vers
 * l'extérieur (sortie), son nom court et son Ø. Les principales en trait épais.
 */
function dessinerSchema(doc, ch, cx, cy) {
  const R = 8;
  doc.setDrawColor(55, 65, 81);
  doc.setLineWidth(0.4);
  if (ch.forme === 'rect') doc.rect(cx - R, cy - R, 2 * R, 2 * R, 'S');
  else doc.circle(cx, cy, R, 'S');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(17, 24, 39);
  doc.text(ch.nom.replace(/^P-/, ''), cx, cy + 1, { align: 'center' });
  // Petit Nord en haut à droite.
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6);
  doc.line(cx + R + 8, cy - R - 2, cx + R + 8, cy - R - 8);
  doc.line(cx + R + 8, cy - R - 8, cx + R + 6.8, cy - R - 6);
  doc.line(cx + R + 8, cy - R - 8, cx + R + 9.2, cy - R - 6);
  doc.text('N', cx + R + 8, cy - R - 9, { align: 'center' });
  for (const r of ch.raccords) {
    const de = r.point, centre = ch.point;
    const angle = Math.atan2(-(de.nord - centre.nord), de.est - centre.est); // y du papier vers le bas
    const ux = Math.cos(angle), uy = Math.sin(angle);
    const bord = { x: cx + ux * R, y: cy + uy * R };
    const bout = { x: cx + ux * (R + 8), y: cy + uy * (R + 8) };
    doc.setLineWidth(r.principale ? 0.7 : 0.35);
    doc.setDrawColor(...(r.sens === 'sortie' ? [185, 28, 28] : r.sens === 'arrivee' ? [29, 78, 216] : [107, 114, 128]));
    doc.line(bord.x, bord.y, bout.x, bout.y);
    if (r.sens === 'arrivee' || r.sens === 'sortie') {
      // Pointe de la flèche : vers le bord (entrée) ou vers le bout (sortie).
      const [pointe, dir] = r.sens === 'arrivee' ? [bord, -1] : [bout, 1];
      const ax = pointe.x - dir * ux * 2.2, ay = pointe.y - dir * uy * 2.2;
      doc.line(pointe.x, pointe.y, ax - uy * 1.2, ay + ux * 1.2);
      doc.line(pointe.x, pointe.y, ax + uy * 1.2, ay - ux * 1.2);
    }
    const t = { x: cx + ux * (R + 10), y: cy + uy * (R + 10) + (uy > 0.3 ? 2.5 : uy < -0.3 ? -1.5 : 1) };
    const aligne = ux > 0.3 ? 'left' : ux < -0.3 ? 'right' : 'center';
    doc.setTextColor(17, 24, 39);
    // 0.539.0 (n° 203) : la profondeur du tuyau (tampon − FE) sous son Ø.
    const prof = profondeurDuTuyau(ch.tampon, r);
    doc.text([r.court, r.diametre != null ? `Ø${r.diametre}` : '', prof != null ? `prof. ${prof.toFixed(2)}` : ''].filter(Boolean), t.x, t.y, { align: aligne });
  }
}
