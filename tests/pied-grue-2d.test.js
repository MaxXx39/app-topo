// 0.431.0 (demande n° 101) : 2e bloc des grues avec le nouveau dessin du pied (tiré de la 3D) ; flèche et charges inchangées.
import { describe, it, expect } from 'vitest';
import { piedGrue2D, chassisDeLaGrue } from '../src/topo/pied-grue-2d.js';
import { grueFiche } from '../src/topo/grue-fiche.js';
import { bornesPrimitives } from '../src/topo/blocs-dxf.js';
import { entreesBibliotheque } from '../src/plans-chantier/bibliotheque.js';
import BASE from '../src/plans-chantier/symboles-base.json';

const bibliothequeDeBase = () => BASE.symboles;

const largeur = (prims) => { const b = bornesPrimitives(prims); return b.xMax - b.xMin; };

describe('pied des grues tiré de la 3D', () => {
  it('pied livré : croix 4,50 m, ancrage fixe, stabilisateurs d\'automontante', () => {
    expect(largeur(piedGrue2D('tour', 'CB', 4.5, 1.68))).toBeCloseTo(5.3, 1);
    expect(largeur(piedGrue2D('tour', 'FA', null, 1.68))).toBeCloseTo(2.09, 1);
    expect(largeur(piedGrue2D('auto', 'ST', 4.5, 1.4))).toBeCloseTo(5.4, 1);
  });

  it('autre taille : le plus proche, mis à l\'échelle', () => {
    expect(largeur(piedGrue2D('tour', 'CB', 9, 1.68))).toBeCloseTo(5.3 * 2, 1);
    expect(largeur(piedGrue2D('auto', 'ST', 4.2, 1.2))).toBeCloseTo(5.4 * (4.2 / 4.5), 1);
  });

  it('grue d\'après fiche : seul le bas change, la flèche et les charges restent', () => {
    const pose = { modeleGrue: 'liebherr-172-ecb', fleche: 50, tour: 'ec300-cb450', hauteur: 30 };
    const avant = grueFiche(pose);
    const apres = grueFiche({ ...pose, nouveau2D: true });
    expect(apres.fleche).toBe(avant.fleche);
    expect(apres.tonnes).toBe(avant.tonnes);
    expect(apres.rayon).toEqual(avant.rayon);
    expect(apres.primitives).not.toEqual(avant.primitives);
    expect(apres.nomBloc).not.toBe(avant.nomBloc);
  });

  it('grue générique : châssis remplacé par le pied tiré de la 3D, avec sa cote', () => {
    const bib = bibliothequeDeBase();
    const neuf = chassisDeLaGrue(bib, { modele: 'tour', chassis: '4.50', nouveau2D: true });
    const ancien = chassisDeLaGrue(bib, { modele: 'tour', chassis: '4.50' });
    expect(neuf.cote).toBe(4.5);
    expect(neuf.primitives.some((p) => p.g === 't' && p.t === '4.50 m')).toBe(true);
    expect(neuf.primitives).not.toEqual(ancien.primitives);
    expect(chassisDeLaGrue(bib, { modele: 'tour', chassis: 'aucun', nouveau2D: true })).toBeNull();
  });

  it('bibliothèque : chaque grue a son 2e bloc « nouveau dessin »', () => {
    const grues = entreesBibliotheque(bibliothequeDeBase()).filter((e) => e.categorie === 'Grues');
    for (const cle of ['grue:tour', 'grue:auto', 'grue:fiche:liebherr-172-ecb', 'grue:fiche:condecta-euro-4513', 'grue:fiche:liebherr-81k1']) {
      const neuf = grues.find((e) => e.cle === `${cle}:nouveau`);
      expect(neuf?.pose.nouveau2D).toBe(true);
      expect(neuf.nom).toMatch(/nouveau dessin$/);
    }
  });
});
