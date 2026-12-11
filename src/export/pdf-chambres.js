// PDF des chambres d'un levé chantier (0.517.0, demande n° 185) : feuilles A4 paysage, un tableau par chambre
// (la chambre, puis ses arrivées et ses sorties). Feuille simple : titre, affaire et date en haut, n° de page en bas.
import { jsPDF } from 'jspdf';
import { tableauDesChambres } from '../topo/chambres.js';

// Colonnes montrées (indices dans tableauDesChambres) et leur largeur en mm (total 273 mm sur 297 − 2 × 12).
const COLONNES = [[1, 34], [2, 17], [3, 15], [4, 25], [5, 25], [6, 19], [7, 15], [8, 19], [9, 14], [10, 19], [11, 15], [12, 28], [15, 14], [16, 14]];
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
      doc.rect(MARGE, y - 3.8, 297 - 2 * MARGE, HAUTEUR, 'F');
    }
    doc.setFont('helvetica', gras ? 'bold' : 'normal');
    doc.setFontSize(8);
    let x = MARGE + 1;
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
    sautSiBesoin(Math.min(nb + 2, 12));
    rangee(entetes, { gras: true, fond: [229, 231, 235] });
    for (let k = 0; k < nb; k += 1) {
      sautSiBesoin(1);
      rangee(lignes[i + k], { gras: k === 0, fond: k === 0 ? [254, 249, 195] : null });
    }
    i += nb;
    y += 3;
  }
  return doc.output('blob');
}
