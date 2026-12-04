import { describe, it, expect } from 'vitest';
import { reglagesMat, matDynamique, basePylone, HAUTEUR_MAT, CLE_MAT } from '../src/topo/mat-dynamique.js';

describe('mâts réglables de Plans de chantier (n° 60)', () => {
  it('réglages : genre connu, hauteur bornée selon le genre', () => {
    expect(reglagesMat({})).toEqual({ genre: 'pylone', hauteur: HAUTEUR_MAT.pylone.depart, bras: 1 });
    expect(reglagesMat({ genre: 'cff', hauteur: 50 }).hauteur).toBe(15);
    expect(reglagesMat({ genre: 'eclairage', hauteur: '12.34', bras: '2' })).toEqual({ genre: 'eclairage', hauteur: 12.3, bras: 2 });
    expect(reglagesMat({ genre: 'inconnu' }).genre).toBe('pylone');
  });
  it('symbole : nom avec la hauteur, la base du pylône grandit avec lui', () => {
    const p = matDynamique({ genre: 'pylone', hauteur: 60 });
    expect(p.cle).toBe(CLE_MAT);
    expect(p.nom).toBe('Pylône électrique 60.0 m');
    expect(p.primitives.some((x) => x.g === 't' && x.t === 'H 60.0 m')).toBe(true);
    expect(basePylone(60)).toBe(10);
    expect(matDynamique({ genre: 'pylone', hauteur: 60 }).largeur).toBeGreaterThan(matDynamique({ genre: 'pylone', hauteur: 20 }).largeur);
    expect(matDynamique({ genre: 'eclairage', hauteur: 8, bras: 2 }).nom).toBe('Mât d\'éclairage 8.0 m');
    expect(matDynamique({ genre: 'cff' }).nom).toBe('Mât CFF 8.0 m');
  });
});

describe('mâts réglables : modèle 3D (n° 60)', async () => {
  let modele3DBloc = null;
  try {
    await import('../src/vue3d/modeles/familles.js');
    ({ modele3DBloc } = await import('../src/vue3d/modeles/blocs.js'));
  } catch {
    modele3DBloc = null; // three ou le dessin demandent un navigateur : vérifié par l'essai d'écran
  }
  it.skipIf(!modele3DBloc)('chaque genre a un vrai modèle (pas le provisoire), aussi haut que demandé', () => {
    for (const genre of ['pylone', 'eclairage', 'cff']) {
      const pose = { type: 'symbole', cle: 'dyn:mat', genre, hauteur: genre === 'cff' ? 10 : 30 };
      const { objet, provisoire } = modele3DBloc({ cle: `dyn:mat:${genre}`, pose, symbole: null });
      expect(provisoire).toBe(false);
      objet.updateMatrixWorld(true);
      let haut = 0;
      objet.traverse((o) => {
        if (!o.geometry) return;
        o.geometry.computeBoundingBox();
        haut = Math.max(haut, o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).max.y);
      });
      expect(haut).toBeGreaterThan(pose.hauteur * 0.95);
    }
  });
});
