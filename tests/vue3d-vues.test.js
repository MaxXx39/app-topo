// Tests des vues enregistrées de la 3D (0.373.0).
import { describe, it, expect } from 'vitest';
import { nouvelleVue3d, reglagesDeLaVue } from '../src/vue3d/vues.js';

describe('vues enregistrées 3D', () => {
  const camera = { position: { est: 2500000, nord: 1120000, altitude: 450 }, cible: { est: 2500010, nord: 1120010, altitude: 400 } };
  const reglages = { fond: 'blanc', grille: false, axes: true, exageration: 2, couleurs: 'element', cachees: ['points'], opacites: { 's:1': 0.5 }, images: { 's:1': 'ortho' }, autre: 'pas gardé' };
  it('garde la caméra et tous les réglages (copies indépendantes)', () => {
    const vue = nouvelleVue3d({ nom: 'Entrée', camera, reglages, auteur: 'Tablette 1', maintenant: new Date('2026-11-30T10:00:00Z') });
    expect(vue).toMatchObject({ nom: 'Entrée', creePar: 'Tablette 1', creeLe: '2026-11-30T10:00:00.000Z' });
    expect(vue.camera).toEqual(camera);
    expect(vue.reglages.autre).toBeUndefined();
    expect(vue.reglages.images).toEqual({ 's:1': 'ortho' });
    reglages.cachees.push('reseaux');
    expect(vue.reglages.cachees).toEqual(['points']);
  });
  it('appliquer une vue : par-dessus les réglages actuels', () => {
    const vue = { reglages: { fond: 'noir' } };
    expect(reglagesDeLaVue(vue, { fond: 'ciel', grille: true })).toEqual({ fond: 'noir', grille: true });
  });
});
