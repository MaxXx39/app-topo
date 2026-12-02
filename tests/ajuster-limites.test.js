// 0.399.0 : Ajuster dans l'ordre d'AutoCAD : la limite d'abord, puis on touche le morceau de ligne à enlever.
import { describe, expect, it } from 'vitest';
import { ajusterAuxLimites } from '../src/topo/modifier-plan.js';

const ligne = [[0, 0], [10, 0]];
const verticale = (x) => [[x, -5], [x, 5]];

describe('Ajuster aux limites', () => {
  it('une limite : le côté touché part', () => {
    expect(ajusterAuxLimites(ligne, [8, 0.1], [verticale(6)])).toEqual([[[0, 0], [6, 0]]]);
    expect(ajusterAuxLimites(ligne, [2, -0.1], [verticale(6)])).toEqual([[[6, 0], [10, 0]]]);
  });

  it('deux limites de part et d\'autre du clic : le morceau du milieu part, la ligne devient 2 morceaux', () => {
    expect(ajusterAuxLimites(ligne, [5, 0], [verticale(3), verticale(7)])).toEqual([[[0, 0], [3, 0]], [[7, 0], [10, 0]]]);
  });

  it('polyligne : la coupe garde les sommets', () => {
    const l = [[0, 0], [4, 0], [4, 4]];
    expect(ajusterAuxLimites(l, [4, 3.5], [[[2, 2], [6, 2]]])).toEqual([[[0, 0], [4, 0], [4, 2]]]);
  });

  it('limite qui ne touche pas la ligne : son prolongement compte (seulement s\'il n\'y a pas de vraie coupe)', () => {
    expect(ajusterAuxLimites(ligne, [9, 0], [[[6, 1], [6, 5]]])).toEqual([[[0, 0], [6, 0]]]);
    // vraie coupe à 3, prolongement à 6 ignoré
    expect(ajusterAuxLimites(ligne, [9, 0], [verticale(3), [[6, 1], [6, 5]]])).toEqual([[[0, 0], [3, 0]]]);
  });

  it('rien à couper : limite parallèle, ou seulement au bout de la ligne', () => {
    expect(ajusterAuxLimites(ligne, [5, 0], [[[0, 2], [10, 2]]])).toBeNull();
    expect(ajusterAuxLimites(ligne, [5, 0], [verticale(10)])).toBeNull();
  });
});
