import { describe, it, expect } from 'vitest';
import { batimentADemolir, demolirBatiment, remettreBatiments } from '../src/topo/demolition.js';

// Deux bâtiments : Bat-1 (carré 0–10) et Bat-2 (carré 20–30), origine 2 600 000 / 1 200 000.
const carre = (a) => ({ c: 0, p: [a, 0, a + 10, 0, a + 10, 10, a, 10] });
const plan2d = () => ({
  origine: { est: 2600000, nord: 1200000 },
  contenu: { traits: [carre(0), carre(20)], textes: [{ c: 1, x: 5, y: 5, t: 'Bat-1 · bas 400.0 · haut 410.0 · H 10.0 m' }, { c: 1, x: 25, y: 5, t: 'Bat-2 · bas 400.0 · haut 406.0 · H 6.0 m' }], pleins: [], cercles: [], points: [] },
});
const objet = (n, e) => ({ t: 0, n, v: [e * 1000, 0, 400000, (e + 10) * 1000, 10000, 410000], i: [0, 1, 0] });
const plan3d = () => ({ bornes: null, compte: { objets: 2 }, contenu: { maquette: { origine: { est: 2600000, nord: 1200000 }, types: ['BATIMENT'], objets: [objet('Bat-1', 0), objet('Bat-2', 20)] } } });

describe('démolir un bâtiment importé (n° 79)', () => {
  it('trouve le bâtiment sous le point', () => {
    expect(batimentADemolir(plan2d(), 2600025, 1200003).nom).toBe('Bat-2');
    expect(batimentADemolir(plan2d(), 2600015, 1200003)).toBeNull();
  });
  it('le retire du 2D et de la 3D, puis le remet', () => {
    const p2 = plan2d();
    const p3 = plan3d();
    const choisi = batimentADemolir(p2, 2600005, 1200005);
    const r = demolirBatiment(p2, p3, choisi);
    expect(r.plan2d.contenu.traits).toHaveLength(1);
    expect(r.plan2d.contenu.textes.map((t) => t.t.slice(0, 5))).toEqual(['Bat-2']);
    expect(r.plan2d.demolis.map((d) => d.nom)).toEqual(['Bat-1']);
    expect(r.plan3d.contenu.maquette.objets.map((o) => o.n)).toEqual(['Bat-2']);
    expect(r.plan3d.compte.objets).toBe(1);
    expect(r.plan3d.bornes.estMin).toBeCloseTo(2600020, 3);
    Object.assign(p2, r.plan2d);
    Object.assign(p3, r.plan3d);
    const remis = remettreBatiments(p2, p3);
    expect(remis.plan2d.contenu.traits).toHaveLength(2);
    expect(remis.plan2d.demolis).toEqual([]);
    expect(remis.plan3d.contenu.maquette.objets.map((o) => o.n).sort()).toEqual(['Bat-1', 'Bat-2']);
  });
});
