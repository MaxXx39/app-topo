// Tests de la photo aérienne de la vue 3D (0.372.0) : niveau des tuiles, emprise, (u, v).
import { describe, it, expect } from 'vitest';
import { niveauPourMosaique, empriseDesTuiles, uvDe, zoneDesSommets, imageDeLElement } from '../src/vue3d/ortho.js';
import { RESOLUTIONS, tuilesPourZone } from '../src/plan/fond.js';

describe('photo aérienne en 3D', () => {
  const zone = { estMin: 2499300, estMax: 2499420, nordMin: 1124540, nordMax: 1124660 };
  it('niveau : 120 m dans 2048 px → au moins 0,1 m par pixel possible', () => {
    const z = niveauPourMosaique(zone, 2048);
    expect(RESOLUTIONS[z]).toBe(0.1);
    // 3 km dans 2048 px : un niveau grossier (au moins 1,5 m par pixel)
    expect(RESOLUTIONS[niveauPourMosaique({ estMin: 0, estMax: 3000, nordMin: 0, nordMax: 3000 }, 2048)]).toBeGreaterThanOrEqual(1.5);
  });
  it('emprise des tuiles : couvre la zone ; (u, v) entre 0 et 1', () => {
    const z = niveauPourMosaique(zone, 2048);
    const emprise = empriseDesTuiles(tuilesPourZone(zone, z));
    expect(emprise.estMin).toBeLessThanOrEqual(zone.estMin);
    expect(emprise.nordMax).toBeGreaterThanOrEqual(zone.nordMax);
    const [u, v] = uvDe({ est: zone.estMin, nord: zone.nordMin }, emprise);
    expect(u).toBeGreaterThanOrEqual(0);
    expect(v).toBeGreaterThanOrEqual(0);
    expect(uvDe({ est: emprise.estMax, nord: emprise.nordMax }, emprise)).toEqual([1, 1]);
  });
  it('zone des sommets avec marge', () => {
    expect(zoneDesSommets([{ est: 10, nord: 20 }, { est: 30, nord: 25 }], 1)).toEqual({ estMin: 9, estMax: 31, nordMin: 19, nordMax: 26 });
  });
});

describe('imageDeLElement (n° 67)', () => {
  it('photo aérienne d\'office sur le terrain Swisstopo et les bâtiments, sauf choix contraire', () => {
    expect(imageDeLElement({ id: 's:1', swisstopo: true }, {})).toBe('ortho');
    expect(imageDeLElement({ id: 'm:2', batiments: true }, {})).toBe('ortho');
    expect(imageDeLElement({ id: 's:3' }, {})).toBe('');
    expect(imageDeLElement({ id: 's:1', swisstopo: true }, { 's:1': '' })).toBe('');
    expect(imageDeLElement({ id: 's:3' }, { 's:3': 'ortho' })).toBe('ortho');
  });
});
