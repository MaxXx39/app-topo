// Tests de la préparation de la vue 3D (0.371.0).
import { describe, it, expect } from 'vitest';
import { cadreDesSommets, versScene, depuisScene, pointsPoses, lignesPosees, pasDeGrille } from '../src/vue3d/preparation.js';

describe('préparation de la vue 3D', () => {
  it('cadre, aller et retour dans le repère de la scène', () => {
    const cadre = cadreDesSommets([{ est: 2500000, nord: 1120000, altitude: 400 }, { est: 2500020, nord: 1120010, altitude: 410 }]);
    expect(cadre.centre).toEqual({ est: 2500010, nord: 1120005, altitude: 405 });
    expect(cadre.taille).toBe(20);
    const p = { est: 2500020, nord: 1120010, altitude: 410 };
    expect(versScene(p, cadre.centre, 2)).toEqual([10, 10, -5]);
    expect(depuisScene([10, 10, -5], cadre.centre, 2)).toEqual(p);
    expect(cadreDesSommets([])).toBeNull();
  });
  it('points : règle du Z (posés sur la surface si Z à 0 ou loin)', () => {
    const ref = () => 400;
    const poses = pointsPoses([{ nom: 'a', est: 0, nord: 0, altitude: 401 }, { nom: 'b', est: 0, nord: 0, altitude: 0 }, { nom: 'c', est: 0, nord: 0, altitude: 900 }], ref);
    expect(poses.map((p) => [p.nom, p.altitude, p.posee])).toEqual([['a', 401, false], ['b', 400, true], ['c', 400, true]]);
    expect(pointsPoses([{ est: 0, nord: 0, altitude: null }], null)).toHaveLength(0);
  });
  it('lignes : 3D gardée, 2D posée sur la surface ou à plat', () => {
    const ref = () => 400;
    const l3d = { points: [{ est: 0, nord: 0, altitude: 401 }, { est: 1, nord: 0, altitude: 402 }], couleur: '#f00' };
    const l2d = { points: [{ est: 0, nord: 0 }, { est: 3, nord: 0 }], couleur: '#00f' };
    const poses = lignesPosees([l3d, l2d], ref, { pas: 1 });
    expect(poses[0]).toBe(l3d);
    expect(poses[1].points.length).toBe(4);
    expect(poses[1].points.every((p) => p.altitude === 400)).toBe(true);
    expect(lignesPosees([l2d], null, { altitudeAPlat: 395 })[0].points.every((p) => p.altitude === 395)).toBe(true);
  });
  it('pas de la grille', () => {
    expect(pasDeGrille(60)).toBe(10);
    expect(pasDeGrille(140)).toBe(20);
    expect(pasDeGrille(8)).toBe(1);
    expect(pasDeGrille(400)).toBe(50);
  });
});
