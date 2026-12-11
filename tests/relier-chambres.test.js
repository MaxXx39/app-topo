import { describe, it, expect } from 'vitest';
import { ecartDirections, raccordLePlusProche, sensDeLAutreBout, raccordsLibres } from '../src/topo/relier-chambres.js';

const centre = { est: 2500000, nord: 1117000 };
const bord = (degres, nom) => ({ nom, est: centre.est + 0.5 * Math.cos((degres * Math.PI) / 180), nord: centre.nord + 0.5 * Math.sin((degres * Math.PI) / 180) });

describe('Relier deux chambres par la direction (0.534.0, n° 199)', () => {
  it('écart entre deux directions, de 0 à 180°', () => {
    expect(ecartDirections({ est: 1, nord: 0 }, { est: 0, nord: 1 })).toBeCloseTo(90, 6);
    expect(ecartDirections({ est: 1, nord: 0.0001 }, { est: 1, nord: -0.0001 })).toBeCloseTo(0.0115, 3);
    expect(ecartDirections({ est: -1, nord: 0.01 }, { est: -1, nord: -0.01 })).toBeCloseTo(1.146, 2);
    expect(ecartDirections({ est: 1, nord: 0 }, { est: -1, nord: 0 })).toBeCloseTo(180, 6);
  });

  it('prend la sortie la mieux orientée vers l\'autre chambre', () => {
    const vers = { est: centre.est + 20, nord: centre.nord + 2 }; // à l'est, un peu au nord (5.7°)
    const r = raccordLePlusProche(centre, vers, [bord(0, 'S1'), bord(180, 'S2'), bord(90, 'S3')]);
    expect(r.nom).toBe('S1');
    expect(r.ecart).toBeCloseTo(5.71, 1);
  });

  it('demande quand la meilleure est à plus de 30°', () => {
    const vers = { est: centre.est + 20, nord: centre.nord };
    const r = raccordLePlusProche(centre, vers, [bord(40, 'S1'), bord(200, 'S2')]);
    expect(r.doute).toBe(true);
    expect(r.candidats.map((c) => c.nom)).toEqual(['S1', 'S2']);
  });

  it('demande quand deux sont presque aussi bien orientées (moins de 10° d\'écart entre elles)', () => {
    const vers = { est: centre.est + 20, nord: centre.nord };
    expect(raccordLePlusProche(centre, vers, [bord(5, 'S1'), bord(-8, 'S2')]).doute).toBe(true);
    expect(raccordLePlusProche(centre, vers, [bord(5, 'S1'), bord(-20, 'S2')]).nom).toBe('S1');
  });

  it('rien à choisir', () => {
    expect(raccordLePlusProche(centre, { est: 1, nord: 1 }, [])).toEqual({ aucun: true });
  });

  it('sens de l\'autre bout', () => {
    expect(sensDeLAutreBout('sortie')).toEqual(['arrivee']);
    expect(sensDeLAutreBout('arrivee')).toEqual(['sortie']);
    expect(sensDeLAutreBout('depart')).toEqual(['depart']);
  });

  it('arrivées / sorties libres d\'une chambre', () => {
    const p = (nom, ouvrage, sens) => ({ nom, est: 0, nord: 0, chantier: { raccord: { ouvrage, sens } } });
    const points = [p('CH-1-S1', 'CH-1', 'sortie'), p('CH-1-S2', 'CH-1', 'sortie'), p('CH-1-A1', 'CH-1', 'arrivee'), p('CH-2-S1', 'CH-2', 'sortie')];
    const libres = raccordsLibres(points, [{ de: 'CH-1-S1', a: 'X' }], 'CH-1', ['sortie', 'depart']);
    expect(libres.map((r) => r.nom)).toEqual(['CH-1-S2']);
  });
});
