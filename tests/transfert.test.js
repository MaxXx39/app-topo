// 0.430.0 (demande n° 98) : Transférer vers un autre projet : copie des éléments cochés, avec ce dont ils ont besoin.
import { describe, it, expect } from 'vitest';
import { contenuDuTransfert, transfererVersProjet, phraseDuTransfert } from '../src/topo/transfert.js';
import { creerProjet } from '../src/projet/projet.js';

function source() {
  const p = creerProjet('A');
  p.leves = [{ id: 'l1', nom: 'LV-stock', points: [{ nom: '1', est: 1, nord: 2, altitude: 3 }] }, { id: 'l2', nom: 'LV-autre', points: [] }];
  p.surfaces = [{ id: 's1', nom: 'Stock 1', type: 'points', leveId: 'l1' }, { id: 's2', nom: 'Surf-terrain', type: 'landxml', points: [] }];
  p.calculs = [{ id: 'c1', surface1Id: 's1', surface2Id: 's2', zone: { type: 'toute' } }];
  p.mesures = [{ id: 'm1', nom: 'L1', type: 'longueur', leveId: 'l2' }];
  p.canalisations = [{ id: 'r1', nom: 'EU-1', surfaceId: 's2', sommets: [] }];
  p.autres = [{ id: 'a1', nom: 'Autres', leveId: 'l1' }];
  p.couleursListes = { l1: '#ff0000' };
  p.pointsControle = [{ id: 'pc1', nom: 'PC1', est: 1, nord: 2, altitude: 3 }];
  p.plansChantier = [{ id: 'pch', nom: 'Plan 1' }];
  p.symboles = [{ id: 'sym1', nom: 'Grue' }];
  return p;
}

describe('transfert vers un autre projet', () => {
  it('un volume emmène ses surfaces et le levé de la surface de points', () => {
    const { elements } = contenuDuTransfert(source(), ['c1']);
    expect(elements.map((e) => [e.element.id, e.avec])).toEqual([['c1', false], ['s1', true], ['l1', true], ['s2', true]]);
  });

  it('copie dans la cible, garde les ids, levés « Autres », couleur et symboles ; la source ne change pas', () => {
    const a = source();
    const avant = JSON.stringify(a);
    const b = creerProjet('B');
    const bilan = transfererVersProjet(a, b, new Set(['s1', 'm1', 'controle:points', 'pch', 'fond:photo']));
    expect(JSON.stringify(a)).toBe(avant);
    expect(b.surfaces.map((s) => s.id)).toEqual(['s1']);
    expect(b.leves.map((l) => l.id)).toEqual(['l1', 'l2']);
    expect(b.mesures[0].leveId).toBe('l2');
    expect(b.autres.map((x) => x.id)).toEqual(['a1']);
    expect(b.couleursListes.l1).toBe('#ff0000');
    expect(b.pointsControle).toHaveLength(1);
    expect(b.symboles.map((x) => x.id)).toEqual(['sym1']);
    expect(b.leveActifId).toBe('l1');
    expect(bilan).toMatchObject({ copies: 6, avec: 2, dejaLa: 0 });
    // Copie indépendante : changer la cible ne touche pas la source.
    b.leves[0].points[0].est = 99;
    expect(a.leves[0].points[0].est).toBe(1);
  });

  it('une 2e fois : rien n\'est copié deux fois', () => {
    const a = source();
    const b = creerProjet('B');
    transfererVersProjet(a, b, ['r1']);
    const bilan = transfererVersProjet(a, b, ['r1']);
    expect(b.canalisations).toHaveLength(1);
    expect(bilan).toMatchObject({ copies: 0, dejaLa: 2 });
    expect(phraseDuTransfert(bilan, 'B')).toBe('Rien de nouveau : tout est déjà dans « B ».');
  });

  it('phrase du bilan', () => {
    expect(phraseDuTransfert({ copies: 3, avec: 1, dejaLa: 1 }, 'Chantier X')).toBe('3 éléments copiés dans « Chantier X » (dont 1 nécessaire : levé ou surface utilisés) · 1 déjà là.');
    expect(phraseDuTransfert({ copies: 0, avec: 0, dejaLa: 0 }, 'X')).toBe('Rien à transférer.');
  });
});
