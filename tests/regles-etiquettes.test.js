import { describe, it, expect } from 'vitest';
import { reglageEtiquettes, regleValide, pointDansRegle, lignesDuPoint, etiquettesAMontrer, nombreDePoints, nomDeRegle, clePoint, DECALAGE_DEPART, pointsDuMemeType, ajouterAuGroupe, reglerEtiquette } from '../src/topo/regles-etiquettes.js';

const ch = { nom: 'P-CH-12', est: 2500000, nord: 1117000, altitude: 412.356, chantier: { libelle: 'CH', libelleNom: 'Chambre', nature: 'EU', diametre: 800, materiau: 'Béton', remarque: 'fonte' } };
const tuy = { nom: 'L-TUY-3-2', est: 2500010, nord: 1117000, altitude: 411.2, chantier: { libelle: 'TUY', libelleNom: 'Tuyau', nature: 'EC', diametre: 300 } };
const tn = { nom: 'P-TN-48', est: 2500020, nord: 1117000, altitude: 412.81 };
const infos = (p) => ({ CH: { categorie: 'reseau', type: 'CH', nature: 'EU', couleur: '#997800' }, TUY: { categorie: 'reseau', type: 'TUY', nature: 'EC', couleur: '#0951ec' } }[p.chantier?.libelle] ?? { couleur: '#6b7280' });
const listes = [{ id: 'L1', points: [ch, tuy] }, { id: 'L2', points: [tn] }];

describe('0.506.0 (n° 179) : étiquettes par règles', () => {
  it('un ancien projet : rien à montrer, réglage sûr', () => {
    expect(reglageEtiquettes({})).toEqual({ montrer: true, regles: [], decalages: {}, particulieres: {} });
    const r = regleValide({ style: 'Z', couleur: 'rose', champs: ['inconnu'] });
    expect(r).toMatchObject({ style: 'A', couleur: 'point', champs: ['nom'], visible: true, listes: [] });
  });
  it('les cases vides valent « tous » ; les choix filtrent', () => {
    const tous = regleValide({});
    expect(pointDansRegle(tous, 'L2', tn, {})).toBe(true);
    const chambresEu = regleValide({ types: ['CH'], natures: ['EU'] });
    expect(pointDansRegle(chambresEu, 'L1', ch, infos(ch))).toBe(true);
    expect(pointDansRegle(chambresEu, 'L1', tuy, infos(tuy))).toBe(false);
    expect(pointDansRegle(chambresEu, 'L2', tn, infos(tn))).toBe(false);
    expect(pointDansRegle(regleValide({ listes: ['L2'] }), 'L2', tn, {})).toBe(true);
    expect(pointDansRegle(regleValide({ categories: ['reseau'] }), 'L1', tuy, infos(tuy))).toBe(true);
  });
  it('règle à la main : seulement les points touchés', () => {
    const main = regleValide({ main: true, points: [clePoint('L2', 'P-TN-48')] });
    expect(pointDansRegle(main, 'L2', tn, {})).toBe(true);
    expect(pointDansRegle(main, 'L1', ch, infos(ch))).toBe(false);
  });
  it('lignes écrites selon les champs choisis', () => {
    expect(lignesDuPoint(ch, ['nom', 'libelle', 'altitude', 'chantier', 'remarque'])).toEqual(['P-CH-12', 'Chambre EU', 'Z 412.356', 'Ø800 · Béton', 'fonte']);
    expect(lignesDuPoint(tn, ['nom', 'chantier', 'estNord'])).toEqual(['P-TN-48', 'E 2500020.000  N 1117000.000']);
    expect(lignesDuPoint({ ...ch, chantier: { ...ch.chantier, diametre: undefined, materiau: '', diametreCalcule: 0.8 } }, ['chantier'])).toEqual(['Ø 0.80 m']);
  });
  it('une étiquette par point, la 1re règle gagne ; couleur ; décalage gardé ; règle cachée et interrupteur', () => {
    const reglage = reglageEtiquettes({ etiquettesPoints: { regles: [
      { id: 'a', types: ['CH'], champs: ['nom', 'altitude'], style: 'C' },
      { id: 'b', champs: ['nom'], couleur: 'noir', style: 'B' },
    ], decalages: { 'L1|P-CH-12': [40, 10] } } });
    const e = etiquettesAMontrer(reglage, listes, infos);
    expect(e.map((x) => x.cle)).toEqual(['L1|P-CH-12', 'L1|L-TUY-3-2', 'L2|P-TN-48']);
    expect(e[0]).toMatchObject({ lignes: ['P-CH-12', 'Z 412.356'], style: 'C', couleur: '#997800', dx: 40, dy: 10 });
    expect(e[1]).toMatchObject({ style: 'B', couleur: '#111827', dx: DECALAGE_DEPART[0], dy: DECALAGE_DEPART[1] });
    reglage.regles[1].visible = false;
    expect(etiquettesAMontrer(reglage, listes, infos)).toHaveLength(1);
    expect(etiquettesAMontrer({ ...reglage, montrer: false }, listes, infos)).toEqual([]);
  });
  it('nombre de points et nom proposé', () => {
    const r = regleValide({ types: ['CH'], natures: ['EU'] });
    expect(nombreDePoints(r, listes, infos)).toBe(1);
    expect(nomDeRegle(r, { types: { CH: 'Chambre' } })).toBe('Chambre · EU');
    expect(nomDeRegle(regleValide({}))).toBe('Tous les points');
    expect(nomDeRegle(regleValide({ main: true }))).toBe('Groupe de points');
  });
});

import { creerPdf } from '../src/export/pdf.js';
describe('0.506.0 (n° 179) : étiquettes par règles dans le PDF du plan', () => {
  it('chaque style écrit ses lignes ; le point étiqueté perd son nom habituel', async () => {
    const points = [{ nom: 'P1', est: 2600100, nord: 1200100, altitude: 500 }, { nom: 'P2', est: 2600150, nord: 1200160, altitude: 501 }];
    const cartouche = { affaire: 'x', lieu: '', date: '', dessinePar: '', fichierPoints: '' };
    for (const style of ['A', 'B', 'C']) {
      const etiquettesPoints = [{ cle: 'L|P1', est: 2600100, nord: 1200100, lignes: ['P1', 'Z 500.000'], style, couleur: '#997800', dx: 28, dy: -34 }];
      const { document } = await creerPdf({ stocks: [], resultats: [], points, cartouche, calques: { noms: true }, etiquettesPoints });
      const texte = document.output();
      expect(texte).toContain('(Z 500.000)');
      expect(texte.match(/\(P1\)/g)).toHaveLength(1);
    }
  });
});

describe('0.525.0 (n° 179) : groupes de points, sélection rapide, étiquette réglée à part', () => {
  const ch2 = { ...ch, nom: 'P-CH-13', est: 2500030 };
  const mesListes = [{ id: 'L1', points: [ch, tuy, tn, ch2] }];
  it('« Par type » ramène tous les points du même type et de la même nature', () => {
    expect(pointsDuMemeType(mesListes, infos, 'L1', ch)).toEqual(['L1|P-CH-12', 'L1|P-CH-13']);
    expect(pointsDuMemeType(mesListes, infos, 'L1', tn)).toEqual(['L1|P-TN-48']); // sans type : lui seul
  });
  it('ajouter au groupe ne fait pas de doublon', () => {
    const g = regleValide({ main: true, nom: 'Regards EU', points: ['L1|P-CH-12'] });
    expect(ajouterAuGroupe(g, ['L1|P-CH-12', 'L1|P-CH-13'])).toBe(1);
    expect(g.points).toEqual(['L1|P-CH-12', 'L1|P-CH-13']);
    expect(nomDeRegle(regleValide({ main: true }))).toBe('Groupe de points');
  });
  it('une étiquette cachée ou réécrite, puis remise', () => {
    let r = reglageEtiquettes({ etiquettesPoints: { regles: [{ id: 'a', champs: ['nom', 'altitude'] }] } });
    expect(etiquettesAMontrer(r, mesListes, infos)).toHaveLength(4);
    r = reglerEtiquette(r, 'L1|P-TN-48', { cachee: true });
    r = reglerEtiquette(r, 'L1|P-CH-12', { texte: ' Regard à refaire\nvoir photo ' });
    const vues = etiquettesAMontrer(r, mesListes, infos);
    expect(vues.map((e) => e.cle)).toEqual(['L1|P-CH-12', 'L1|L-TUY-3-2', 'L1|P-CH-13']);
    expect(vues[0].lignes).toEqual(['Regard à refaire', 'voir photo']);
    r = reglerEtiquette(reglerEtiquette(r, 'L1|P-TN-48', null), 'L1|P-CH-12', { texte: '  ' });
    expect(r.particulieres).toEqual({});
    expect(etiquettesAMontrer(r, mesListes, infos)).toHaveLength(4);
  });
});
