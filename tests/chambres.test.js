// 0.517.0 (n° 185) : fiche et liste des chambres, tuyaux, pente.
import { describe, it, expect } from 'vitest';
import { chambresDuLeve, verifierRaccordement, penteDuTrace, pointSurTrace, partSurTrace, dessinDuTuyau, pointsDesPieces, nettoyerTuyaux, tableauDesChambres, csvDesChambres, feDuBout, lirePiece, texteDeLaPiece, morceauDuTrace } from '../src/topo/chambres.js';

const E = 2500000, N = 1117000;
const chambre = (nom, est, nord, tampon, profondeur) => ({ nom, est, nord, altitude: tampon, chantier: { libelle: 'CH', nature: 'EU', forme: 'ronde', mode: 'tampon', profondeur, altitudeLevee: tampon, radier: tampon - profondeur, tampon } });
const raccord = (ouvrage, sens, numero, est, nord, fe, plus = {}) => ({ nom: `${ouvrage}-${sens === 'sortie' ? 'S' : 'A'}${numero}`, est, nord, altitude: fe, chantier: { libelle: 'CH', nature: 'EU', raccord: { ouvrage, sens, numero, ...plus.raccord }, filEau: fe, profondeur: 1, ...plus.chantier } });
// Exemple de la maquette : CH-11 S1 (FE 411.180) → CH-12 A1 (FE 410.860), 17.8 m.
const points = [
  chambre('CH-11', E, N, 412.9, 1.7),
  raccord('CH-11', 'sortie', 1, E + 0.3, N, 411.18, { chantier: { diametre: 250, materiau: 'PVC' } }),
  chambre('CH-12', E + 18.4, N, 412.48, 2.15),
  raccord('CH-12', 'sortie', 1, E + 18.7, N, 410.3),
  raccord('CH-12', 'arrivee', 1, E + 18.1, N, 410.86, { raccord: { principale: true, chute: true } }),
  raccord('CH-12', 'arrivee', 2, E + 18.4, N + 0.3, 410.43),
];
const tuyaux = [{ id: 't1', de: 'CH-11-S1', a: 'CH-12-A1' }];
const estOuvrage = (a) => a === 'CH';

describe('chambresDuLeve', () => {
  const chambres = chambresDuLeve(points, { estOuvrage, tuyaux, photos: [{ point: 'CH-12', nord: true }, { point: 'CH-12-A1' }, { point: 'CH-11' }] });
  it('une chambre avec ses arrivées puis ses sorties', () => {
    expect(chambres.map((c) => c.nom)).toEqual(['CH-11', 'CH-12']);
    const ch = chambres[1];
    expect(ch.raccords.map((r) => r.court)).toEqual(['A1', 'A2', 'S1']);
    expect(ch.tampon).toBe(412.48);
    expect(ch.fe).toBeCloseTo(410.33, 6);
    expect(ch.photos).toBe(2);
    expect(ch.photosNord).toBe(1);
  });
  it('chute : hauteur = FE de l\'arrivée − FE de la chambre ; raccordée à', () => {
    const a1 = chambres[1].raccords[0];
    expect(a1.principale).toBe(true);
    expect(a1.hauteurChute).toBeCloseTo(0.53, 6);
    expect(a1.vers).toEqual({ chambre: 'CH-11', court: 'S1' });
    expect(chambres[1].raccords[1].vers).toBeNull();
    expect(chambres[1].raccords[1].hauteurChute).toBeNull();
  });
  it('tableau et CSV', () => {
    const t = tableauDesChambres(chambres);
    expect(t.lignes).toHaveLength(6);
    expect(t.lignes[2].slice(0, 3)).toEqual(['CH-12', 'CH-12', 'Chambre']);
    expect(t.lignes[3][11]).toBe('0.53');
    expect(t.lignes[3][12]).toBe('CH-11 S1');
    expect(csvDesChambres(chambres).split('\r\n')[0]).toContain('Chambre;Point;Sens');
  });
});

describe('raccorder', () => {
  it('une sortie et une arrivée de deux chambres, dans l\'ordre qu\'on veut', () => {
    expect(verifierRaccordement(points, [], 'CH-12-A2', 'CH-11-S1')).toEqual({ de: 'CH-11-S1', a: 'CH-12-A2' });
    expect(verifierRaccordement(points, [], 'CH-12-A1', 'CH-12-A2').erreur).toMatch(/deux entrées/);
    expect(verifierRaccordement(points, [], 'CH-12-A1', 'CH-12-S1').erreur).toMatch(/même chambre/);
    expect(verifierRaccordement(points, tuyaux, 'CH-11-S1', 'CH-12-A2').erreur).toMatch(/déjà relié/);
    expect(verifierRaccordement(points, [], 'CH-11', 'CH-12-A2').erreur).toMatch(/pas la chambre/);
  });
  it('un tuyau dont un bout a disparu est retiré', () => {
    expect(nettoyerTuyaux(tuyaux, new Set(['CH-11-S1']))).toEqual([]);
    expect(nettoyerTuyaux([{ ...tuyaux[0], par: ['X'] }], new Set(['CH-11-S1', 'CH-12-A1']))[0].par).toEqual([]);
  });
});

describe('pente (calcul validé le 10.12)', () => {
  it('(FE haut − FE bas) / longueur en plan × 100 : exemple de la maquette', () => {
    const r = penteDuTrace([{ est: E, nord: N }, { est: E + 17.8, nord: N }], 411.18, 410.86);
    expect(r.longueur).toBeCloseTo(17.8, 6);
    expect(r.pente).toBe(1.8);
    expect(r.versFin).toBe(true);
    expect(penteDuTrace([{ est: E, nord: N }, { est: E + 10, nord: N }], 410, 410.5).versFin).toBe(false);
    expect(penteDuTrace([{ est: E, nord: N }, { est: E + 10, nord: N }], null, 410.5).pente).toBeNull();
  });
  it('avec une pièce levée en chemin : longueur du tracé', () => {
    const r = penteDuTrace([{ est: E, nord: N }, { est: E + 3, nord: N }, { est: E + 3, nord: N + 4 }], 411, 410.3);
    expect(r.longueur).toBeCloseTo(7, 6);
    expect(r.pente).toBe(10);
  });
  it('point et part sur le tracé', () => {
    const trace = [{ est: E, nord: N }, { est: E + 3, nord: N }, { est: E + 3, nord: N + 4 }];
    const p = pointSurTrace(trace, 5 / 7);
    expect(p.est - E).toBeCloseTo(3, 6);
    expect(p.nord - N).toBeCloseTo(2, 6);
    const part = partSurTrace(trace, { est: E + 3.5, nord: N + 2 });
    expect(part.t).toBeCloseTo(5 / 7, 6);
    expect(part.distance).toBeCloseTo(0.5, 6);
  });
});

describe('dessinDuTuyau', () => {
  const parNom = new Map(points.map((p) => [p.nom, p]));
  it('texte, flèche du FE haut vers le FE bas, pièces posées', () => {
    const d = dessinDuTuyau({ id: 't1', de: 'CH-11-S1', a: 'CH-12-A1', pieces: [{ id: 'p1', type: 'coude', t: 0.5 }] }, parNom);
    expect(d.texte).toBe('Ø250 PVC · 1.7 %'); // 0.537.0 (R38) : 0.32 m sur 18.4 m entre les centres
    expect(d.fleche.angle).toBeCloseTo(0, 6); // vers l'est : de CH-11 (haut) vers CH-12 (bas)
    expect(d.pieces[0].lettre).toBe('C');
    expect(d.pieces[0].est - E).toBeCloseTo(9.2, 6);
  });
  it('0.537.0 (R32) : contre-pente : pente négative, texte « contre-pente », flèche de la sortie vers l\'entrée', () => {
    const d = dessinDuTuyau({ id: 't2', de: 'CH-12-S1', a: 'CH-11-S1' }, parNom);
    expect(d.contrePente).toBe(true);
    expect(d.pente).toBeLessThan(0);
    expect(d.texte).toContain('% contre-pente');
    expect(Math.cos(d.fleche.angle)).toBeLessThan(-0.99); // vers l'ouest : de CH-12 (sortie) vers CH-11
  });
  it('null si un bout manque', () => {
    expect(dessinDuTuyau({ id: 't', de: 'X', a: 'CH-12-A1' }, parNom)).toBeNull();
  });
  it('pièces posées en points calculés (R12)', () => {
    const pts = pointsDesPieces([{ id: 't1', de: 'CH-11-S1', a: 'CH-12-A1', pieces: [{ id: 'p1', type: 'te', t: 0.5 }, { id: 'p2', type: 'te', t: 0.7 }] }], parNom);
    expect(pts.map((x) => x.nom)).toEqual(['CH-11-S1-T1', 'CH-11-S1-T2']);
    expect(pts[0].chantier.piece).toBe(true);
    expect(pts[0].chantier.calcule).toBe(true);
    expect(pts[0].altitude).toBeCloseTo(pts[0].chantier.filEau, 6);
    expect(pts[0].chantier.remarque).toContain('calculé');
  });
});

describe('DXF', () => {
  it('le tuyau raccordé est une ligne 3D aux FE, avec son texte', async () => {
    const { genererDxf } = await import('../src/export/dxf.js');
    const dxf = genererDxf({ points, chantier: { lignes: [], cadres: [], tuyaux: [{ id: 't1', de: 'CH-11-S1', a: 'CH-12-A1', pieces: [{ id: 'p', type: 'y', t: 0.5 }] }] } });
    const texte = typeof dxf === 'string' ? dxf : JSON.stringify(dxf);
    expect(texte).toContain('TUY_EU_LIG');
    expect(texte).toContain('1.7 %');
    expect(texte).toContain('411.18');
  });

  it('0.519.0 (n° 186) : départs de fourreaux : reliés entre eux, sans pente ni flèche', () => {
    const depart = (nom, ouvrage, est) => ({ nom, est, nord: 0, altitude: 412, chantier: { nature: 'Swisscom', raccord: { ouvrage, sens: 'depart', numero: 1, fourreaux: [{ nombre: 6, gaine: '80/92' }] } } });
    const arrivee = { nom: 'CH-2-A1', est: 19, nord: 1, altitude: 410, chantier: { filEau: 410, raccord: { ouvrage: 'CH-2', sens: 'arrivee', numero: 1 } } };
    const points = [depart('CH-1-D1', 'CH-1', 1), depart('CH-2-D1', 'CH-2', 19), arrivee];
    expect(verifierRaccordement(points, [], 'CH-1-D1', 'CH-2-D1')).toEqual({ de: 'CH-1-D1', a: 'CH-2-D1' });
    expect(verifierRaccordement(points, [], 'CH-1-D1', 'CH-2-A1').erreur).toMatch(/départ/);
    expect(verifierRaccordement(points, [{ de: 'CH-1-D1', a: 'CH-2-D1' }], 'CH-1-D1', 'CH-2-D1').erreur).toMatch(/déjà relié/);
    const dessin = dessinDuTuyau({ id: 't', de: 'CH-1-D1', a: 'CH-2-D1' }, new Map(points.map((p) => [p.nom, p])));
    expect(dessin.texte).toBe('6 × Ø80/92');
    expect(dessin.pente).toBeNull();
    expect(dessin.fleche).toBeNull();
  });

  // Deux chambres à 20 m, une grille et un coude levés entre les deux.
  const E0 = 2500000, N0 = 1117000;
  const pt = (nom, est, chantier, altitude = 410) => ({ nom, est: E0 + est, nord: N0, altitude, chantier });
  const reseau = [
    pt('CH-1', 0, { libelle: 'CH', radier: 410 }),
    pt('CH-1-S1', 0, { libelle: 'CH', nature: 'EU', diametre: 250, materiau: 'PVC', filEau: 410, raccord: { ouvrage: 'CH-1', sens: 'sortie', numero: 1 } }, 410),
    pt('CH-2-A1', 20, { libelle: 'CH', nature: 'EU', filEau: 409, raccord: { ouvrage: 'CH-2', sens: 'arrivee', numero: 1 } }, 409),
    pt('P-CO-1', 10, { libelle: 'CO', nature: 'EU', mode: 'fe', filEau: 409.8 }, 409.8),
    pt('P-GRIL-1', 5, { libelle: 'GRIL', radier: 410.6 }, 411.2),
    pt('P-BH-1', 8, { libelle: 'BH', nature: 'ESP' }, 412),
  ];
  const parNom = new Map(reseau.map((p) => [p.nom, p]));
  it('0.520.0 (n° 188) : un bout peut être une grille, une pièce, une borne hydrante…', () => {
    expect(verifierRaccordement(reseau, [], 'P-GRIL-1', 'CH-2-A1')).toEqual({ de: 'P-GRIL-1', a: 'CH-2-A1' });
    expect(verifierRaccordement(reseau, [], 'P-CO-1', 'CH-1-S1')).toEqual({ de: 'CH-1-S1', a: 'P-CO-1' });
    expect(verifierRaccordement(reseau, [], 'P-GRIL-1', 'P-CO-1')).toEqual({ de: 'P-GRIL-1', a: 'P-CO-1' });
    // Un point levé reçoit plusieurs tuyaux (té, Y) ; une arrivée ou une sortie, un seul.
    const poses = [{ id: 'a', de: 'CH-1-S1', a: 'P-CO-1' }];
    expect(verifierRaccordement(reseau, poses, 'P-CO-1', 'CH-2-A1')).toEqual({ de: 'P-CO-1', a: 'CH-2-A1' });
    expect(verifierRaccordement(reseau, poses, 'CH-1-S1', 'P-GRIL-1').erreur).toMatch(/déjà relié/);
    expect(verifierRaccordement(reseau, poses, 'P-CO-1', 'CH-1-S1').erreur).toMatch(/déjà relié/);
    expect(verifierRaccordement(reseau, [], 'CH-1', 'CH-2-A1').erreur).toMatch(/pas la chambre/);
    expect(verifierRaccordement(reseau, [], 'P-CO-1', 'P-CO-1').erreur).toMatch(/même point/);
    expect(feDuBout(parNom.get('P-GRIL-1'))).toBe(410.6);
    expect(feDuBout(parNom.get('P-BH-1'))).toBeNull();
  });
  it('0.520.0 (n° 188) : une pente par tronçon, FE d\'une pièce posée calculé sur le tuyau', () => {
    // Coude levé au milieu (FE 409.800) : 410 → 409.8 sur 10 m = 2.0 %, puis 409.8 → 409 sur 10 m = 8.0 %.
    const d = dessinDuTuyau({ id: 't', de: 'CH-1-S1', a: 'CH-2-A1', par: ['P-CO-1'], pieces: [{ id: 'p', type: 'y', t: 0.25 }] }, parNom);
    expect(d.troncons.map((t) => t.texte)).toEqual(['Ø250 PVC · 2.0 %', '8.0 %']);
    expect(d.troncons.map((t) => t.longueur)).toEqual([10, 10]);
    expect(d.texte).toBe('Ø250 PVC');
    expect(d.fleche).toBeNull();
    // Y posé au quart (5 m) : sur la pente du 1er tronçon, 410 − 0.1 = 409.900.
    expect(d.pieces[0].fe).toBeCloseTo(409.9, 6);
    expect(d.pieces[0].feCalcule).toBe(true);
    // FE tapé pour la pièce posée : elle coupe le tuyau en deux tronçons.
    const e = dessinDuTuyau({ id: 't', de: 'CH-1-S1', a: 'CH-2-A1', pieces: [{ id: 'p', type: 'coude', angle: 45, t: 0.5, fe: 409.9 }] }, parNom);
    expect(e.troncons.map((t) => t.pente)).toEqual([1, 9]);
    expect(e.pieces[0]).toMatchObject({ fe: 409.9, feCalcule: false, texte: 'Coude 45°', lettre: 'C' });
    // Sans pièce : un seul tronçon, comme avant.
    const f = dessinDuTuyau({ id: 't', de: 'CH-1-S1', a: 'CH-2-A1' }, parNom);
    expect(f.texte).toBe('Ø250 PVC · 5.0 %');
    expect(f.troncons).toHaveLength(1);
    expect(f.fleche.angle).toBeCloseTo(0, 6);
  });
  it('0.520.0 (n° 188) : fiche d\'une pièce posée', () => {
    expect(lirePiece({ type: 'reduction', diametre: '200', diametreApres: '160', fe: '409,5', remarque: ' ok ' }).piece).toEqual({ type: 'reduction', diametre: 200, fe: 409.5, diametreApres: 160, remarque: 'ok' });
    expect(texteDeLaPiece({ type: 'reduction', diametre: 200, diametreApres: 160 })).toBe('Réduction Ø200 → 160');
    expect(lirePiece({ type: 'coude', angle: 'x' }).erreur).toMatch(/Angle/);
    expect(lirePiece({}).erreur).toMatch(/choisis/);
    // 0.523.0 (n° 189) : dessus et profondeur facultatifs ; les deux ensemble donnent le FE.
    expect(lirePiece({ type: 'te', dessus: '412,5', profondeur: '1,25' }).piece).toEqual({ type: 'te', dessus: 412.5, profondeur: 1.25, fe: 411.25 });
    expect(lirePiece({ type: 'te', dessus: '412.5' }).piece).toEqual({ type: 'te', dessus: 412.5 });
    expect(lirePiece({ type: 'te', profondeur: '1.25' }).piece).toEqual({ type: 'te', profondeur: 1.25 });
    expect(lirePiece({ type: 'te', dessus: '412.5', profondeur: '1.25', fe: '411.25' }).piece.fe).toBe(411.25);
    expect(lirePiece({ type: 'te', dessus: '412.5', profondeur: '1.25', fe: '411' }).erreur).toMatch(/ne vont pas ensemble/);
    expect(lirePiece({ type: 'te', profondeur: '-1' }).erreur).toMatch(/Profondeur/);
    // Sur le tuyau CH-11 S1 (411.180) → CH-12 A1 (410.860) : dessus seul = profondeur « ≈ » avec le FE calculé.
    const parNom2 = new Map(points.map((pt) => [pt.nom, pt]));
    const [pc] = dessinDuTuyau({ id: 't', de: 'CH-11-S1', a: 'CH-12-A1', pieces: [{ id: 'p', type: 'te', t: 0.5, dessus: 412.52 }] }, parNom2).pieces;
    expect(pc.fe).toBeCloseTo(411.02, 3);
    expect(pc.profondeur).toBeCloseTo(1.5, 3);
    expect(pc.profondeurCalculee).toBe(true);
    const [pd] = dessinDuTuyau({ id: 't', de: 'CH-11-S1', a: 'CH-12-A1', pieces: [{ id: 'p', type: 'te', t: 0.5, fe: 411, dessus: 412.5 }] }, parNom2).pieces;
    expect([pd.profondeur, pd.profondeurCalculee, pd.feCalcule]).toEqual([1.5, false, false]);
    expect(morceauDuTrace([{ est: 0, nord: 0 }, { est: 10, nord: 0 }, { est: 10, nord: 10 }], 0.25, 0.75)).toEqual([{ est: 5, nord: 0 }, { est: 10, nord: 0 }, { est: 10, nord: 5 }]);
  });
});

