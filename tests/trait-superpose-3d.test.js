import { describe, test, expect } from 'vitest';
import { accrocherTrait } from '../src/topo/accroche.js';

// 0.469.0 : un trait 2D posé exactement sur un tuyau 3D (DXF réel du 08.12) ne doit pas cacher le 3D.
const p = (est, nord, altitude = null) => ({ est, nord, altitude });
const ligne2D = { points: [p(0, 0), p(10, 0)], calque: 'Courbes' };
const tuyau3D = { points: [p(-5, 0, 399), p(0, 0, 400), p(10, 0, 401), p(10, 5, 402)], calque: 'FE 3D' };

describe('accrocherTrait, traits superposés', () => {
  test('le trait 3D passe devant le 2D superposé, dans les deux ordres', () => {
    const doigt = { est: 5, nord: 0.3 };
    expect(accrocherTrait(doigt, 1, [ligne2D, tuyau3D]).ligne.calque).toBe('FE 3D');
    expect(accrocherTrait(doigt, 1, [tuyau3D, ligne2D]).ligne.calque).toBe('FE 3D');
    expect(accrocherTrait(doigt, 1, [ligne2D, tuyau3D]).segment).toBe(1);
  });
  test('un trait 2D nettement plus proche reste choisi', () => {
    const proche = { points: [p(0, 0.3), p(10, 0.3)], calque: 'Bord' };
    expect(accrocherTrait({ est: 5, nord: 0.3 }, 1, [tuyau3D, proche]).ligne.calque).toBe('Bord');
  });
  test('sans 3D : le plus proche, comme avant', () => {
    const autre = { points: [p(0, 0.005), p(10, 0.005)], calque: 'B' };
    expect(accrocherTrait({ est: 5, nord: 0.3 }, 1, [ligne2D, autre]).ligne.calque).toBe('B');
  });
});
