// Zones, tas de stock et lignes « réalistes » (demande du 04.12) : chaque modèle se fabrique, est posé au sol, et les tas
// respectent la hauteur demandée.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { HORS_BIBLIOTHEQUE } from '../src/vue3d/realiste/hors-bibliotheque.js';
import { LIGNES_REALISTES } from '../src/vue3d/realiste/lignes-realistes.js';
import { creerTas, creerZoneSol } from '../src/vue3d/realiste/sols-formes.js';
import { ASPECTS_SOL } from '../src/vue3d/realiste/sols.js';
import { STYLES_LIGNE, MATERIAUX_TAS } from '../src/topo/plan-chantier.js';

// Boîte exacte, sommet par sommet (pour les cailloux répétés, la boîte de three est trop large : ils sont tournés).
const boite = (o) => {
  o.updateMatrixWorld(true);
  const b = new THREE.Box3(), v = new THREE.Vector3(), m = new THREE.Matrix4();
  o.traverse((x) => {
    if (!x.isMesh) return;
    const p = x.geometry.attributes.position;
    for (let k = 0; k < (x.isInstancedMesh ? x.count : 1); k++) {
      if (x.isInstancedMesh) { x.getMatrixAt(k, m); m.premultiply(x.matrixWorld); } else m.copy(x.matrixWorld);
      for (let i = 0; i < p.count; i++) b.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(m));
    }
  });
  return b;
};
const CARRE = [[0, 0], [10, 0], [10, 10], [0, 10]];

describe('zones, tas et lignes réalistes', () => {
  for (const m of HORS_BIBLIOTHEQUE) it(`${m.cle} : se fabrique, posé au sol`, () => {
    const o = m.creer(), b = boite(o);
    let n = 0; o.traverse((x) => { if (x.isMesh) n++; });
    expect(n).toBeGreaterThan(0);
    expect(b.min.y).toBeGreaterThan(-0.03);
    expect(b.min.y).toBeLessThan(0.06);
  });
  it('chaque genre de ligne de l\'appli a son modèle', () => { for (const s of STYLES_LIGNE) expect(typeof LIGNES_REALISTES[s.cle], s.cle).toBe('function'); });
  it('chaque matériau de tas a son aspect', () => { for (const m of MATERIAUX_TAS) expect(ASPECTS_SOL.some((a) => a.cle === (m.cle === 'revetement' ? 'enrobe' : m.cle)), m.cle).toBe(true); }); // « Enrobé (revêtement) » = l'aspect enrobé
  it('un tas de 2 m sur un carré de 10 m monte à 2 m (± les bosses), jamais hors du contour', () => {
    const b = boite(creerTas(CARRE, { materiau: 'sable', tasH: 2, tasTalus: 1 }));
    expect(b.max.y).toBeGreaterThan(1.8); expect(b.max.y).toBeLessThan(2.3);
    expect(b.min.x).toBeGreaterThan(-0.01); expect(b.max.x).toBeLessThan(10.01);
  });
  it('un tas trop étroit pour sa hauteur s\'arrête plus bas (talus 1/1 : 2 m au plus sur 4 m de large)', () => {
    const b = boite(creerTas([[0, 0], [4, 0], [4, 12], [0, 12]], { materiau: 'sable', tasH: 5, tasTalus: 1 }));
    expect(b.max.y).toBeLessThan(2.3);
  });
  it('une dalle béton fait 20 cm, une couche de gravier 10 cm (+ bosses)', () => {
    expect(boite(creerZoneSol(CARRE, { aspect: 'beton' })).max.y).toBeCloseTo(0.2, 1);
    expect(boite(creerZoneSol(CARRE, { aspect: 'gravier' })).max.y).toBeLessThan(0.25);
  });
});
