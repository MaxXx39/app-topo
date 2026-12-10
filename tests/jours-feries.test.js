import { describe, it, expect } from 'vitest';
import { paques, joursFeries, ajouterFeries } from '../src/topo/jours-feries.js';

describe('jours fériés Genève / Vaud (n° 170)', () => {
  it('Pâques', () => {
    expect(paques(2025)).toBe('2025-04-20');
    expect(paques(2026)).toBe('2026-04-05');
    expect(paques(2027)).toBe('2027-03-28');
  });
  it('Genève 2026', () => {
    expect(joursFeries('ge', 2026)).toEqual([
      { date: '2026-01-01', nom: 'Nouvel An' },
      { date: '2026-04-03', nom: 'Vendredi saint' },
      { date: '2026-04-06', nom: 'Lundi de Pâques' },
      { date: '2026-05-14', nom: 'Ascension' },
      { date: '2026-05-25', nom: 'Lundi de Pentecôte' },
      { date: '2026-08-01', nom: 'Fête nationale' },
      { date: '2026-09-10', nom: 'Jeûne genevois' },
      { date: '2026-12-25', nom: 'Noël' },
      { date: '2026-12-31', nom: 'Restauration de la République' },
    ]);
  });
  it('Vaud 2026 et 2025', () => {
    const vd = joursFeries('vd', 2026).map((f) => f.date);
    expect(vd).toEqual(['2026-01-01', '2026-01-02', '2026-04-03', '2026-04-06', '2026-05-14', '2026-05-25', '2026-08-01', '2026-09-21', '2026-12-25']);
    expect(joursFeries('vd', 2025).find((f) => f.nom === 'Lundi du Jeûne fédéral').date).toBe('2025-09-22');
    expect(joursFeries('ge', 2025).find((f) => f.nom === 'Jeûne genevois').date).toBe('2025-09-11');
  });
  it('ajoute sans doublon, canton inconnu = rien', () => {
    const feries = [{ date: '2026-12-25', nom: 'Noël (déjà là)' }];
    expect(ajouterFeries(feries, 'ge', 2026, 2027)).toBe(17);
    expect(ajouterFeries(feries, 'ge', 2026, 2027)).toBe(0);
    expect(ajouterFeries(feries, 'vd', 2026, 2026)).toBe(2);
    expect(joursFeries('fr', 2026)).toEqual([]);
  });
});
