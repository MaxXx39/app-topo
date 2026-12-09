import { describe, it, expect } from 'vitest';
import { nouveauPoste, nouvelleMesure, quantiteMesure, totalPoste, ecartPoste, trierPostes, texteReferences, csvMetre, sorteDessinee, traceDepuisMesureRapide, milieuxMesure, poigneeMesureSous } from '../src/topo/metre.js';

describe('Métré', () => {
  it('quantités des mesures', () => {
    expect(quantiteMesure(nouvelleMesure('a', '2026-11-30', { quantite: 12.5 }))).toBe(12.5);
    expect(quantiteMesure(nouvelleMesure('b', '', { sorte: 'longueur', points: [[0, 0], [3, 4], [3, 10]] }))).toBeCloseTo(11, 6);
    expect(quantiteMesure(nouvelleMesure('c', '', { sorte: 'surface', points: [[0, 0], [10, 0], [10, 5], [0, 5]] }))).toBeCloseTo(50, 6);
    expect(quantiteMesure(nouvelleMesure('d', '', { sorte: 'nombre', points: [[0, 0], [1, 1]] }))).toBe(2);
    expect(quantiteMesure(nouvelleMesure('e', '', { sorte: 'surface', points: [[0, 0], [1, 1]] }))).toBeNull();
  });
  it('total, écart et références', () => {
    const p = { ...nouveauPoste('p'), refs: ['211', '101', ''], prevu: 40, mesures: [nouvelleMesure('a', '', { quantite: 30 }), nouvelleMesure('b', '', { quantite: 15 })] };
    expect(totalPoste(p)).toBe(45);
    expect(ecartPoste(p)).toEqual({ valeur: 5, pourcent: 12.5 });
    expect(texteReferences(p)).toBe('211 · 101');
    expect(ecartPoste({ ...p, prevu: null })).toBeNull();
  });
  it('tri numérique des références', () => {
    const t = trierPostes([{ refs: ['10'] }, { refs: ['2', '5'] }, { refs: ['2', '1'] }]);
    expect(t.map((p) => p.refs.join('.'))).toEqual(['2.1', '2.5', '10']);
  });
  it('unités dessinées et CSV', () => {
    expect(sorteDessinee('m2')).toBe('surface');
    expect(sorteDessinee('m3')).toBeNull();
    const csv = csvMetre([{ ...nouveauPoste('p'), refs: ['1', '', ''], designation: 'Fouille', unite: 'm3', prevu: 10, mesures: [] }]);
    expect(csv.split('\r\n')).toHaveLength(2);
    expect(csv).toContain('"Fouille";"m³";10.000;0.000');
  });
});

describe('Métré 0.377.0 : couleurs et validations datées', async () => {
  const m = await import('../src/topo/metre.js');
  it('couleur libre pour un nouveau poste', () => {
    expect(m.couleurLibre([])).toBe('#dc2626');
    expect(m.couleurLibre([{ couleur: '#dc2626' }])).toBe('#2563eb');
  });
  it('situations qui s\'ajoutent', () => {
    const p = { ...m.nouveauPoste('a'), mesures: [m.nouvelleMesure('x', '2027-01-01', { quantite: 200 })] };
    p.validations = [{ id: '2', date: '2027-02-01', quantite: 100 }, { id: '1', date: '2027-01-01', quantite: 100 }];
    expect(m.totalValide(p)).toBe(200);
    expect(m.situationsCumulees(p).map((v) => v.cumul)).toEqual([100, 200]);
    expect(m.csvMetre([p])).toContain('2027-01-01: 100.000 / 2027-02-01: 100.000');
  });
  it('ancien « validé » lu comme une validation de tout le métré', () => {
    const p = { ...m.nouveauPoste('a'), mesures: [m.nouvelleMesure('x', '2027-01-01', { quantite: 50 })], valide: { oui: true, le: '2027-03-01' } };
    delete p.validations;
    expect(m.totalValide(p)).toBe(50);
  });
});

describe('traceDepuisMesureRapide (0.482.0, n° 153)', () => {
  const carre = { nom: 'Mesure 1', fermee: true, points: [{ est: 0, nord: 0 }, { est: 10, nord: 0 }, { est: 10, nord: 10 }, { est: 0, nord: 10 }] };
  it('surface d\'une mesure fermée : 100 m²', () => {
    const t = traceDepuisMesureRapide(carre, 'surface');
    expect(quantiteMesure({ sorte: 'surface', points: t.points })).toBeCloseTo(100, 6);
    expect(t.note).toBe('Mesure rapide « Mesure 1 »');
  });
  it('longueur d\'une mesure fermée = le tour (40 m), ouverte = la ligne (30 m)', () => {
    expect(quantiteMesure({ sorte: 'longueur', points: traceDepuisMesureRapide(carre, 'longueur').points })).toBeCloseTo(40, 6);
    expect(quantiteMesure({ sorte: 'longueur', points: traceDepuisMesureRapide({ ...carre, fermee: false }, 'longueur').points })).toBeCloseTo(30, 6);
  });
  it('nombre = les points ; trop peu de points = erreur', () => {
    expect(traceDepuisMesureRapide(carre, 'nombre').points).toHaveLength(4);
    expect(traceDepuisMesureRapide({ nom: 'x', points: [{ est: 0, nord: 0 }] }, 'longueur').erreur).toMatch(/2 points/);
    expect(traceDepuisMesureRapide({ nom: 'x', points: [{ est: 0, nord: 0 }, { est: 1, nord: 0 }] }, 'surface').erreur).toMatch(/3 points/);
  });
});

describe('poignées des mesures (0.483.0, n° 153)', () => {
  const l = { id: 'a', sorte: 'longueur', points: [[0, 0], [10, 0], [10, 10]] };
  const s = { id: 'b', sorte: 'surface', points: [[20, 0], [30, 0], [30, 10]] };
  it('milieux : longueur n − 1 côtés, surface n côtés, nombre aucun', () => {
    expect(milieuxMesure(l)).toHaveLength(2);
    expect(milieuxMesure(s)).toHaveLength(3);
    expect(milieuxMesure(s)[2].milieu).toEqual([25, 5]);
    expect(milieuxMesure({ sorte: 'nombre', points: [[0, 0], [1, 1]] })).toEqual([]);
  });
  it('sommet d\'abord, puis le « + »', () => {
    expect(poigneeMesureSous([l, s], [10.2, 0.1], 0.5)).toEqual({ id: 'a', index: 1, plus: false });
    expect(poigneeMesureSous([l, s], [5, 0.2], 0.5)).toEqual({ id: 'a', index: 0, plus: true });
    expect(poigneeMesureSous([l, s], [25, 5], 0.5)).toEqual({ id: 'b', index: 2, plus: true });
    expect(poigneeMesureSous([l, s], [50, 50], 0.5)).toBeNull();
  });
});
