// 0.456.0 (n° 130) : pastille « Mettre à jour » de Topo Web.
import { describe, it, expect } from 'vitest';
import { texteMiseAJourSite, versionDifferente } from '../src/outils/maj-site.js';

describe('mise à jour du site', () => {
  it('texte de la pastille', () => {
    expect(texteMiseAJourSite('0.456.0')).toBe('Mettre à jour · 0.456.0');
    expect(texteMiseAJourSite('')).toBe('Mettre à jour');
    expect(texteMiseAJourSite(undefined)).toBe('Mettre à jour');
    expect(texteMiseAJourSite('<b>')).toBe('Mettre à jour');
  });
  it('version différente', () => {
    expect(versionDifferente('0.456.0', '0.455.0')).toBe(true);
    expect(versionDifferente('0.455.0', '0.455.0')).toBe(false);
    expect(versionDifferente('', '0.455.0')).toBe(false);
  });
});
