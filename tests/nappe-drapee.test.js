import { describe, it, expect } from 'vitest';
import { nappeDrapee, pasDeNappe } from '../src/topo/nappe-drapee.js';

describe('nappe drapée d\'une zone (n° 83)', () => {
  const carre = [[2600000, 1200000], [2600020, 1200000], [2600020, 1200020], [2600000, 1200020]];
  // Une bosse au milieu : altitude 400 + 5 m au centre, 400 au bord.
  const bosse = (e, n) => 400 + Math.max(0, 5 - Math.hypot(e - 2600010, n - 1200010) / 2);

  it('suit la surface à l\'intérieur de la zone (pas seulement aux sommets)', () => {
    const t = nappeDrapee(carre, bosse, { pas: 1 });
    const pts = t.flat();
    expect(Math.max(...pts.map((p) => p.altitude))).toBeCloseTo(405, 3);
    expect(Math.min(...pts.map((p) => p.altitude))).toBeCloseTo(400, 3);
    // l'aire des triangles = l'aire de la zone (400 m²)
    const aire = t.reduce((s, [a, b, c]) => s + Math.abs((b.est - a.est) * (c.nord - a.nord) - (c.est - a.est) * (b.nord - a.nord)) / 2, 0);
    expect(aire).toBeCloseTo(400, 3);
  });
  it('zone en L : rien hors de la zone ; hors de la surface : altitude par défaut', () => {
    const l = [[0, 0], [20, 0], [20, 10], [10, 10], [10, 20], [0, 20]];
    const t = nappeDrapee(l, () => null, { pas: 2, altDefaut: 12 });
    const aire = t.reduce((s, [a, b, c]) => s + Math.abs((b.est - a.est) * (c.nord - a.nord) - (c.est - a.est) * (b.nord - a.nord)) / 2, 0);
    expect(aire).toBeCloseTo(300, 3);
    expect(t.flat().every((p) => p.altitude === 12)).toBe(true);
  });
  it('pas : 50 carreaux sur le grand côté, entre 0,5 et 20 m', () => {
    expect(pasDeNappe(carre)).toBeCloseTo(0.5, 6);
    expect(pasDeNappe([[0, 0], [500, 0], [500, 100]])).toBe(10);
  });
});
