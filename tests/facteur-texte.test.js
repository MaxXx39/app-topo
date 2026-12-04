import { it, expect } from 'vitest';
import { lireFacteurTexte, pasFacteurTexte } from '../src/topo/facteur-texte.js';
import { detailDe } from '../src/topo/details-feuille.js';

it('multiplicateur des textes d\'un détail (n° 58)', () => {
  expect(lireFacteurTexte('1,5')).toBe(1.5);
  expect(lireFacteurTexte('x2')).toBe(2);
  expect(lireFacteurTexte('×0.75')).toBe(0.75);
  expect(lireFacteurTexte('50')).toBe(8);
  expect(lireFacteurTexte('abc')).toBeNull();
  expect(lireFacteurTexte('0')).toBeNull();
  expect(pasFacteurTexte(1, 1)).toBe(1.25);
  expect(pasFacteurTexte(1, -1)).toBe(0.75);
  expect(pasFacteurTexte(1.1, 1)).toBe(1.25);
  expect(pasFacteurTexte(1.1, -1)).toBe(1);
  expect(pasFacteurTexte(0.25, -1)).toBe(0.25);
  expect(pasFacteurTexte(8, 1)).toBe(8);
  expect(detailDe({}).facteurTexte).toBe(1);
  expect(detailDe({ facteurTexte: 3 }).facteurTexte).toBe(3);
});
