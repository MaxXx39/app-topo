import { describe, it, expect } from 'vitest';
import { categorie3d, rangerParCategorie, parEtape } from '../src/vue3d/categories.js';

describe('catégories de la 3D', () => {
  it('range chaque sorte', () => {
    expect(categorie3d({ sorte: 'surface', plateforme: true })).toBe('plateformes');
    expect(categorie3d({ sorte: 'surface' })).toBe('surfaces');
    expect(categorie3d({ sorte: 'maquette', batiments: true })).toBe('batiments');
    expect(categorie3d({ sorte: 'maquette' })).toBe('ifc');
    expect(categorie3d({ sorte: 'lignes' })).toBe('plans');
    expect(categorie3d({ sorte: 'points' })).toBe('autres');
  });
  it('garde l\'ordre et saute les vides', () => {
    const c = rangerParCategorie([{ id: 1, sorte: 'points' }, { id: 2, sorte: 'surface', plateforme: true }, { id: 3, sorte: 'surface', plateforme: true }]);
    expect(c.map((x) => x.cle)).toEqual(['plateformes', 'autres']);
    expect(c[0].elements.length).toBe(2);
  });
  it('regroupe par étape', () => {
    const g = parEtape([{ id: 1, etape: 'É1' }, { id: 2 }, { id: 3, etape: 'É1' }]);
    expect(g.map((x) => [x.etape, x.elements.length])).toEqual([['É1', 2], [null, 1]]);
  });
});
