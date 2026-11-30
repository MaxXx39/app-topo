import { describe, it, expect } from 'vitest';
import { orthoDepuis, ligneProche, coteDe, decalerVers, prolongerJusqua, ajusterA, couperA, lignesPourAccroche } from '../src/topo/constructions.js';

const horiz = { p: [[0, 0], [10, 0]] };

describe('lignes de construction', () => {
  it('ortho : horizontale ou verticale la plus proche', () => {
    expect(orthoDepuis([0, 0], [10, 2])).toEqual([10, 0]);
    expect(orthoDepuis([0, 0], [1, 8])).toEqual([0, 8]);
    expect(orthoDepuis(null, [1, 8])).toEqual([1, 8]);
  });
  it('ligne proche et côté', () => {
    expect(ligneProche([horiz], [5, 0.3], 0.5)).toMatchObject({ i: 0 });
    expect(ligneProche([horiz], [5, 2], 0.5)).toBeNull();
    expect(coteDe(horiz, [5, 1])).toBe(1);
    expect(coteDe(horiz, [5, -1])).toBe(-1);
  });
  it('décaler du côté du clic', () => {
    expect(decalerVers(horiz, 2, [3, 5])).toEqual([[0, 2], [10, 2]]);
    expect(decalerVers(horiz, 2, [3, -5])).toEqual([[0, -2], [10, -2]]);
  });
  it('prolonger jusqu\'à la limite', () => {
    const r = prolongerJusqua(horiz.p, [9, 0], [[[15, -5], [15, 5]]]);
    expect(r[1][0]).toBeCloseTo(15, 6);
    expect(prolongerJusqua(horiz.p, [9, 0], [[[15, 1], [15, 5]]])).toBeNull();
  });
  it('ajuster à la limite qui traverse', () => {
    const r = ajusterA(horiz.p, [8, 0], [[[6, -1], [6, 1]]]);
    expect(r).toEqual([[0, 0], [6, 0]]);
    expect(ajusterA(horiz.p, [8, 0], [[[6, 1], [6, 3]]])).toBeNull();
  });
  it('couper en deux', () => {
    const [a, b] = couperA(horiz.p, [4, 0.2]);
    expect(a).toEqual([[0, 0], [4, 0]]);
    expect(b).toEqual([[4, 0], [10, 0]]);
  });
  it('accroche', () => {
    expect(lignesPourAccroche([horiz])[0].points[1]).toEqual({ est: 10, nord: 0, altitude: null });
  });
});
