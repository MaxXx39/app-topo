// Tests de la règle « Z proche du terrain = vrai Z, sinon posé sur la surface de référence » (0.368.0).
import { describe, it, expect } from 'vitest';
import { altitudeAUtiliser, ECART_MAX_TERRAIN } from '../src/topo/altitude-reference.js';

describe('altitudeAUtiliser', () => {
  it('Z proche du terrain : vrai Z', () => {
    expect(altitudeAUtiliser(412.3, 410)).toEqual({ altitude: 412.3, posee: false });
    expect(altitudeAUtiliser(410 + ECART_MAX_TERRAIN, 410)).toEqual({ altitude: 460, posee: false });
  });
  it('Z à 0 ou loin du terrain : posé sur la surface', () => {
    expect(altitudeAUtiliser(0, 410)).toEqual({ altitude: 410, posee: true });
    expect(altitudeAUtiliser(null, 410)).toEqual({ altitude: 410, posee: true });
    expect(altitudeAUtiliser(520, 410)).toEqual({ altitude: 410, posee: true });
  });
  it('sans surface sous l\'objet : son Z, même 0', () => {
    expect(altitudeAUtiliser(412, null)).toEqual({ altitude: 412, posee: false });
    expect(altitudeAUtiliser(0, null)).toEqual({ altitude: 0, posee: false });
    expect(altitudeAUtiliser(null, null)).toEqual({ altitude: null, posee: false });
  });
});
