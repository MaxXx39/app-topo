import { describe, it, expect } from 'vitest';
import { ordonnerSelonLignes } from '../src/topo/ordre-points.js';

const p = (nom) => ({ nom });
const noms = (liste) => liste.map((x) => x.nom);

describe('ordonnerSelonLignes', () => {
  it('range un point inséré après le point d\'avant de sa ligne', () => {
    const points = ['L-1-1', 'L-1-2', 'L-1-3', 'P-1', 'L-1-2a'].map(p);
    const lignes = [{ noms: ['L-1-1', 'L-1-2', 'L-1-2a', 'L-1-3'] }];
    expect(noms(ordonnerSelonLignes(points, lignes))).toEqual(['L-1-1', 'L-1-2', 'L-1-2a', 'L-1-3', 'P-1']);
  });
  it('garde 1-2a puis 1-2b dans l\'ordre de la ligne', () => {
    const points = ['L-1-1', 'L-1-2', 'L-1-3', 'L-1-2b', 'L-1-2a'].map(p);
    const lignes = [{ noms: ['L-1-1', 'L-1-2', 'L-1-2a', 'L-1-2b', 'L-1-3'] }];
    expect(noms(ordonnerSelonLignes(points, lignes))).toEqual(['L-1-1', 'L-1-2', 'L-1-2a', 'L-1-2b', 'L-1-3']);
  });
  it('ne change rien sans point inséré', () => {
    const points = ['A', 'L-1-1', 'L-1-2', 'B'].map(p);
    expect(noms(ordonnerSelonLignes(points, [{ noms: ['L-1-1', 'L-1-2'] }]))).toEqual(['A', 'L-1-1', 'L-1-2', 'B']);
  });
});
