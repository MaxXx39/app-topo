// 0.428.0 (demande n° 102) : Réseaux : profondeur seule : FE = Z du terrain − profondeur (jusqu'au FE, bas du tuyau).
import { describe, it, expect } from 'vitest';
import { feDepuisProfondeur, entreesAvecProfondeur, fesDuTrace } from '../src/topo/reseau.js';

describe('profondeur seule', () => {
  it('FE = Z terrain − profondeur, au mm', () => {
    expect(feDepuisProfondeur(402.4567, 1.2)).toBe(401.257);
    expect(feDepuisProfondeur(null, 1.2)).toBeNull();
    expect(feDepuisProfondeur(402, null)).toBeNull();
  });
  it('un FE tapé passe avant la profondeur ; sans terrain : hors surface', () => {
    const terrain = (e) => (e < 50 ? 402 : null);
    const r = entreesAvecProfondeur([
      { est: 0, nord: 0, fe: 400, pente: null, prof: 1.5 },
      { est: 10, nord: 0, fe: null, pente: -1, prof: 1.8 },
      { est: 60, nord: 0, fe: null, pente: -1, prof: 1.8 },
    ], terrain);
    expect(r[0]).toMatchObject({ fe: 400, depuisProfondeur: false });
    expect(r[1]).toMatchObject({ fe: 400.2, pente: null, depuisProfondeur: true });
    expect(r[2]).toMatchObject({ fe: null, pente: -1, horsSurface: true });
    // Avec fesDuTrace : le FE de la profondeur compte comme un FE connu, la pente du point 3 part de lui.
    expect(fesDuTrace(r).map((x) => x.fe)).toEqual([400, 400.2, 399.7]);
  });
});
