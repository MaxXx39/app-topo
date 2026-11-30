import { describe, it, expect } from 'vitest';
import { fondationGenerique } from '../src/topo/grue-fiche.js';
import { bornesPrimitives } from '../src/topo/blocs-dxf.js';

describe('fondation des grues génériques (0.374.0)', () => {
  it('sans fondation : rien', () => {
    expect(fondationGenerique({}, 4.5)).toEqual([]);
  });
  it('4 massifs de 2 m aux coins du châssis de 4,50 m', () => {
    const p = fondationGenerique({ massifs: true }, 4.5).filter((x) => x.g === 'h');
    expect(p).toHaveLength(4);
    const b = bornesPrimitives(p);
    expect(b.xMax).toBeCloseTo(2.25 + 1, 2);
    expect(b.xMin).toBeCloseTo(-3.25, 2);
  });
  it('radier 6 × 4 m centré, avec ses cotes', () => {
    const p = fondationGenerique({ radier: true, radierL: 6, radierB: 4 }, 4.5);
    const b = bornesPrimitives(p.filter((x) => x.g === 'h'));
    expect([b.xMin, b.xMax, b.yMin, b.yMax].map((v) => Math.round(v * 100) / 100)).toEqual([-3, 3, -2, 2]);
    expect(p.filter((x) => x.g === 't').map((x) => x.t)).toEqual(['6.00 m', '4.00 m']);
  });
});
