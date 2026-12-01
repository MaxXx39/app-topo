import { describe, it, expect } from 'vitest';
import { calculer, formaterResultat, toucheCalcul, changerSigne, TOUCHES_CALCUL } from '../src/topo/calculatrice.js';

const v = (t, d) => calculer(t, d).valeur;
describe('calculatrice', () => {
  it('ordre des opérations et parenthèses', () => {
    expect(v('2+3×4')).toBe(14);
    expect(v('(2+3)×4')).toBe(20);
    expect(v('10-4-3')).toBe(3);
    expect(v('12÷4÷3')).toBe(1);
    expect(v('2*3/4')).toBe(1.5);
    expect(v('1,5+1')).toBe(2.5);
  });
  it('signes, %, √, ²', () => {
    expect(v('-3+5')).toBe(2);
    expect(v('2×-3')).toBe(-6);
    expect(v('50%')).toBe(0.5);
    expect(v('200×5%')).toBe(10);
    expect(v('√9')).toBe(3);
    expect(v('√(9+7)')).toBe(4);
    expect(v('3²')).toBe(9);
    expect(v('-3²')).toBe(-9);
    expect(v('√(3²+4²)')).toBe(5);
  });
  it('multiplication sous-entendue, parenthèse fermée toute seule, Ans', () => {
    expect(v('2(3+1)')).toBe(8);
    expect(v('2√9')).toBe(6);
    expect(v('(1+2')).toBe(3);
    expect(v('Ans×2', 21)).toBe(42);
  });
  it('erreurs lisibles', () => {
    expect(calculer('1÷0').erreur).toBe('division par zéro');
    expect(calculer('√(-4)').erreur).toMatch(/négatif/);
    expect(calculer('2+').ok).toBe(false);
    expect(calculer('').ok).toBe(false);
    expect(calculer('1.2.3').ok).toBe(false);
    expect(calculer('2a').ok).toBe(false);
    expect(calculer('Ans').ok).toBe(false);
    expect(calculer('3)').ok).toBe(false);
  });
  it('résultat pour le champ', () => {
    expect(formaterResultat(0.1 + 0.2)).toBe('0.3');
    expect(formaterResultat(-0.0000001)).toBe('0');
    expect(formaterResultat(412.35)).toBe('412.35');
    expect(formaterResultat(1 / 3)).toBe('0.333333');
  });
  it('touches et ±', () => {
    expect(toucheCalcul('12', '3')).toBe('123');
    expect(toucheCalcul('12+Ans', '⌫')).toBe('12+');
    expect(toucheCalcul('12', 'C')).toBe('');
    expect(changerSigne('12+3')).toBe('12+(-3)');
    expect(changerSigne('12+(-3)')).toBe('12+3');
    expect(changerSigne('5')).toBe('-5');
    expect(changerSigne('-5')).toBe('5');
    for (const k of TOUCHES_CALCUL.flat()) expect(k.t && k.v).toBeTruthy();
  });
});
