import { describe, it, expect } from 'vitest';
import { fusionnerPlans2d, fusionnerMaquettes, pointsCadastreEnPlus, nomsSansNumero } from '../src/topo/fusion-plans.js';
import { lirePlanDxf } from '../src/topo/dxf-plan.js';
import { dxfDuCadastre } from '../src/topo/cadastre.js';
import { batimentsEnPlus, cleBatiment } from '../src/topo/batiments.js';

const E = 2500000;
const N = 1150000;

describe('fusion des zones de cadastre et de bâtiments (n° 59)', () => {
  it('deux zones de cadastre qui se chevauchent : une ligne commune n\'est pas doublée', () => {
    const l1 = [[E, N], [E + 10, N]];
    const l2 = [[E + 10, N], [E + 10, N + 10]];
    const l3 = [[E + 30, N + 30], [E + 40, N + 35]];
    const a = lirePlanDxf(dxfDuCadastre([l1, l2], [{ numero: '12', anneau: [[E, N], [E + 10, N], [E + 10, N + 10]] }]), 'Cadastre').plan;
    // 2e zone : l2 reçue dans l'autre sens + une nouvelle ligne et un nouveau numéro.
    const b = lirePlanDxf(dxfDuCadastre([[...l2].reverse(), l3], [{ numero: '13', anneau: [[E + 30, N + 30], [E + 40, N + 30], [E + 40, N + 40]] }]), 'Cadastre').plan;
    const { plan, ajoutes } = fusionnerPlans2d(a, b);
    expect(ajoutes).toBe(2);
    expect(plan.contenu.traits).toHaveLength(3);
    expect(plan.contenu.textes.map((t) => t.t).sort()).toEqual(['12', '13']);
    expect(plan.origine).toEqual(a.origine);
    expect(plan.bornes.estMax).toBe(E + 40);
    // La nouvelle ligne est à sa vraie place (depuis l'origine de l'ancien plan).
    const t = plan.contenu.traits.find((x) => x.p[0] > 25 || x.p[2] > 25);
    expect(t.p.map((v) => Math.round(v))).toEqual([30, 30, 40, 35]);
    expect(a.contenu.traits).toHaveLength(2); // l'ancien n'est pas touché
  });

  it('points limites : les doublons sont sautés, les nouveaux suivent la numérotation', () => {
    const existants = [{ nom: 'CAD-1', est: E, nord: N, ligne: 1 }, { nom: 'CAD-2', est: E + 10, nord: N, ligne: 2 }];
    const nouveaux = [{ nom: 'CAD-1', est: E + 10, nord: N }, { nom: 'CAD-2', est: E + 20, nord: N }];
    expect(pointsCadastreEnPlus(existants, nouveaux, 'CAD-')).toEqual([{ nom: 'CAD-3', est: E + 20, nord: N, ligne: 3 }]);
  });

  it('maquettes 3D : origines différentes, objet commun pas doublé', () => {
    const a = { origine: { est: E, nord: N }, niveaux: [], types: ['Bâtiments'], objets: [{ t: 0, n: 'Bat-1', v: [0, 0, 400000, 1000, 0, 400000, 0, 1000, 405000], i: [0, 1, 2] }] };
    const b = { origine: { est: E + 1, nord: N }, niveaux: [], types: ['Bâtiments'], objets: [
      { t: 0, n: 'Bat-1', v: [-1000, 0, 400000, 0, 0, 400000, -1000, 1000, 405000], i: [0, 1, 2] },
      { t: 0, n: 'Bat-2', v: [5000, 0, 400000, 6000, 0, 400000, 5000, 1000, 405000], i: [0, 1, 2] },
    ] };
    const { maquette, ajoutes } = fusionnerMaquettes(a, b);
    expect(ajoutes).toBe(1);
    expect(maquette.objets[1].v.slice(0, 3)).toEqual([6000, 0, 400000]);
  });

  it('bâtiments déjà dans le plan sautés, les autres renommés à la suite', () => {
    const b1 = { nom: 'Bat-1', uuid: 'u1', hauteurService: 8, anneau: [[0, 0], [1, 0], [1, 1]] };
    const b2 = { nom: 'Bat-2', uuid: 'u2', hauteurService: 9, anneau: [[5, 0], [6, 0], [6, 1]] };
    expect(batimentsEnPlus([b1, b2], new Set([cleBatiment(b1)]), 7).map((b) => b.nom)).toEqual(['Bat-8']);
  });
});

describe('export du cadastre sans les numéros (n° 62)', async () => {
  const { sansNumerosDeParcelles } = await import('../src/export/paquet.js');
  it('retire seulement les textes du calque CADASTRE_PARCELLES', () => {
    const plan = lirePlanDxf(dxfDuCadastre([[[E, N], [E + 10, N]]], [{ numero: '12', anneau: [[E, N], [E + 10, N], [E + 10, N + 10]] }]), 'Cadastre').plan;
    expect(plan.contenu.textes).toHaveLength(1);
    const sans = sansNumerosDeParcelles(plan);
    expect(sans.contenu.textes).toHaveLength(0);
    expect(sans.contenu.traits).toHaveLength(1);
    expect(plan.contenu.textes).toHaveLength(1);
  });
});

describe('nomsSansNumero (n° 59, essai du 03.12)', () => {
  it('enlève le numéro des anciens plans de bâtiments et du cadastre', () => {
    const projet = {
      leves: [{ id: 'c', nom: 'Cadastre 1', cadastre: true }],
      plansDxf: [
        { nom: 'Bâtiment Swisstopo 1', batiments: true, contenu: {} },
        { nom: 'Bâtiment Swisstopo 1 (3D, toit réel)', batiments: true, contenu: { maquette: {} } },
        { nom: 'Cadastre 1', cadastre: 'c', contenu: {} },
      ],
    };
    expect(nomsSansNumero(projet)).toBe(true);
    expect(projet.plansDxf.map((p) => p.nom)).toEqual(['Bâtiments', 'Bâtiments (3D, toit réel)', 'Cadastre']);
    expect(projet.leves[0].nom).toBe('Cadastre');
    expect(nomsSansNumero(projet)).toBe(false);
  });
  it('ne touche pas un nom déjà pris', () => {
    const projet = { leves: [{ nom: 'Bâtiments' }], plansDxf: [{ nom: 'Bâtiment Swisstopo 2', batiments: true, contenu: {} }] };
    expect(nomsSansNumero(projet)).toBe(false);
    expect(projet.plansDxf[0].nom).toBe('Bâtiment Swisstopo 2');
  });
});
