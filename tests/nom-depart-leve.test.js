import { it, expect } from 'vitest';
import { nomDepartLeve } from '../src/topo/surface.js';

const d = new Date(2026, 11, 3);
it('nom de départ d\'un levé : date + nature, sans doublon (n° 51)', () => {
  expect(nomDepartLeve('stock', [], d)).toBe('LV-20261203-Stock');
  expect(nomDepartLeve('chantier', [], d)).toBe('LV-20261203'); // 0.505.0 (n° 169) : la date seule
  expect(nomDepartLeve('chantier', ['LV-20261203'], d)).toBe('LV-20261203-2');
  expect(nomDepartLeve('autres', [], d)).toBe('LV-20261203-Libre');
  expect(nomDepartLeve('stock', ['LV-20261203-Stock'], d)).toBe('LV-20261203-Stock-2');
  expect(nomDepartLeve('stock', ['LV-20261203-Stock', 'lv-20261203-stock-2'], d)).toBe('LV-20261203-Stock-3');
});
