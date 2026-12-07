// 0.453.0 (n° 124) : menu « Plan » commun des applis plein écran (Plateformes, Métré) : réglages rangés dans le fond de l'appli.
import { describe, it, expect } from 'vitest';
import { changerMenuPlan, plansMontresPage, plansDuMenu } from '../src/plan/menu-plan-page.js';

const plans = [
  { id: 'a', nom: 'A', calques: [{ nom: 'BAT', visible: true }, { nom: 'ROUTE', visible: true }] },
  { id: 'b', nom: 'B', pdf: true },
  { id: 'c', nom: 'C', visible: false }, // hors du dossier choisi
];
const champ = (dataset, valeurs = {}) => ({ dataset, ...valeurs });

describe('menu Plan commun', () => {
  it('ne propose que les plans affichés (dossier) et cache ceux décochés', () => {
    const fond = { plansCaches: [] };
    expect(plansDuMenu(plans, fond).map((p) => p.id)).toEqual(['a', 'b']);
    expect(changerMenuPlan(champ({ pastillePlan: 'a' }, { checked: false }), fond, plans)).toBe(true);
    expect(plansMontresPage(plans, fond).map((p) => p.id)).toEqual(['b']);
  });
  it('case « tout » d\'un type : seulement les plans de ce type', () => {
    const fond = { plansCaches: [] };
    changerMenuPlan(champ({ pastillePlansTous: 'pdf' }, { checked: false }), fond, plans);
    expect(fond.plansCaches).toEqual(['b']);
    changerMenuPlan(champ({ pastillePlansTous: 'pdf' }, { checked: true }), fond, plans);
    expect(fond.plansCaches).toEqual([]);
  });
  it('calque caché et couleur d\'un plan : appliqués aux plans montrés, le plan du projet ne change pas', () => {
    const fond = {};
    changerMenuPlan(champ({ pastilleCalque: 'a:1' }, { checked: false }), fond, plans);
    changerMenuPlan(champ({ pastillePlanCouleur: 'a' }, { value: '#ff0000' }), fond, plans);
    const a = plansMontresPage(plans, fond).find((p) => p.id === 'a');
    expect(a.calques[1].visible).toBe(false);
    expect(a.couleur).toBe('#ff0000');
    expect(plans[0].calques[1].visible).toBe(true);
    expect(changerMenuPlan(champ({ autre: '1' }), fond, plans)).toBe(false);
  });
});
