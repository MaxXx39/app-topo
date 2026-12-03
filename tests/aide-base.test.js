import { describe, it, expect } from 'vitest';
import { TEXTES_AIDE, TEXTES_AIDE_BASE, texteAide } from '../src/aide/textes.js';

describe('bulles courtes du mode Base (n° 46)', () => {
  it('chaque bulle Base remplace une bulle existante', () => {
    expect(Object.keys(TEXTES_AIDE_BASE)).toHaveLength(11);
    for (const cle of Object.keys(TEXTES_AIDE_BASE)) expect(TEXTES_AIDE[cle]).toBeTruthy();
  });
  it('sans numéro de version et courtes', () => {
    for (const t of Object.values(TEXTES_AIDE_BASE)) {
      expect(t).not.toMatch(/\d+\.\d+\.\d+/);
      expect(t).not.toMatch(/Intermédiaire/);
      expect(t.length).toBeLessThan(320);
    }
  });
  it('Base = texte court, sinon texte normal', () => {
    expect(texteAide('exporter', true)).toBe('Coche ce que tu exportes, puis « Enregistrer ».');
    expect(texteAide('exporter', false)).toBe(TEXTES_AIDE.exporter);
    expect(texteAide('metre', true)).toBe(TEXTES_AIDE.metre);
    expect(texteAide('inconnue', true)).toBe('');
  });
});
