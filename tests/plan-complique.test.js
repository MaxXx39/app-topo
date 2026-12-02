// Plan compliqué (0.391.0, demande du 02.12) : objets non lus et très gros plan = prévenir avant l'import.
import { describe, it, expect } from 'vitest';
import { difficultesDuPlan, OBJETS_MAX_CONSEILLES } from '../src/topo/plan-complique.js';

describe('plan compliqué', () => {
  it('plan simple : rien à dire', () => {
    expect(difficultesDuPlan({ compte: { objets: 5000, ignores: {} } })).toEqual([]);
    expect(difficultesDuPlan({ compte: { objets: OBJETS_MAX_CONSEILLES, ignores: { WIPEOUT: 0 } } })).toEqual([]);
  });

  it('le plan du 02.12 : masques, images et très gros', () => {
    const r = difficultesDuPlan({ compte: { objets: 205600, ignores: { IMAGE: 2, WIPEOUT: 5655 } } });
    expect(r).toHaveLength(2);
    expect(r[0]).toContain('5 655 masque(s) (WIPEOUT), 2 image(s)');
    expect(r[1]).toContain('205 600 objets');
  });

  it('objet inconnu : garde son nom AutoCAD', () => {
    expect(difficultesDuPlan({ compte: { objets: 10, ignores: { HELIX: 3 } } })[0]).toContain('3 HELIX');
  });

  it('plan sans compte : rien à dire', () => {
    expect(difficultesDuPlan({})).toEqual([]);
  });
});
