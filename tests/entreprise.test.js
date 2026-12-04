import { describe, it, expect, afterEach } from 'vitest';
import {
  nettoyerEntreprise, aUneEntreprise, definirEntreprise, entreprise, couleursEntreprise, imageLogo, fichierEntreprise, lireFichierEntreprise,
  couleurDuBloc, symbolesAuxCouleurs, COULEURS_NEUTRES, COULEURS_PERRIN, TYPE_FICHIER,
} from '../src/topo/entreprise.js';
import { nettoyerListes, fusionnerListes } from '../src/reglages/listes-partagees.js';
import { lireSousDossiers, SOUS_DOSSIERS_DEPART, SOUS_DOSSIERS_PERRIN } from '../src/topo/sous-dossiers.js';
import { listeLogos } from '../src/topo/feuille-chantier.js';

const IMG = 'data:image/png;base64,AAAA';
const PERRIN = { nom: 'Perrin', logos: [{ id: 'perrin', nom: 'Perrin', image: IMG }, { id: 'ronchi', nom: 'Ronchi', image: 'data:image/jpeg;base64,BBBB' }], logoDefaut: 'perrin', couleurs: COULEURS_PERRIN };

afterEach(() => definirEntreprise(null));

describe('Fichier entreprise (demande n° 42)', () => {
  it('sans fichier : appli neutre (aucun logo, couleurs grises)', () => {
    const e = nettoyerEntreprise(null);
    expect(e).toMatchObject({ nom: '', logos: [], logoDefaut: null, couleurs: COULEURS_NEUTRES, sousDossiers: [] });
    expect(aUneEntreprise(e)).toBe(false);
    expect(imageLogo('defaut')).toBeNull();
    expect(imageLogo('perrin')).toBeNull();
  });

  it('nettoie : logos illisibles ou en double retirés, couleurs invalides remplacées, logo par défaut = le 1er', () => {
    const e = nettoyerEntreprise({ nom: '  ACME  ', logos: [{ id: 'a', image: IMG }, { id: 'a', image: IMG }, { id: 'b', image: 'http://x/y.png' }], logoDefaut: 'zz', couleurs: { pdf: '#ABCDEF', engins: 'rouge' } });
    expect(e.nom).toBe('ACME');
    expect(e.logos.map((l) => l.id)).toEqual(['a']);
    expect(e.logoDefaut).toBe('a');
    expect(e.couleurs.pdf).toBe('#abcdef');
    expect(e.couleurs.engins).toBe(COULEURS_NEUTRES.engins);
  });

  it('entreprise de l\'appareil : logos par id ou « defaut », couleurs', () => {
    definirEntreprise(PERRIN);
    expect(entreprise().nom).toBe('Perrin');
    expect(imageLogo('defaut')).toBe(IMG);
    expect(imageLogo('ronchi')).toBe('data:image/jpeg;base64,BBBB');
    expect(couleursEntreprise().engins).toBe('#f4b000');
  });

  it('mêmes couleurs : même objet (la bibliothèque n\'est pas refaite)', () => {
    definirEntreprise(PERRIN);
    const c = couleursEntreprise();
    definirEntreprise({ ...PERRIN, nom: 'Perrin SA' });
    expect(couleursEntreprise()).toBe(c);
    definirEntreprise(null);
    expect(couleursEntreprise()).not.toBe(c);
  });

  it('fichier .json : aller-retour avec les listes partagées choisies', () => {
    const listes = { adresses: ['a@b.ch'], utilisateurs: [{ id: 'u1', nom: 'Max' }], libelles: { x: 1 }, entreprise: PERRIN, autre: 1 };
    const f = fichierEntreprise(PERRIN, listes, new Date('2026-12-03T10:00:00Z'));
    expect(f).toMatchObject({ type: TYPE_FICHIER, version: 1, exporteLe: '2026-12-03T10:00:00.000Z' });
    expect(Object.keys(f.listes).sort()).toEqual(['adresses', 'libelles', 'utilisateurs']);
    const lu = lireFichierEntreprise(JSON.stringify(f));
    expect(lu.entreprise.nom).toBe('Perrin');
    expect(lu.entreprise.logos).toHaveLength(2);
    expect(lu.listes.utilisateurs).toEqual([{ id: 'u1', nom: 'Max' }]);
  });

  it('fichier illisible ou d\'une autre sorte : message compréhensible', () => {
    expect(() => lireFichierEntreprise('pas du json')).toThrow(/JSON illisible/);
    expect(() => lireFichierEntreprise('{"type":"autre"}')).toThrow(/pas un fichier entreprise/);
  });

  it('couleurs des blocs : couleurs Perrin = rien ne change ; neutre = gris, en gardant les écarts de clarté', () => {
    expect(couleurDuBloc('#f5c518', COULEURS_PERRIN)).toBe('#f5c518');
    expect(couleurDuBloc('#f2a20c', COULEURS_PERRIN)).toBe('#f2a20c');
    expect(couleurDuBloc('#f5c518', COULEURS_NEUTRES)).toBe(COULEURS_NEUTRES.jaune);
    expect(couleurDuBloc('#f2a20c', COULEURS_NEUTRES)).toBe(COULEURS_NEUTRES.orange);
    expect(couleurDuBloc('#123456', COULEURS_NEUTRES)).toBe('#123456'); // autre couleur : gardée
    // jaune clair : plus clair que le jaune de l'entreprise
    const clair = couleurDuBloc('#f6dc7a', { ...COULEURS_NEUTRES, jaune: '#808080' });
    expect(parseInt(clair.slice(1, 3), 16)).toBeGreaterThan(0x80);
  });

  it('bibliothèque : seuls Véhicules, Engins et les bennes changent de couleur', () => {
    const p = [{ g: 'h', k: '#f5c518' }, { g: 'l', k: '#1b1f24' }];
    const [camion, grue] = symbolesAuxCouleurs([{ categorie: 'Véhicules', primitives: p }, { categorie: 'Grues', primitives: p }], COULEURS_NEUTRES);
    expect(camion.primitives.map((x) => x.k)).toEqual([COULEURS_NEUTRES.jaune, '#1b1f24']);
    expect(grue.primitives).toBe(p);
    const [benne] = symbolesAuxCouleurs([{ categorie: 'Base-vie', nom: 'Benne 6x4', primitives: [{ g: 'h', k: '#f2a20c' }] }], COULEURS_NEUTRES);
    expect(benne.primitives[0].k).toBe(COULEURS_NEUTRES.orange);
  });

  it('listes partagées : la partie « entreprise » est gardée et fusionnée par date', () => {
    const l = nettoyerListes({ entreprise: PERRIN });
    expect(l.entreprise.nom).toBe('Perrin');
    const { listes } = fusionnerListes({ dates: {} }, { entreprise: PERRIN, dates: { entreprise: '2026-12-03' } });
    expect(listes.entreprise.logos).toHaveLength(2);
  });

  it('sous-dossiers de départ : ceux du fichier entreprise, sinon les neutres (sans PERRIN1…)', () => {
    expect(lireSousDossiers(null, {}).map((d) => d.nom)).toEqual(SOUS_DOSSIERS_DEPART);
    expect(SOUS_DOSSIERS_DEPART).not.toContain('PERRIN1');
    expect(lireSousDossiers(null, { entreprise: { ...PERRIN, sousDossiers: SOUS_DOSSIERS_PERRIN } }).map((d) => d.nom)).toEqual(SOUS_DOSSIERS_PERRIN);
  });

  it('cartouche : sans réglage, le logo par défaut de l\'entreprise', () => {
    expect(listeLogos({})).toEqual(['defaut']);
    expect(listeLogos({ logo: 'aucun' })).toEqual([]);
  });
});

describe('Adresse détaillée (0.407.0, retour de l\'Essai 35)', () => {
  it('champs séparés ; l\'ancienne adresse en un texte devient rue + NPA / ville', async () => {
    const { lignesAdresse } = await import('../src/topo/entreprise.js');
    const e = nettoyerEntreprise({ nom: 'X', adresse: { rue: 'Rue 1', npaVille: '1260 Nyon', telephone: '022 000 00 00', mail: 'a@b.ch', site: '' } });
    expect(lignesAdresse(e)).toEqual(['Rue 1', '1260 Nyon', 'Tél. 022 000 00 00', 'a@b.ch']);
    const ancien = nettoyerEntreprise({ adresse: 'Chemin 2\n1000 Lausanne' });
    expect(ancien.adresse).toEqual({ rue: 'Chemin 2', npaVille: '1000 Lausanne', telephone: '', mail: '', site: '' });
  });
});
