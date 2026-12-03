// 0.405.0 (demande n° 39, étape 3) : réseaux, mesures et métré dans la fenêtre Exporter.
import { describe, it, expect } from 'vitest';
import { dxfReseaux, csvReseaux } from '../src/export/reseaux-export.js';
import { calquesDeDxf } from '../src/export/assemblage.js';
import { CATEGORIES_EXPORT, etatExport } from '../src/export/categories-export.js';

const reseau = {
  id: 'r1', type: 'EU', nom: 'EU 1', diametre: 200,
  sommets: [{ est: 2500000, nord: 1117000, fe: 400 }, { est: 2500030, nord: 1117040, fe: 399 }, { est: 2500030, nord: 1117050, fe: 398.9 }],
};
const cat = (cle) => CATEGORIES_EXPORT.find((c) => c.cle === cle);

describe('export des réseaux', () => {
  it('DXF : une polyligne 3D au fil d\'eau par réseau, sur son calque', () => {
    const texte = dxfReseaux([reseau, { ...reseau, id: 'r2', nom: 'X', sommets: [reseau.sommets[0]] }]);
    expect(calquesDeDxf(texte).map((c) => c.nom)).toEqual(['RESEAU_EU_EU_1']);
    expect(texte.match(/\r\nVERTEX\r\n/g)).toHaveLength(3);
    expect(texte).toContain('\r\n30\r\n399.0');
    expect(texte).toContain('EU 1 Ø 200');
  });
  it('CSV : un point par ligne, distance en plan et pente vers le suivant', () => {
    const lignes = csvReseaux([reseau]).trim().split('\r\n');
    expect(lignes[0]).toBe('Réseau;Type;Ø (mm);Point;Est;Nord;FE;Distance (m);Pente vers le suivant (%)');
    expect(lignes[1]).toBe('EU 1;EU;200;1;2500000.000;1117000.000;400.000;0.000;-2.00');
    expect(lignes[2]).toBe('EU 1;EU;200;2;2500030.000;1117040.000;399.000;50.000;-1.00');
    expect(lignes[3].endsWith(';60.000;')).toBe(true);
  });
  it('catégories : réseaux en Expert (DXF, CSV), métré en CSV, mesures en PDF / DXF (CSV en Expert)', () => {
    const intermediaire = (n) => n !== 'expert';
    expect(etatExport(cat('reseaux'), null, 'dxf', intermediaire).visible).toBe(false);
    expect(etatExport(cat('reseaux'), null, 'pdf', () => true).raison).toBe('pas en PDF');
    expect(etatExport(cat('metre'), null, 'csv', intermediaire).possible).toBe(true);
    expect(etatExport(cat('longueurs'), null, 'csv', intermediaire).raison).toBe('CSV : mode Expert');
    expect(etatExport(cat('longueurs'), null, 'dxf', intermediaire).possible).toBe(true);
  });
});
