// 0.402.0 (demande n° 38) : Copier avec point de base pour les lignes de construction (Métré, Plateformes, Lever).
import { describe, it, expect } from 'vitest';
import { creerOutilsConstruction } from '../src/plan/outils-construction.js';

describe('Copier des lignes de construction', () => {
  it('lignes, OK, point de base, puis plusieurs copies décalées', () => {
    const lignes = [{ id: 'a', p: [[0, 0], [10, 0]], couleur: '#123456' }, { id: 'b', p: [[0, 5], [10, 5]] }];
    let n = 0, enreg = 0;
    const outils = creerOutilsConstruction({ lignes: () => lignes, nouvelId: () => `c${++n}`, enregistrer: () => enreg++ });
    outils.basculer('copier');
    outils.clic([3, 0], [3, 0.1], 0.5); // la ligne a
    outils.clic([3, 5], [3, 5], 0.5); // la ligne b
    outils.clic([3, 5], [3, 5], 0.5); // retouchée : enlevée
    expect(outils.consigne()).toContain('1 choisie');
    outils.basculer('copier-ok');
    outils.clic([0, 0], [0, 0], 0.5); // point de base
    outils.clic([0, 20], [0, 20], 0.5); // 1re copie
    outils.clic([4, -3], [4, -3], 0.5); // 2e copie
    expect(lignes.map((l) => l.p)).toEqual([[[0, 0], [10, 0]], [[0, 5], [10, 5]], [[0, 20], [10, 20]], [[4, -3], [14, -3]]]);
    expect(lignes[2]).toMatchObject({ id: 'c1', couleur: '#123456' });
    expect(enreg).toBe(2);
  });
  it('OK sans ligne choisie : message, on reste au choix des lignes', () => {
    const messages = [];
    const outils = creerOutilsConstruction({ lignes: () => [], nouvelId: () => 'x', enregistrer: () => {}, message: (t) => messages.push(t) });
    outils.basculer('copier');
    outils.basculer('copier-ok');
    expect(messages[0]).toContain('touchez d\'abord');
    expect(outils.consigne()).toContain('puis OK');
  });
});
