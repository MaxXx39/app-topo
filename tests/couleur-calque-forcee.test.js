import { describe, it, expect } from 'vitest';
import { plansAvecCalques } from '../src/plans-chantier/gestion-calques.js';
import { filtrerCouleur, lireCouleur } from '../src/export/crayon-pdf.js';

// 0.468.0 (n° 141) : la couleur choisie pour un calque vaut pour tous ses objets (même ceux de couleur propre).
describe('couleur de calque choisie', () => {
  const plan = { id: 'p1', calques: [{ nom: 'A', couleur: '#ff0000', visible: true }, { nom: 'B', couleur: '#00ff00', visible: true }] };
  it('marque le calque recoloré comme forcé, pas les autres', () => {
    const [copie] = plansAvecCalques([plan], { calques: { p1: { 0: { couleur: '#0000ff' }, 1: { visible: false } } } });
    expect(copie.calques[0]).toMatchObject({ couleur: '#0000ff', forcee: true });
    expect(copie.calques[1].forcee).toBeUndefined();
    expect(plan.calques[0].forcee).toBeUndefined(); // le plan du projet ne change pas
  });
});

// 0.468.0 (n° 139) : phases assombries dans le PDF en traits = couleurs en gris foncé.
describe('crayon PDF : filtre gris', () => {
  it('grayscale(1) brightness(0.7)', () => {
    expect(filtrerCouleur(lireCouleur('#ff0000'), 'grayscale(1) brightness(0.7)').rvb).toEqual([54, 54, 54]);
    expect(filtrerCouleur(lireCouleur('#123456'), 'none').rvb).toEqual([18, 52, 86]);
  });
});
