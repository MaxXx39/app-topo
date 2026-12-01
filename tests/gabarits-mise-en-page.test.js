import { describe, it, expect } from 'vitest';
import { creerGabaritMiseEnPage, ajouterGabaritMiseEnPage, retirerGabaritMiseEnPage, nettoyerGabaritsMiseEnPage, appliquerGabaritMiseEnPage, gabaritsMiseEnPageDe } from '../src/topo/gabarits-mise-en-page.js';

describe('gabarits de mise en page', () => {
  const reglages = { logos: ['perrin', 'data:image/png;base64,AAA'], nord: true, titrePage: { actif: true } };
  it('crée une copie et retire les images pour Drive', () => {
    const g = creerGabaritMiseEnPage(reglages, ' Mon gabarit ');
    expect(g.nom).toBe('Mon gabarit');
    expect(g.reglages.logos).toHaveLength(2);
    g.reglages.nord = false;
    expect(reglages.nord).toBe(true);
    expect(creerGabaritMiseEnPage(reglages, 'D', { sansImages: true }).reglages.logos).toEqual(['perrin']);
  });
  it('ajouter remplace le même nom, retirer par id', () => {
    const a = creerGabaritMiseEnPage({ nord: true }, 'A');
    const a2 = creerGabaritMiseEnPage({ nord: false }, 'a');
    const liste = ajouterGabaritMiseEnPage(ajouterGabaritMiseEnPage([], a), a2);
    expect(liste).toEqual([a2]);
    expect(retirerGabaritMiseEnPage(liste, a2.id)).toEqual([]);
  });
  it('appliquer copie les réglages dans le projet', () => {
    const g = creerGabaritMiseEnPage(reglages, 'X');
    const p = appliquerGabaritMiseEnPage({ miseEnPage: { nord: false } }, g);
    expect(p.miseEnPage.nord).toBe(true);
    p.miseEnPage.nord = false;
    expect(g.reglages.nord).toBe(true);
    expect(gabaritsMiseEnPageDe({})).toEqual([]);
  });
  it('liste partagée propre', () => {
    expect(nettoyerGabaritsMiseEnPage([{ id: '1', nom: 'a', reglages: {} }, { id: '2', nom: 'b' }, null])).toHaveLength(1);
  });
});
