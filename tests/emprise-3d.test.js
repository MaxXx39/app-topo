import { describe, it, expect } from 'vitest';
import { trianglesHorsEmprise } from '../src/topo/emprise-3d.js';

const p = (est, nord, altitude = 0) => ({ est, nord, altitude });
// Terrain : 2 triangles par carré de 10 m, de 0 à 40 m.
const terrain = [];
for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
  const [x, y] = [i * 10, j * 10];
  terrain.push([p(x, y), p(x + 10, y), p(x + 10, y + 10)], [p(x, y), p(x + 10, y + 10), p(x, y + 10)]);
}

describe('terrain retiré sous les plateformes (3D)', () => {
  it('sans plateforme : tout reste', () => expect(trianglesHorsEmprise(terrain, [])).toHaveLength(32));
  const aire = (liste) => liste.reduce((s, [a, b, c]) => s + Math.abs((b.est - a.est) * (c.nord - a.nord) - (c.est - a.est) * (b.nord - a.nord)) / 2, 0);
  it('une plateforme de 20 × 20 m retire les 400 m² dessous', () => {
    const pf = [[p(10, 10), p(30, 10), p(30, 30)], [p(10, 10), p(30, 30), p(10, 30)]];
    expect(aire(trianglesHorsEmprise(terrain, pf))).toBeCloseTo(1200, 0);
  });
  it('0.377.0 : plateforme de travers : le bord suit la plateforme (plus de dents)', () => {
    const pf = [[p(12, 8), p(31, 14), p(25, 33)], [p(12, 8), p(25, 33), p(6, 27)]];
    const reste = trianglesHorsEmprise(terrain, pf);
    expect(Math.abs(aire(reste) - (1600 - aire(pf)))).toBeLessThan(8); // à moins de 8 m² près (bords de 30 cm)
    const loin = [[p(100, 100), p(110, 100), p(110, 110)]];
    expect(trianglesHorsEmprise(loin, pf)).toEqual(loin); // loin : inchangé
  });
});
