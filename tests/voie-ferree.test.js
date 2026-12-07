import { describe, it, expect } from 'vitest';
import { VOIE_NORMALE, profilVoie, largeurVoie } from '../src/topo/voie-ferree.js';
import { styleLigne, nouveauPlanChantier, ajouterObjet } from '../src/topo/plan-chantier.js';
import { dxfPlanChantier } from '../src/topo/plan-chantier-dxf.js';

describe('Voie ferrée (n° 118, mesures v30)', () => {
  it('profil en travers de la voie normale', () => {
    const p = profilVoie();
    expect(p.rail).toBeCloseTo(0.7535, 6); // (1,435 + 0,072) / 2
    expect(p.traverse).toBeCloseTo(1.3, 6);
    expect(p.crete).toBeCloseTo(1.8, 6); // 1,30 + 0,50
    expect(p.pied).toBeCloseTo(2.25, 6); // 1,80 + 1,5 × 0,30
    expect(largeurVoie()).toBeCloseTo(4.5, 6);
  });

  it('les rails tombent sur les traverses, les traverses sur le ballast', () => {
    const p = profilVoie();
    expect(p.rail + VOIE_NORMALE.railPatin / 2).toBeLessThan(p.traverse);
    expect(p.traverse).toBeLessThan(p.crete);
  });

  it('style de ligne « Voie ferrée » : bande de la largeur de la voie, traverse tous les 0,60 m', () => {
    const s = styleLigne('rail');
    expect(s.cle).toBe('rail');
    expect(s.motif.type).toBe('rail');
    expect(s.motif.largeurM).toBeCloseTo(4.5, 6);
    expect(s.motif.elementM).toBe(0.6);
  });
});

describe('Voie ferrée dans le DXF', () => {
  it('axe + 2 rails + crête et pied du ballast des deux côtés = 7 polylignes', () => {
    const plan = nouveauPlanChantier('Voie');
    ajouterObjet(plan, { type: 'ligne', style: 'rail', points: [[2500000, 1117000], [2500100, 1117000]] });
    const texte = dxfPlanChantier(plan, []);
    const lignes = texte.split(/\r?\n/);
    const nord = [];
    for (let i = 0; i + 1 < lignes.length; i++) if (lignes[i].trim() === '20' && lignes[i - 2]?.trim() === '10' && Number(lignes[i - 1]) >= 2500000) nord.push(Number(lignes[i + 1]));
    const decalages = [...new Set(nord.map((y) => Math.round((y - 1117000) * 100) / 100 || 0))].sort((a, b) => a - b);
    expect(decalages).toEqual([-2.25, -1.8, -0.75, 0, 0.75, 1.8, 2.25]);
    expect((texte.match(/\nPOLYLINE\r?\n/g) ?? []).length).toBe(7);
  });
});
