// Tests des données des coupes (0.368.0 / 0.369.0) : nouvelle coupe, anciennes coupes complétées.
import { describe, it, expect } from 'vitest';
import { nouvelleCoupe, completerCoupes, COULEURS_COUPES, DISTANCE_POINTS_DEPART } from '../src/coupes/donnees.js';

describe('coupes du projet', () => {
  it('nouvelle coupe : nom et couleur libres suivants, sans limite de nombre', () => {
    const projet = { coupes: [] };
    for (let i = 0; i < 3; i++) nouvelleCoupe(projet);
    expect(projet.coupes.map((c) => c.nom)).toEqual(['A', 'B', 'C']);
    expect(projet.coupes[1].couleur).toBe(COULEURS_COUPES[1]);
    expect(projet.coupes[0]).toMatchObject({ points: true, distancePoints: DISTANCE_POINTS_DEPART, profondeur: 0, mesures: [] });
  });
  it('ancienne coupe A : complétée sans changer nom ni place', () => {
    const projet = { coupes: [{ id: 'x', nom: 'A', debut: { est: 1, nord: 2 }, fin: { est: 3, nord: 4 }, exageration: 2, dansPdf: true }] };
    expect(completerCoupes(projet)).toBe(true);
    expect(projet.coupes[0]).toMatchObject({ nom: 'A', debut: { est: 1, nord: 2 }, exageration: 2, dansPdf: true, couleur: COULEURS_COUPES[0], masques: [], profondeur: 0 });
    expect(completerCoupes(projet)).toBe(false);
  });
});
