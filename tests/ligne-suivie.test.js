// 0.426.0 (demande n° 88) : Implanter › Surface : distance à la ligne suivie et côté (selon la direction de marche).
import { describe, it, expect } from 'vitest';
import { distanceALigneSuivie } from '../src/topo/ligne-implantation.js';

const bordure = [{ est: 0, nord: 10 }, { est: 40, nord: 10 }, { est: 40, nord: 30 }];

describe('distanceALigneSuivie', () => {
  it('distance au point le plus proche de la ligne (sans la prolonger)', () => {
    expect(distanceALigneSuivie({ est: 20, nord: 8 }, bordure).distance).toBeCloseTo(2, 9);
    // Avant le début : distance au premier sommet, pas à la ligne prolongée.
    expect(distanceALigneSuivie({ est: -3, nord: 6 }, bordure).distance).toBeCloseTo(5, 9);
    // Près du 2e segment.
    expect(distanceALigneSuivie({ est: 41.5, nord: 20 }, bordure).distance).toBeCloseTo(1.5, 9);
  });
  it('côté selon la direction de marche (azimut en degrés depuis le nord)', () => {
    const p = { est: 20, nord: 8 }; // 2 m au sud de la bordure
    expect(distanceALigneSuivie(p, bordure, 90).cote).toBe('gauche'); // vers l'est : la bordure est à gauche
    expect(distanceALigneSuivie(p, bordure, 270).cote).toBe('droite'); // vers l'ouest : à droite
    expect(distanceALigneSuivie(p, bordure, null).cote).toBeNull();
    expect(distanceALigneSuivie({ est: 20, nord: 10 }, bordure, 90).cote).toBeNull(); // sur la ligne
  });
  it('sans ligne : null', () => {
    expect(distanceALigneSuivie({ est: 0, nord: 0 }, [])).toBeNull();
    expect(distanceALigneSuivie({ est: 0, nord: 0 }, null)).toBeNull();
  });
});
