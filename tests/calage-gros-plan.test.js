// 0.390.0 (demande du 02.12, « Calage » : retour à la liste à l'import) : un gros plan (plus de 200 000 objets) faisait
// déborder le navigateur dans groupePrincipal ; un plan du projet sans calques ni compte faisait planter l'étape 1.
import { describe, it, expect } from 'vitest';
import { groupePrincipal } from '../src/topo/cadrage-plan.js';
import { planRecuDuProjet } from '../src/calage/plans.js';

describe('cadrage d\'un très gros plan', () => {
  it('300 000 traits + quelques objets près de 0,0 : pas de débordement, bornes du groupe principal', () => {
    const traits = [];
    for (let i = 0; i < 300000; i++) traits.push({ c: 0, p: [i % 1000, Math.floor(i / 1000), (i % 1000) + 1, Math.floor(i / 1000)] });
    for (let i = 0; i < 10; i++) traits.push({ c: 0, p: [-2500000, -1100000, -2500000 + 1, -1100000] });
    const plan = { origine: { est: 2500000, nord: 1100000 }, contenu: { traits } };
    const g = groupePrincipal(plan);
    expect(g.ecartes).toBe(10);
    expect(g.bornes.estMin).toBe(2500000);
    expect(g.bornes.estMax).toBe(2501000);
    expect(g.bornes.nordMax).toBe(1100299);
  });
});

describe('plan du projet choisi comme plan reçu', () => {
  it('complète calques, compte et étendue d\'un plan qui ne les a pas', () => {
    const plan = { id: 'a', nom: 'Ancien', origine: { est: 100, nord: 200 }, contenu: { traits: [{ c: 2, p: [0, 0, 10, 5] }] } };
    const recu = planRecuDuProjet(plan);
    expect(recu.calques).toHaveLength(3);
    expect(recu.compte.objets).toBe(1);
    expect(recu.bornes).toEqual({ estMin: 100, nordMin: 200, estMax: 110, nordMax: 205 });
    expect(recu.visible).toBe(true);
  });

  it('garde ce que le plan a déjà', () => {
    const plan = { id: 'b', nom: 'Complet', origine: { est: 0, nord: 0 }, calques: [{ nom: 'Murs' }], compte: { objets: 7, ignores: {} }, bornes: { estMin: 1, nordMin: 2, estMax: 3, nordMax: 4 }, contenu: { traits: [] } };
    const recu = planRecuDuProjet(plan);
    expect(recu.calques).toEqual([{ nom: 'Murs' }]);
    expect(recu.compte.objets).toBe(7);
    expect(recu.bornes).toEqual({ estMin: 1, nordMin: 2, estMax: 3, nordMax: 4 });
  });

  it('rien de dessiné : pas d\'étendue (le calage le refuse avec un message)', () => {
    expect(planRecuDuProjet({ id: 'c', nom: 'Vide', contenu: {} }).bornes).toBeNull();
  });
});
