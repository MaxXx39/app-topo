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
  it('une plateforme de 20 × 20 m retire les 8 triangles dessous', () => {
    const pf = [[p(10, 10), p(30, 10), p(30, 30)], [p(10, 10), p(30, 30), p(10, 30)]];
    expect(trianglesHorsEmprise(terrain, pf)).toHaveLength(24);
  });
});
