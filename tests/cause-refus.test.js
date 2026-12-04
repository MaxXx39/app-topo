import { describe, it, expect } from 'vitest';
import { causeRefusGnss, causeCourteRefusGnss } from '../src/topo/cause-refus.js';

const pos = { est: 2500000, nord: 1100000, altitude: 400 };
describe('Cause d\'un point GNSS refusé (n° 50)', () => {
  it('dit la cause exacte', () => {
    expect(causeRefusGnss({ connecte: true, recu: true, position: pos, qualite: 5, inclinaisonPrete: true })).toBe('récepteur pas en FIXE');
    expect(causeRefusGnss({ connecte: true, recu: true, position: pos, qualite: 4, inclinaisonPrete: false })).toBe('inclinaison pas prête');
    expect(causeRefusGnss({ connecte: true, recu: true, position: pos, qualite: 1, inclinaisonPrete: false })).toBe('récepteur pas en FIXE et inclinaison pas prête');
    expect(causeRefusGnss({ connecte: true, recu: true, position: pos, qualite: 4, inclinaisonPrete: true })).toBeNull();
    expect(causeRefusGnss(null)).toBe('récepteur non connecté');
    expect(causeRefusGnss({ connecte: true, recu: false })).toBe('en attente de la position du récepteur');
  });
  it('version courte pour le bouton', () => {
    expect(causeCourteRefusGnss({ connecte: true, recu: true, position: pos, qualite: 5, inclinaisonPrete: true })).toBe('pas en FIXE');
    expect(causeCourteRefusGnss({ connecte: true, recu: true, position: pos, qualite: 4, inclinaisonPrete: false })).toBe('incl. pas prête');
    expect(causeCourteRefusGnss({ connecte: true, recu: true, position: pos, qualite: 2, inclinaisonPrete: false })).toBe('pas en FIXE + incl.');
  });
});
