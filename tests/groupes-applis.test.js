// 0.515.0 (n° 184) : page Applications en deux cadres Terrain / Bureau.
import { describe, it, expect } from 'vitest';
import { groupesApplis, APPLIS_TERRAIN } from '../src/navigation/applis.js';

const a = (cle) => ({ cle });

describe('groupesApplis', () => {
  it('Terrain = Lever, Implanter, Stock, Annotation ; le reste en Bureau, dans l\'ordre reçu', () => {
    const g = groupesApplis(['mesure', 'stock', 'lever', 'controle', 'annotation', 'implanter', 'plan'].map(a));
    expect(g.map((x) => x.cle)).toEqual(['terrain', 'bureau']);
    expect(g[0].applis.map((x) => x.cle)).toEqual(['stock', 'lever', 'annotation', 'implanter']);
    expect(g[1].applis.map((x) => x.cle)).toEqual(['mesure', 'controle', 'plan']);
    expect(APPLIS_TERRAIN).toEqual(['lever', 'implanter', 'stock', 'annotation']);
  });
  it('un cadre vide n\'est pas rendu', () => {
    expect(groupesApplis([a('plan')]).map((x) => x.cle)).toEqual(['bureau']);
    expect(groupesApplis([a('lever')]).map((x) => x.cle)).toEqual(['terrain']);
  });
});
