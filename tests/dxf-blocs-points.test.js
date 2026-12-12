// Export DXF « un bloc par point » (0.528.0, n° 196).
import { describe, it, expect } from 'vitest';
import { genererDxf } from '../src/export/dxf.js';
import { blocDesPoints, insertionDuPoint, valeurInfoBloc, NOM_BLOC_POINT } from '../src/export/dxf-blocs-points.js';
import { fusionnerDxf } from '../src/export/assemblage.js';

const chambre = { nom: 'P-EU-CH-1', est: 2510800, nord: 1142600, altitude: 415, chantier: { libelle: 'CH', libelleNom: 'Chambre', nature: 'EU', filEau: 412.5, diametre: 315, materiau: 'PVC', profondeur: 2.5, remarque: 'neuve' } };
const simple = { nom: 'P-lib-1', est: 2510810, nord: 1142610, altitude: null };
const paires = (lignes) => lignes.reduce((t, v, i) => (i % 2 ? t : [...t, [v, lignes[i + 1]]]), []);

describe('bloc par point dans le DXF', () => {
  it('donne les valeurs du point, vides si le point ne les a pas', () => {
    expect(valeurInfoBloc(chambre, 'altitude')).toBe('415.000');
    expect(valeurInfoBloc(chambre, 'type')).toBe('Chambre');
    expect(valeurInfoBloc(chambre, 'filEau')).toBe('412.500');
    expect(valeurInfoBloc(chambre, 'diametre')).toBe('315');
    expect(valeurInfoBloc(chambre, 'profondeur')).toBe('2.50');
    expect(valeurInfoBloc(simple, 'altitude')).toBe('');
    expect(valeurInfoBloc(simple, 'nature')).toBe('');
  });

  it('définit le bloc avec NOM et un attribut par info cochée, dans l\'ordre', () => {
    const bloc = paires(blocDesPoints(['filEau', 'altitude']));
    expect(bloc[0]).toEqual(['0', 'BLOCK']);
    expect(bloc.filter(([c, v]) => c === '0' && v === 'ATTDEF')).toHaveLength(3);
    expect(bloc.filter(([c]) => c === '2').map(([, v]) => v)).toEqual([NOM_BLOC_POINT, 'NOM', 'ALTITUDE', 'FE']);
    expect(bloc.at(-2)).toEqual(['0', 'ENDBLK']);
  });

  it('écrit un INSERT avec ses attributs, les vides cachés, puis SEQEND', () => {
    const p = paires(insertionDuPoint(simple, ['altitude', 'nature'], 'POINTS'));
    expect(p[0]).toEqual(['0', 'INSERT']);
    expect(p).toContainEqual(['66', '1']);
    expect(p).toContainEqual(['1', 'P-lib-1']);
    expect(p.filter(([c, v]) => c === '70' && v === '1')).toHaveLength(2); // altitude et nature vides : cachées
    expect(p.at(-2)).toEqual(['0', 'SEQEND']);
  });

  it('remplace les points et leurs textes dans le DXF, sur le calque du type', () => {
    const texte = genererDxf({ points: [chambre, simple], blocsPoints: ['altitude', 'type', 'filEau'] });
    const lignes = texte.split('\r\n');
    expect(lignes).toContain('BLOCKS');
    expect(lignes.filter((l) => l === 'INSERT')).toHaveLength(2);
    expect(lignes.filter((l) => l === 'TEXT')).toHaveLength(0);
    expect(lignes).toContain('CH_EU_PTS');
    expect(lignes).toContain('412.500');
    // Sans l'option : pas de bloc TOPO_POINT (0.539.0 : seulement le symbole du type sur le point du levé chantier).
    const sans = genererDxf({ points: [chambre, simple] }).split('\r\n');
    expect(sans).not.toContain('TOPO_POINT');
    expect(sans.filter((l) => l === 'INSERT')).toHaveLength(1);
    expect(sans.some((l) => l.startsWith('TOPO_SYM_'))).toBe(true);
  });

  it('reste entier quand plusieurs listes sont réunies (un seul bloc, calques préfixés)', () => {
    const un = genererDxf({ points: [chambre], blocsPoints: ['altitude'] });
    const deux = genererDxf({ points: [simple], blocsPoints: ['altitude'] });
    const lignes = fusionnerDxf([{ texte: un, prefixe: 'A' }, { texte: deux, prefixe: 'B' }]).split('\r\n');
    expect(lignes.filter((l) => l === 'BLOCK')).toHaveLength(1);
    expect(lignes.filter((l) => l === 'INSERT')).toHaveLength(2);
    expect(lignes.filter((l) => l === 'SEQEND')).toHaveLength(2);
    expect(lignes).toContain('A-NOMS');
    expect(lignes).toContain('B-POINTS');
  });
});
