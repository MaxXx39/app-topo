import { describe, it, expect } from 'vitest';
import { reglagesMiseEnPage, tailleElements, cartoucheEnColonne, titreDansCadre, champsDuCartouche, persoPourChamps } from '../src/topo/mise-en-page.js';

describe('mise en page commune des PDF', () => {
  it('réglages de départ', () => {
    const r = reglagesMiseEnPage({});
    expect(r.nord).toBe(true);
    expect(r.barre).toBe(true);
    expect(r.nordStyle).toBe('boussole');
    expect(r.logos).toEqual(['perrin']);
    expect(r.titrePage.actif).toBe(false);
  });
  it('réglages du projet gardés', () => {
    const r = reglagesMiseEnPage({ miseEnPage: { nord: false, barreStyle: 'texte', logos: [], indice: 'B' } });
    expect(r.nord).toBe(false);
    expect(r.barreStyle).toBe('texte');
    expect(r.logos).toEqual([]);
    expect(r.indice).toBe('B');
  });
  it('cartouche en bas de colonne, texte au-dessus', () => {
    const k = tailleElements({ largeur: 420, hauteur: 297 });
    expect(k).toBe(1);
    const r = reglagesMiseEnPage({ miseEnPage: { texteCartouche: { texte: 'Note' } } });
    const c = cartoucheEnColonne({ x: 300, largeur: 110, hauteurPage: 297, marge: 10 }, k, r);
    expect(c.cartouche).toEqual({ x: 300, y: 251, l: 110, h: 36 });
    expect(c.texteCartouche.y + c.texteCartouche.h).toBeCloseTo(251, 6);
    expect(c.haut).toBeLessThan(251);
  });
  it('titre dans le cadre seulement s\'il est actif', () => {
    const cadre = { x: 10, y: 10, largeur: 200, hauteur: 150 };
    expect(titreDansCadre(cadre, 1, reglagesMiseEnPage({}))).toBeNull();
    const t = titreDansCadre(cadre, 1, reglagesMiseEnPage({ miseEnPage: { titrePage: { actif: true } } }));
    expect(t.l).toBe(200);
    expect(t.h).toBeGreaterThan(0);
  });
  it('champs du cartouche et échelle cachée sans nombre', () => {
    const r = reglagesMiseEnPage({ miseEnPage: { auteur: 'MG' } });
    const c = champsDuCartouche({ affaire: '10 203', lieu: 'Paris', echelle: 500, date: '30.11.2026' }, r, 'A4 paysage');
    expect(c.affaire).toBe('10 203 - Paris');
    expect(c.auteur).toBe('MG');
    expect(c.echelle).toBe(500);
    const sans = champsDuCartouche({ texteEchelle: 'sans échelle (3D)' }, r);
    expect(sans.echelle).toBe('');
    expect(sans.phase).toBe('sans échelle (3D)');
    expect(persoPourChamps(null, sans).champs.echelle.visible).toBe(false);
  });
});

describe('étiquettes des points (0.377.0)', async () => {
  const { etiquettesDe, lignesEtiquette } = await import('../src/topo/mise-en-page.js');
  it('réglage complété et borné', () => {
    expect(etiquettesDe({})).toMatchObject({ actif: false, style: 'encadre', taille: 6, champs: ['nom', 'texte'] });
    expect(etiquettesDe({ taille: 40, champs: ['altitude', 'x', 'nom'] })).toMatchObject({ taille: 12, champs: ['nom', 'altitude'] });
  });
  it('lignes selon les champs, vides sautées', () => {
    const p = { nom: 'P-CH-1', altitude: 402.15, etiquette: 'À contrôler', chantier: { libelle: 'CH', nature: 'EU', profondeur: 1.2, radier: 400.95 } };
    expect(lignesEtiquette(p, ['nom', 'altitude', 'libelle', 'chantier', 'remarque', 'texte'])).toEqual(['P-CH-1', '402.150', 'CH EU', 'Prof. 1.20 · Radier 400.950', 'À contrôler']);
  });
});
