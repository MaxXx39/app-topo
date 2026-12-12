// 0.539.0 (n° 203, réponse « Oui, comme le plan de Topo ») : symboles des points du levé chantier dans le DXF.
// Un bloc par forme de type (rond, carré, grille, losange…), dessiné comme sur le plan de Topo, posé (INSERT) sur chaque
// point, sur le calque du point (CH_EU_PTS…) : couleur du calque. Le POINT (position exacte, altitude en Z) reste.
import { cheminForme } from '../plan/formes.js';
import { traitsDuChemin } from './chantier-pdf.js';

/** Rayon des symboles dans le DXF (m) : 0,4 m (1,6 mm de large au 1:500). */
export const RAYON_SYMBOLE_DXF = 0.4;
const R_TRACE = 10; // rayon de calcul du tracé (cheminForme arrondit au 1/10)

/** Nom du bloc d'une forme (lettres, chiffres et _ seulement) : TOPO_SYM_ROND, TOPO_SYM_TRIANGLE_BAS… */
export const nomBlocSymbole = (forme) => `TOPO_SYM_${String(forme || 'rond').toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`;

const nb = (v) => (Math.round(v * 1000) / 1000).toFixed(3);

/** Définition du bloc d'une forme : paires DXF (BLOCK … ENDBLK), traits en LINE, rond en CIRCLE, Y vers le Nord. */
export function blocSymbole(forme) {
  const nom = nomBlocSymbole(forme);
  const k = RAYON_SYMBOLE_DXF / R_TRACE;
  const entites = [];
  const d = cheminForme(forme ?? '', 0, 0, R_TRACE);
  if (d === null) entites.push('0', 'CIRCLE', '8', '0', '62', '0', '10', '0.000', '20', '0.000', '30', '0.000', '40', nb(RAYON_SYMBOLE_DXF));
  else {
    for (const m of traitsDuChemin(d)) {
      const pts = m.ferme ? [...m.points, m.points[0]] : m.points;
      for (let i = 0; i + 1 < pts.length; i++) {
        // Écran : y vers le bas ; DXF : y vers le Nord.
        entites.push('0', 'LINE', '8', '0', '62', '0', '10', nb(pts[i][0] * k), '20', nb(-pts[i][1] * k), '30', '0.000', '11', nb(pts[i + 1][0] * k), '21', nb(-pts[i + 1][1] * k), '31', '0.000');
      }
    }
  }
  return ['0', 'BLOCK', '8', '0', '2', nom, '70', '0', '10', '0.000', '20', '0.000', '30', '0.000', '3', nom, ...entites, '0', 'ENDBLK', '8', '0'];
}

/** Insertion du symbole d'une forme au point p ({ est, nord, altitude }) sur ce calque. */
export function insertionSymbole(p, forme, calque) {
  return ['0', 'INSERT', '8', calque, '2', nomBlocSymbole(forme), '10', nb(p.est), '20', nb(p.nord), '30', nb(p.altitude ?? 0)];
}
