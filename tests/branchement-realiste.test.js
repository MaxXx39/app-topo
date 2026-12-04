// Modèles réalistes dans la fenêtre 3D (0.417.0) : la scène d'un plan de chantier se fabrique avec les modèles simples
// (sans le fichier de branchement) et avec les réalistes ; les réglages 3D d'un bloc sont pris en compte.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { reglages3dDuBloc, BLOCS_A_REGLAGE_3D } from '../src/topo/poses-3d.js';
import { MODELES_REALISTES } from '../src/vue3d/realiste/index.js';
import { styleLigne, MATERIAUX_TAS } from '../src/topo/plan-chantier.js';

// Les modèles simples dessinent leurs images dans un <canvas> dès leur chargement : sans navigateur, on leur donne un faux
// canvas qui accepte tout (les images ne sont pas regardées ici, seulement les formes).
const faux = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : faux), apply: () => faux, set: () => true });
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, getContext: () => faux, toDataURL: () => '' }) };
const { groupeChantier } = await import('../src/vue3d/chantier-scene.js');
const realiste = await import('../src/vue3d/realiste/branchement.js');

const centre = { est: 2500000, nord: 1150000, altitude: 400 };
const ici = (dx, dy, dz = 0) => ({ est: centre.est + dx, nord: centre.nord + dy, altitude: centre.altitude + dz });
const boite = (o) => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o); };
const triangles = (o) => { let n = 0; o.traverse((x) => { if (x.isMesh) n += ((x.geometry.index?.count ?? x.geometry.attributes.position.count) / 3) * (x.isInstancedMesh ? x.count : 1); }); return n; };
const pelle = (pose = {}) => ({ genre: 'bloc', entree: { cle: 'base:Pelle Chenille 20T', nom: 'Pelle', categorie: 'Engins', symbole: null, pose: { cle: 'base:Pelle Chenille 20T', ...pose } }, ...ici(0, 0), rotation: 0, echelle: 1, couleur: null });

describe('modèles réalistes dans la scène 3D', () => {
  it('sans branchement : les modèles simples, comme avant', () => {
    const g = groupeChantier({ poses: [pelle()] }, centre);
    expect(g.children.length).toBe(1);
  });
  it('avec le branchement : le modèle réaliste (bien plus détaillé), au même endroit', () => {
    const simple = groupeChantier({ poses: [pelle()] }, centre), beau = groupeChantier({ poses: [pelle()] }, centre, realiste);
    expect(triangles(beau)).toBeGreaterThan(triangles(simple) * 2);
    expect(Math.abs(boite(beau).getCenter(new THREE.Vector3()).x)).toBeLessThan(2);
  });
  it('bras déplié et benne levée arrivent jusqu\'au modèle', () => {
    const a = boite(groupeChantier({ poses: [pelle()] }, centre, realiste)), b = boite(groupeChantier({ poses: [pelle({ brasDeplie: true })] }, centre, realiste));
    expect(b.max.y).toBeGreaterThan(a.max.y + 0.5);
  });
  it('un bloc sans modèle réaliste garde son modèle simple', () => {
    const p = { ...pelle(), entree: { cle: 'base:Bloc inconnu', nom: '', categorie: 'Engins', symbole: { primitives: [{ g: 'l', p: [0, 0, 2, 0, 2, 1, 0, 1], f: 1, c: '#888888' }] }, pose: {} } };
    expect(groupeChantier({ poses: [p] }, centre, realiste).children.length).toBe(1);
  });
  it('ligne, tas et zone réalistes ; la zone suit la pente du sol', () => {
    const ligne = { genre: 'ligne', style: styleLigne('heras'), objet: {}, segments: [[ici(0, 0), ici(10, 0)]] };
    const tas = { genre: 'tas', objet: { points: [[-5, -5], [5, -5], [5, 5], [-5, 5]], materiau: 'sable', tasH: 2, tasTalus: 1 }, couleur: '#d4b878', ...ici(20, 0) };
    const zone = { genre: 'zone', materiau: 'beton', couleur: '#bdbfbb', opacite: 0.5, points: [ici(30, 0, 0), ici(40, 0, 2), ici(40, 10, 2), ici(30, 10, 0)] };
    const g = groupeChantier({ poses: [ligne, tas, zone] }, centre, realiste);
    expect(g.children.length).toBe(3);
    const bz = boite(g.children[2]);
    expect(bz.max.y).toBeGreaterThan(1.9); expect(bz.max.y).toBeLessThan(2.4); // monte de 2 m d'un bord à l'autre (+ 20 cm de dalle)
    expect(bz.min.x).toBeGreaterThan(29.9); expect(bz.max.x).toBeLessThan(40.1);
  });
  it('chaque matériau de l\'appli a un sol et un tas réalistes', () => {
    for (const m of MATERIAUX_TAS) {
      expect(realiste.zone([[0, 0], [6, 0], [6, 6], [0, 6]], m.cle), m.cle).not.toBeNull();
      expect(realiste.tas({ points: [[0, 0], [6, 0], [6, 6], [0, 6]], materiau: m.cle, tasH: 2 }), m.cle).not.toBeNull();
    }
  });
  it('zone sans matériau, bâtiment, bâche à logo : modèles simples', () => {
    expect(realiste.zone([[0, 0], [6, 0], [6, 6]], '')).toBeNull();
    expect(realiste.ligne('heras', 10, { logoBache: true })).toBeNull();
  });
  it('onglet « 3D » : chaque bloc à réglage a son modèle réaliste ; un bloc ordinaire n\'a pas d\'onglet', () => {
    for (const cle of BLOCS_A_REGLAGE_3D) expect(MODELES_REALISTES.some((m) => m.cle === cle), cle).toBe(true);
    expect(reglages3dDuBloc('base:Camion Benne Vide').map((r) => r.cle)).toEqual(['benneLevee']);
    expect(reglages3dDuBloc('base:Pelle Pneu').map((r) => r.cle)).toEqual(['brasDeplie']);
    expect(reglages3dDuBloc('base:WC')).toEqual([]);
  });
});
