// 0.394.0 : implanter le plan de chantier : ses éléments deviennent un plan où l'on peut accrocher (comme un DXF).
import { describe, expect, it } from 'vitest';
import { planAccrochableDuChantier } from '../src/topo/accroches-chantier.js';
import { sourcesDesPlans, accrocher } from '../src/topo/accroche.js';

const E = 2500000;
const N = 1118000;
const pc = { id: 'pc1', nom: 'Installation' };
const symbole = { cle: 'test', primitives: [{ g: 'l', p: [-2, -1, 2, -1, 2, 1, -2, 1], f: true }] }; // boîte 4 × 2 m

describe('plan de chantier accrochable', () => {
  it('zone, ligne, rond et bloc : traits, cercle et points de prise', () => {
    const objets = [
      { type: 'zone', points: [[E, N], [E + 10, N], [E + 10, N + 5], [E, N + 5]] },
      { type: 'ligne', points: [[E, N + 20], [E + 30, N + 20]] },
      { type: 'zone', cercle: { centre: [E + 50, N], rayon: 3 }, points: [] },
      { type: 'symbole', cle: 'test', point: [E + 100, N + 100], rotation: 0 },
      { type: 'texte', point: [E, N], texte: 'rien' },
      { type: 'cotation', points: [[E, N], [E + 5, N]] },
    ];
    const plan = planAccrochableDuChantier(pc, objets, () => symbole);
    expect(plan.planChantier).toBe(true);
    expect(plan.contenu.traits).toHaveLength(3); // zone, ligne, boîte du bloc
    expect(plan.contenu.traits[0].f).toBe(1);
    expect(plan.contenu.traits[1].f).toBe(0);
    expect(plan.contenu.cercles).toEqual([{ x: E + 50, y: N, r: 3, c: 0 }]);
    // bloc : 4 coins + 4 milieux + centre ; rond : son centre
    expect(plan.contenu.points).toHaveLength(10);
    expect(plan.contenu.points).toContainEqual({ x: E + 100, y: N + 100, c: 0 });
  });

  it('les accroches du plan marchent dessus (sommet de la zone, milieu de la ligne)', () => {
    const plan = planAccrochableDuChantier(pc, [
      { type: 'zone', points: [[E, N], [E + 10, N], [E + 10, N + 5], [E, N + 5]] },
      { type: 'ligne', points: [[E, N + 20], [E + 30, N + 20]] },
    ]);
    const pres = { est: E + 10.2, nord: N + 4.9 };
    const s = accrocher('sommet', pres, 0.5, sourcesDesPlans([plan], pres, 0.5));
    expect([s.est, s.nord]).toEqual([E + 10, N + 5]);
    const m = { est: E + 15.3, nord: N + 20.2 };
    const r = accrocher('milieu', m, 0.5, sourcesDesPlans([plan], m, 0.5));
    expect([r.est, r.nord]).toEqual([E + 15, N + 20]);
  });

  it('bloc dont le symbole n\'est pas (encore) connu : rien de faux', () => {
    expect(planAccrochableDuChantier(pc, [{ type: 'symbole', cle: 'x', point: [E, N] }])).toBeNull();
  });

  it('rien à accrocher : null', () => {
    expect(planAccrochableDuChantier(pc, [])).toBeNull();
    expect(planAccrochableDuChantier(pc, [{ type: 'texte', point: [E, N], texte: 'a' }])).toBeNull();
  });
});
