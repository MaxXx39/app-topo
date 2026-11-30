import { describe, it, expect } from 'vitest';
import { surfaceDecapee, dansZone } from '../src/topo/decapage.js';
import { volumeEntreSurfaces } from '../src/topo/volume.js';

const p = (est, nord, altitude = 400) => ({ est, nord, altitude });
const terrain = [];
for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
  const [x, y] = [i * 10, j * 10];
  terrain.push([p(x, y), p(x + 10, y), p(x + 10, y + 10)], [p(x, y), p(x + 10, y + 10), p(x, y + 10)]);
}

describe('décapage', () => {
  it('toute la surface : 40 × 40 m × 0,30 m = 480 m³', () => {
    const d = surfaceDecapee(terrain, 0.3);
    expect(d[0][0].altitude).toBeCloseTo(399.7, 6);
    expect(volumeEntreSurfaces(terrain, d).remblai).toBeCloseTo(480, 3);
  });
  it('dans une zone de 20 × 20 m : environ 400 × 0,30 = 120 m³ (bord en pente sur 50 cm)', () => {
    const zone = [[10, 10], [30, 10], [30, 30], [10, 30]];
    expect(dansZone(15, 15, zone)).toBe(true);
    const d = surfaceDecapee(terrain, 0.3, zone);
    const v = volumeEntreSurfaces(terrain, d).remblai;
    expect(v).toBeGreaterThan(115);
    expect(v).toBeLessThan(125);
  });
});
