import { describe, it, expect } from 'vitest';
import { touchePave, tamponComplet, tamponFinal, PAVE, COUCHES_TEXTE, veutDesChiffres, champSaisissable } from '../src/topo/saisie-clavier.js';

describe('clavier de Topo : pavé de chiffres', () => {
  const taper = (touches, depart = '', remplace = false) => touches.reduce((s, t) => touchePave(s.tampon, t, s.remplace), { tampon: depart, remplace });
  it('chiffres, point et signe', () => {
    expect(taper(['1', '2', '.', '5']).tampon).toBe('12.5');
    expect(taper(['.', '5']).tampon).toBe('0.5');
    expect(taper(['-', '.', '5']).tampon).toBe('-0.5');
    expect(taper(['1', '.', '2', '.', '3']).tampon).toBe('1.23'); // un seul point
    expect(taper(['0', '0', '7']).tampon).toBe('7');
    expect(taper(['5', '-']).tampon).toBe('-5');
    expect(taper(['-', '5', '-']).tampon).toBe('5');
  });
  it('le 1er chiffre remplace la valeur d\'avant, ⌫ l\'efface d\'un coup', () => {
    expect(taper(['7'], '123.4', true).tampon).toBe('7');
    expect(taper(['⌫'], '123.4', true).tampon).toBe('');
    expect(taper(['⌫'], '123.4').tampon).toBe('123.');
  });
  it('nombre complet et valeur finale', () => {
    expect(tamponComplet('12.5')).toBe(true);
    expect(tamponComplet('1.')).toBe(false);
    expect(tamponComplet('-')).toBe(false);
    expect(tamponFinal('1.')).toBe('1');
    expect(tamponFinal('-')).toBe('');
    expect(tamponFinal('-0.5')).toBe('-0.5');
  });
  it('longueur limitée', () => {
    expect(taper(Array(30).fill('1')).tampon).toHaveLength(14);
  });
});

describe('clavier de Topo : dispositions', () => {
  it('chaque touche a un texte et une valeur', () => {
    for (const ligne of [...PAVE, ...COUCHES_TEXTE.lettres, ...COUCHES_TEXTE.symboles]) for (const k of ligne) { expect(k.t).toBeTruthy(); expect(k.v).toBeTruthy(); }
  });
  it('AZERTY : les 26 lettres, une seule fois', () => {
    const lettres = COUCHES_TEXTE.lettres.flat().map((k) => k.v).filter((v) => /^[a-z]$/.test(v));
    expect(new Set(lettres).size).toBe(26);
    expect(lettres).toHaveLength(26);
  });
  it('quels champs', () => {
    expect(veutDesChiffres('number', '')).toBe(true);
    expect(veutDesChiffres('text', 'decimal')).toBe(true);
    expect(veutDesChiffres('text', '')).toBe(false);
    expect(champSaisissable({ tagName: 'INPUT', type: 'text' })).toBe(true);
    expect(champSaisissable({ tagName: 'INPUT', type: 'checkbox' })).toBe(false);
    expect(champSaisissable({ tagName: 'INPUT', type: 'text', readOnly: true })).toBe(false);
    expect(champSaisissable({ tagName: 'TEXTAREA' })).toBe(true);
    expect(champSaisissable({ tagName: 'DIV' })).toBe(false);
  });
});
