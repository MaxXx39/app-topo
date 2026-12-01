import { describe, it, expect } from 'vitest';
import { secteursInterdits, segmentTouche, azimutDe } from '../src/topo/survol-grue.js';

// Zone carrée de 10 × 10 m à l'Est de la grue, entre 20 et 30 m.
const zone = { points: [[20, -5], [30, -5], [30, 5], [20, 5]], marge: 0 };

describe('survol interdit des grues', () => {
  it('le segment touche la zone, ou pas', () => {
    expect(segmentTouche([0, 0], [40, 0], zone.points)).toBe(true);
    expect(segmentTouche([0, 0], [0, 40], zone.points)).toBe(false);
    expect(segmentTouche([0, 0], [15, 0], zone.points, 6)).toBe(true); // à 5 m du bord, marge 6 m
  });
  it('grue de 40 m : un secteur interdit autour de l\'Est (environ ±14°)', () => {
    const s = secteursInterdits([0, 0], 40, [zone]);
    expect(s).toHaveLength(1);
    // de 345,5° à 374,5° (= 14,5° après l'Est) : passe par l'Est
    expect(s[0].debut).toBeGreaterThan(343);
    expect(s[0].fin).toBeGreaterThan(372);
    expect(s[0].fin).toBeLessThan(376);
  });
  it('flèche trop courte : rien d\'interdit ; marge : secteur plus large', () => {
    expect(secteursInterdits([0, 0], 15, [zone])).toEqual([]);
    const large = secteursInterdits([0, 0], 40, [{ ...zone, marge: 3 }])[0];
    expect(large.fin - large.debut).toBeGreaterThan(30);
  });
  it('azimut (depuis le Nord)', () => {
    expect(azimutDe(0)).toBe(90);
    expect(azimutDe(90)).toBe(0);
  });
});

import { centreDansDisque } from '../src/topo/survol-grue.js';
describe('centre de la zone dans le disque de la grue (0.378.0)', () => {
  const zone = [[10, -5], [30, -5], [30, 5], [10, 5]];
  it('zone coupée par le disque : centre dans la partie commune', () => {
    const c = centreDansDisque(zone, [0, 0], 20);
    expect(c[0]).toBeGreaterThan(10);
    expect(c[0]).toBeLessThan(20);
    expect(Math.abs(c[1])).toBeLessThan(0.3);
  });
  it('zone hors du disque : rien', () => {
    expect(centreDansDisque(zone, [0, 0], 5)).toBeNull();
    expect(centreDansDisque(zone, [0, 0], 0)).toBeNull();
  });
});
