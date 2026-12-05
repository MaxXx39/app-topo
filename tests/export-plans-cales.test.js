import { it, expect } from 'vitest';
import { CATEGORIES_EXPORT, etatExport } from '../src/export/categories-export.js';

it('Exporter : catégorie « Plans calés » à part, en DXF (n° 57)', () => {
  const cales = CATEGORIES_EXPORT.find((c) => c.cle === 'cales');
  expect(cales.titre).toBe('Plans calés');
  const tous = () => true;
  expect(etatExport(cales, null, 'dxf', tous).possible).toBe(true);
  // 0.420.0 (demande n° 95) : aussi en fond d'un PDF
  expect(etatExport(cales, null, 'pdf', tous).possible).toBe(true);
  expect(etatExport(cales, null, 'csv', tous)).toMatchObject({ possible: false, raison: 'pas en CSV' });
  // juste après « Fond du plan »
  expect(CATEGORIES_EXPORT.findIndex((c) => c.cle === 'cales')).toBe(CATEGORIES_EXPORT.findIndex((c) => c.cle === 'fond') + 1);
});
