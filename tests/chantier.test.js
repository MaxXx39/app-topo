// Tests du Levé chantier (formules reprises du Recollement, validées le 30.10.2026).
import { describe, it, expect } from 'vitest';
import {
  LIBELLES_CHANTIER_DEPART, CATEGORIES_CHANTIER, categorieDuLibelle, couleurDuType, lireAttributsChantier, altitudesDuPoint, cadreDeTroisCoins, texteDuPoint, calqueChantier,
} from '../src/topo/chantier.js';

const lib = (a) => LIBELLES_CHANTIER_DEPART.find((l) => l.abreviation === a);

describe('lireAttributsChantier', () => {
  it('refuse sans nature', () => {
    expect(lireAttributsChantier(lib('TUY'), { mode: 'fe' }).erreur).toMatch(/nature/);
  });
  it('tuyau levé sur le dessus : le Ø est obligatoire', () => {
    expect(lireAttributsChantier(lib('TUY'), { nature: 'EU', mode: 'dessus' }).erreur).toMatch(/Ø/);
    expect(lireAttributsChantier(lib('TUY'), { nature: 'EU', mode: 'dessus', diametre: '300' }).attributs.diametre).toBe(300);
  });
  it('tuyau au fil d\'eau : Ø facultatif', () => {
    const r = lireAttributsChantier(lib('TUY'), { nature: 'EU', mode: 'fe' });
    expect(r.attributs).toEqual({ libelle: 'TUY', libelleNom: 'Tuyau', nature: 'EU', mode: 'fe' });
  });
  it('chambre : Ø du tuyau facultatif, profondeur lue avec la virgule, forme gardée', () => {
    const r = lireAttributsChantier(lib('CH'), { nature: 'EU', mode: 'tampon', profondeur: '2,4', forme: 'rect' });
    expect(r.attributs).toMatchObject({ profondeur: 2.4, forme: 'rect', mode: 'tampon' });
    expect(r.attributs.diametre).toBeUndefined();
  });
  it('refuse un nombre mal tapé', () => {
    expect(lireAttributsChantier(lib('CH'), { nature: 'EU', diametre: 'abc' }).erreur).toMatch(/Ø/);
    expect(lireAttributsChantier(lib('CH'), { nature: 'EU', mode: 'tampon', profondeur: '-1' }).erreur).toMatch(/profondeur/);
  });
  it('un mode inconnu revient au premier mode du libellé', () => {
    expect(lireAttributsChantier(lib('TUY'), { nature: 'EU', mode: 'tampon', diametre: 300 }).attributs.mode).toBe('dessus');
  });
  it('bordure : FE proposé, ou arrière (0.511.0)', () => {
    expect(lireAttributsChantier(lib('BORD'), { nature: 'Haute' }).attributs.mode).toBe('fe');
    expect(lireAttributsChantier(lib('BORD'), { nature: 'Bordure bus', mode: 'arriere' }).attributs.mode).toBe('arriere');
  });
});

describe('altitudesDuPoint', () => {
  it('dessus : fil d\'eau = dessus − Ø extérieur', () => {
    const a = altitudesDuPoint(450.5, { mode: 'dessus', diametre: 315 });
    expect(a.altitude).toBeCloseTo(450.185, 9);
    expect(a.altitudeLevee).toBe(450.5);
    expect(a.filEau).toBeCloseTo(450.185, 9);
  });
  it('tampon + profondeur : radier calculé, Z du point = tampon (0.377.0)', () => {
    const a = altitudesDuPoint(433.1, { mode: 'tampon', profondeur: 2.4 });
    expect(a.radier).toBeCloseTo(430.7, 9);
    expect(a.altitude).toBe(433.1);
  });
  it('tampon sans profondeur : altitude levée', () => {
    expect(altitudesDuPoint(433.1, { mode: 'tampon' }).altitude).toBe(433.1);
  });
  it('fil d\'eau levé : c\'est l\'altitude', () => {
    expect(altitudesDuPoint(432.15, { mode: 'fe' }).filEau).toBe(432.15);
  });
  it('sans altitude : rien inventé', () => {
    expect(altitudesDuPoint(null, { mode: 'dessus', diametre: 300 }).altitude).toBeNull();
  });
});

describe('cadreDeTroisCoins', () => {
  it('rectangle 1.2 × 0.8 tourné de 30°', () => {
    const a = (deg) => (deg * Math.PI) / 180;
    const o = { est: 100, nord: 200, altitude: 433 };
    const u = { est: Math.sin(a(30)) * 1.2, nord: Math.cos(a(30)) * 1.2 };
    const v = { est: Math.cos(a(30)) * 0.8, nord: -Math.sin(a(30)) * 0.8 };
    const pts = [{ ...o, est: o.est + u.est, nord: o.nord + u.nord }, o, { ...o, est: o.est + v.est, nord: o.nord + v.nord }];
    const c = cadreDeTroisCoins(pts);
    expect(c.longueur).toBeCloseTo(1.2, 6);
    expect(c.largeur).toBeCloseTo(0.8, 6);
    expect(c.direction).toBeCloseTo(30, 4);
    expect(c.ecartAngleDroit).toBeLessThan(1e-6);
    expect(c.tampon).toBeCloseTo(433, 9);
  });
  it('refuse deux coins au même endroit', () => {
    const p = { est: 1, nord: 1, altitude: 1 };
    expect(() => cadreDeTroisCoins([p, p, { est: 2, nord: 1, altitude: 1 }])).toThrow();
  });
});

describe('textes et calques', () => {
  it('texte du point', () => {
    expect(texteDuPoint({ diametre: 300 }, { filEau: 432.15 })).toBe('Ø300 · FE 432.150');
    expect(texteDuPoint({ profondeur: 2.4 }, { radier: 429.8 })).toBe('Prof. 2.40 · FE 429.800');
  });
  it('calque DXF', () => {
    expect(calqueChantier('CAP', 'Éclairage')).toBe('CAP_ECLAIRAGE_PTS');
    expect(calqueChantier('TUY', 'EU', 'LIG')).toBe('TUY_EU_LIG');
    expect(calqueChantier('GRIL', '', 'TXT')).toBe('GRIL_TXT');
  });
});

import { csvPoints, avecChantier } from '../src/export/points.js';
import { genererDxf } from '../src/export/dxf.js';
import { pdfPoints } from '../src/export/pdf-points.js';

describe('export du Levé chantier', () => {
  const points = [
    { nom: 'L-T-1-1', est: 100, nord: 200, altitude: 432.15, chantier: { libelle: 'T', nature: 'EU', mode: 'dessus', diametre: 300, altitudeLevee: 432.45, filEau: 432.15, materiau: 'PVC' } },
    { nom: 'L-T-1-2', est: 105, nord: 201, altitude: 432.1, chantier: { libelle: 'T', nature: 'EU', mode: 'dessus', diametre: 300, altitudeLevee: 432.4, filEau: 432.1, materiau: 'PVC' } },
    { nom: 'P-CH-1', est: 110, nord: 202, altitude: 430.7, chantier: { libelle: 'CH', nature: 'EU', mode: 'tampon', forme: 'ronde', profondeur: 2.4, altitudeLevee: 433.1, radier: 430.7 } },
  ];
  it('CSV : colonnes d\'attributs seulement s\'il y a des points chantier', () => {
    expect(avecChantier(points)).toBe(true);
    const lignes = csvPoints(points).trim().split('\r\n');
    expect(lignes[0]).toContain('FE (m);FE chambre (m)');
    expect(lignes[1]).toContain(';T;;EU;;300;;432.450;432.150;;;PVC;;');
    expect(csvPoints([{ nom: 'P-1', est: 1, nord: 2, altitude: 3 }])).not.toContain('Libellé');
  });
  it('DXF : calque par libellé et nature, texte et ligne', () => {
    const dxf = genererDxf({ points, chantier: { lignes: [{ noms: ['L-T-1-1', 'L-T-1-2'], fermee: false, libelle: 'T', nature: 'EU' }], cadres: [] } });
    expect(dxf).toContain('T_EU_PTS');
    expect(dxf).toContain('T_EU_LIG');
    expect(dxf).toContain('T_EU_TXT');
    expect(dxf).toContain('Ø300 · FE 432.150');
    expect(dxf).toContain('CH_EU_TXT');
    // R6 : un point du levé chantier n'est écrit qu'une fois (sur le calque de son type).
    expect(dxf.split('\r\n').filter((l) => l === 'POINT')).toHaveLength(3);
    expect(dxf).toContain('Prof. 2.40 · FE 430.700');
  });
  it('PDF : se fabrique avec les colonnes chantier', () => {
    const blob = pdfPoints({ titre: 'LV-Chant 1', points });
    expect(blob.size).toBeGreaterThan(1000);
  });
});

import { couleurDeNature, LIBELLES_CHANTIER_DEPART as DEPART } from '../src/topo/chantier.js';

describe('forme du libellé, couleur de la nature', () => {
  it('couleur de départ, personnalisée ou grise', () => {
    expect(couleurDeNature('EU')).toBe('#997800'); // 0.497.0 : couleurs de la fiche du 10.12
    expect(couleurDeNature('EU', { EU: '#112233' })).toBe('#112233');
    expect(couleurDeNature('Inconnue')).toBe('#6b7280');
  });
  it('chaque libellé de départ a une forme et un nom court', () => {
    // « Libre » (0.249.0) est en premier ; les autres ont chacun leur forme.
    // 0.497.0 (n° 168) : la liste de la fiche des types du 10.12, dans son ordre.
    expect(DEPART.map((l) => l.abreviation)).toEqual(['LIB', 'TN', 'TH', 'TB', 'CH', 'GRIL', 'TUY', 'TE', 'Y', 'CO', 'RED', 'CAP', 'BH', 'FOUR', 'CAB', 'CANGRI', 'BORD', 'CANI', 'PAV', 'BAT', 'MUR', 'CLOT', 'PORT', 'ARB', 'HAIE', 'BORNE', 'REF']);
    expect(DEPART.every((l) => l.court && l.nom)).toBe(true);
    // Grille : sans nature (couleur du type) ; chambre : avec nature ; bordure : largeur ; cap de vanne : profondeur notée.
    const de = (a) => DEPART.find((l) => l.abreviation === a);
    expect(de('GRIL')).toMatchObject({ sansNature: true, ouvrage: true, forme: 'grille' });
    expect(de('CH')).toMatchObject({ reseau: true, ouvrage: true });
    expect(de('BORD').champs).toContain('largeur');
    expect(lireAttributsChantier(de('BORD'), { nature: 'Haute', largeur: ' 15 cm ' }).attributs.largeur).toBe('15 cm');
    expect(lireAttributsChantier(de('CAP'), { nature: 'EU', profondeur: '1,2' }).attributs.profondeur).toBe(1.2);
    // Ø de gaine tapé : « 80/92 » ou un seul nombre (Ø extérieur).
    expect(lireAttributsChantier(de('CAB'), { nature: 'Elec', gaine: '92' }).attributs).toMatchObject({ diametre: 92 });
    expect(lireAttributsChantier(de('CAB'), { nature: 'Elec', gaine: '80 / 92' }).attributs).toMatchObject({ diametre: 92, diametreInterieur: 80 });
  });
});

import { DIAMETRES_LISTE, DIAMETRES_LEVER, GAINES_LISTE } from '../src/topo/chantier.js';

describe('gaines, nombre et listes de diamètres', () => {
  it('listes demandées le 09.11', () => {
    expect(DIAMETRES_LISTE).toEqual([80, 100, 125, 160, 200, 250, 315, 400, 500, 600, 800, 1000]);
    expect(DIAMETRES_LEVER).toEqual([80, 100, 125, 160, 200, 250, 300, 315, 400, 500, 600, 800, 1000]); // 0.536.0 : + liste de Réseaux (R36)
    expect(GAINES_LISTE).toEqual([[80, 92], [100, 112], [120, 132], [148, 163], [195, 214]]);
  });
  it('fourreau levé sur le dessus : gaine obligatoire, Ø extérieur = fil d\'eau', () => {
    const fo = LIBELLES_CHANTIER_DEPART.find((l) => l.abreviation === 'FOUR');
    expect(lireAttributsChantier(fo, { nature: 'Elec', mode: 'dessus' }).erreur).toMatch(/gaine/);
    const r = lireAttributsChantier(fo, { nature: 'Elec', mode: 'dessus', gaine: '100/112', nombre: '3' });
    expect(r.attributs).toMatchObject({ diametre: 112, diametreInterieur: 100, nombre: 3 });
    expect(altitudesDuPoint(432.5, r.attributs).filEau).toBeCloseTo(432.388, 9);
  });
  it('câble : gaine et nombre facultatifs, texte « Ø112 ×3 »', () => {
    const cb = LIBELLES_CHANTIER_DEPART.find((l) => l.abreviation === 'CAB');
    const r = lireAttributsChantier(cb, { nature: 'Swisscom', gaine: '120/132', nombre: 2 });
    expect(texteDuPoint(r.attributs, {})).toBe('Ø132 ×2');
    expect(lireAttributsChantier(cb, { nature: 'Swisscom' }).attributs.diametre).toBeUndefined();
  });
});

describe('libellé « Libre » (0.249.0)', () => {
  it('est le premier libellé de départ, sans nature ni attribut sauf la remarque', async () => {
    const { LIBELLES_CHANTIER_DEPART, lireAttributsChantier } = await import('../src/topo/chantier.js');
    const libre = LIBELLES_CHANTIER_DEPART[0];
    expect(libre.libre).toBe(true);
    expect(libre.champs).toEqual(['remarque']);
    const r = lireAttributsChantier(libre, { nature: 'EU', diametre: '200', remarque: ' regard à vérifier ' });
    expect(r.erreur).toBeUndefined();
    expect(r.attributs).toEqual({ libelle: 'LIB', libelleNom: 'Libre', nature: '', remarque: 'regard à vérifier' });
  });
});

describe('0.377.0 : modifier un point après coup', async () => {
  const { modifierPoint, LIBELLES_CHANTIER_DEPART } = await import('../src/topo/chantier.js');
  const libelleDe = (a) => LIBELLES_CHANTIER_DEPART.find((l) => l.abreviation === a);
  const chambre = { nom: 'P-CH-1', est: 1, nord: 2, altitude: 433.1, chantier: { libelle: 'CH', nature: 'EU', mode: 'tampon', forme: 'ronde', altitudeLevee: 433.1, radier: null, filEau: null } };
  it('profondeur ajoutée : radier recalculé, Z = tampon', () => {
    const r = modifierPoint(chambre, { altitude: '433.100', profondeur: '2.4' }, libelleDe);
    expect(r.point.chantier.radier).toBeCloseTo(430.7, 6);
    expect(r.point.altitude).toBe(433.1);
  });
  it('tuyau : le Ø change le fil d\'eau', () => {
    const tuyau = { nom: 'P-T-1', altitude: 450.185, chantier: { libelle: 'TUY', nature: 'EU', mode: 'dessus', diametre: 315, altitudeLevee: 450.5 } };
    const r = modifierPoint(tuyau, { altitude: '450.5', diametre: '200' }, libelleDe);
    expect(r.point.chantier.filEau).toBeCloseTo(450.3, 6);
  });
  it('altitude illisible refusée ; point simple : seule l\'altitude change', () => {
    expect(modifierPoint(chambre, { altitude: 'abc' }, libelleDe).erreur).toMatch(/altitude/);
    expect(modifierPoint({ nom: 'P1', altitude: 1 }, { altitude: '2' }).point.altitude).toBe(2);
  });
});

describe('nom complet du type (0.492.0, n° 162)', () => {
  it('fiche du point : « T · Tuyau » ; point levé avant la 0.492.0 : nom lu dans la bibliothèque', async () => {
    const { lignesFichePoint } = await import('../src/plan/fiche-point.js');
    const { nommerTypesAvec } = await import('../src/export/points.js');
    const nouveau = { nom: 'P-1', est: 1, nord: 2, altitude: 3, chantier: { libelle: 'T', libelleNom: 'Tuyau', nature: 'EU' } };
    expect(lignesFichePoint(nouveau)).toContainEqual(['Libellé', 'T · Tuyau']);
    expect(lignesFichePoint(nouveau).some(([t]) => t === 'Type')).toBe(false);
    nommerTypesAvec((ab) => (ab === 'CH' ? 'Chambre' : undefined));
    const ancien = { nom: 'P-2', est: 1, nord: 2, altitude: 3, chantier: { libelle: 'CH', nature: 'EU' } };
    expect(lignesFichePoint(ancien)).toContainEqual(['Libellé', 'CH · Chambre']);
    nommerTypesAvec(() => undefined);
    expect(lignesFichePoint(ancien)).toContainEqual(['Libellé', 'CH']);
  });
});

describe('nouveau type (0.493.0, n° 161)', () => {
  it('abréviation proposée depuis le nom, avec un chiffre si elle est prise', async () => {
    const { abreviationDuNom } = await import('../src/topo/chantier.js');
    expect(abreviationDuNom('Talus')).toBe('TA');
    expect(abreviationDuNom('Regard eau claire')).toBe('REC');
    expect(abreviationDuNom('Écluse')).toBe('EC');
    expect(abreviationDuNom('Talus', ['TA', 'ta2'])).toBe('TA3');
    expect(abreviationDuNom('  ')).toBe('');
  });
  it('rien de coché = point normal sans nature ; cases cochées = nature, forme, tampon / FE, champs', async () => {
    const { creerTypeChantier } = await import('../src/topo/chantier.js');
    const vide = creerTypeChantier({ nom: 'Talus', categorie: 'terrain', ligne: true }).type;
    expect(vide).toMatchObject({ abreviation: 'TA', nom: 'Talus', categorie: 'terrain', ligne: true, sansNature: true, ouvrage: false, modes: [], champs: [] });
    const chambre = creerTypeChantier({ nom: 'Regard', categorie: 'reseau', cases: ['nature', 'forme', 'leveSur', 'diametre', 'profondeur', 'remarque'] }).type;
    expect(chambre).toMatchObject({ reseau: true, ouvrage: true, modes: ['tampon', 'fe'], champs: ['diametre', 'profondeur', 'remarque'], ligne: false });
    expect(chambre.sansNature).toBeUndefined();
    expect(creerTypeChantier({ nom: '' }).erreur).toMatch(/nom/);
    expect(creerTypeChantier({ nom: 'Chambre', abreviation: 'ch' }, ['CH']).erreur).toMatch(/déjà prise/);
    expect(creerTypeChantier({ nom: 'X', categorie: 'inconnue' }).type.categorie).toBe('divers');
  });
});

describe('0.499.0 (n° 172) : listes par catégorie, modifier un type', async () => {
  const { LIBELLES_CHANTIER_DEPART, listesDuType, listesDeCategorie, modifierTypeChantier, creerTypeChantier } = await import('../src/topo/chantier.js');
  const de = (a) => LIBELLES_CHANTIER_DEPART.find((l) => l.abreviation === a);
  it('ce que chaque type demande', () => {
    expect(listesDuType(de('CH'))).toEqual(['nature', 'forme', 'leveSur', 'diametre', 'profondeur', 'arrivees', 'remarque']);
    expect(listesDuType(de('GRIL'))).toEqual(['forme', 'leveSur', 'diametre', 'profondeur', 'arrivees', 'perso:Nature grille', 'remarque']); // 0.537.0 (R23)
    expect(listesDuType(de('BORD'))).toEqual(['nature', 'leveSur', 'largeur', 'remarque']);
    expect(listesDuType(de('PAV'))).toEqual(['largeur', 'remarque']);
    expect(listesDuType(de('REF'))).toEqual([]);
  });
  it('un type ne voit que les listes de sa catégorie', () => {
    expect(listesDeCategorie('routes')).toEqual(['nature', 'leveSur', 'largeur', 'remarque']);
    const mur = creerTypeChantier({ nom: 'Muret', categorie: 'batiments', cases: ['nature', 'diametre', 'remarque'] }).type;
    expect(mur).toMatchObject({ sansNature: true, reseau: false, champs: ['remarque'] });
    const bord = creerTypeChantier({ nom: 'Pavé', categorie: 'routes', cases: ['nature', 'largeur'] }).type;
    expect(bord.sansNature).toBeUndefined();
    expect(bord).toMatchObject({ reseau: false, champs: ['largeur'] });
  });
  it('modifier : nom, point / ligne, listes, « Levé sur », couleur ; l\'abréviation reste', () => {
    const r = modifierTypeChantier(de('CAP'), { nom: 'Vanne', ligne: false, cases: ['nature', 'leveSur', 'profondeur'], modes: ['fe', 'dessus'], forme: 'losange', couleur: '#123456' });
    expect(r.type).toMatchObject({ abreviation: 'CAP', nom: 'Vanne', court: 'Vanne', reseau: true, modes: ['dessus', 'fe'], champs: ['profondeur'], forme: 'losange', couleur: '#123456' });
    expect(modifierTypeChantier(de('CH'), { nom: 'Chambre', cases: ['remarque'] }).type).toMatchObject({ sansNature: true, reseau: false, ouvrage: false, modes: [], court: 'Chamb.' });
    expect(modifierTypeChantier(de('CH'), { nom: ' ', cases: [] }).erreur).toMatch(/nom/);
    expect(modifierTypeChantier(de('CH'), { nom: 'Chambre', cases: ['leveSur'], modes: [] }).erreur).toMatch(/lève/);
  });
});

describe('0.500.0 (n° 173) : arbre levé par 2 ou 3 points', async () => {
  const { centreDesPoints, pointsDuTypeLeve, lireAttributsChantier, LIBELLES_CHANTIER_DEPART } = await import('../src/topo/chantier.js');
  const E = 2500000, N = 1117000;
  it('2 points : le milieu, altitude moyenne', () => {
    const c = centreDesPoints([{ est: E, nord: N, altitude: 400 }, { est: E + 0.4, nord: N + 0.2, altitude: 400.1 }]);
    expect(c.est).toBeCloseTo(E + 0.2, 6);
    expect(c.nord).toBeCloseTo(N + 0.1, 6);
    expect(c.altitude).toBeCloseTo(400.05, 6);
    // 0.504.0 (n° 174, validé) : 2 points pris face à face : Ø = leur distance.
    expect(c.diametre).toBeCloseTo(Math.hypot(0.4, 0.2), 6);
  });
  it('0.504.0 (n° 174) : un ouvrage rond garde « Levé par » 2 ou 3 points et le Ø calculé ; carré : rien', () => {
    const chambre = { abreviation: 'CH', nom: 'Chambre', ouvrage: true, sansNature: true, modes: [], champs: [] };
    expect(lireAttributsChantier(chambre, { typeLeve: '3points', diametreCalcule: 0.8 }).attributs).toMatchObject({ forme: 'ronde', typeLeve: '3points', diametreCalcule: 0.8 });
    expect(lireAttributsChantier(chambre, { typeLeve: 'remarque' }).attributs.typeLeve).toBeUndefined();
    expect(lireAttributsChantier(chambre, { forme: 'rect', typeLeve: '2points' }).attributs.typeLeve).toBeUndefined();
  });
  it('3 points : le centre du cercle qui passe par les trois, et son diamètre', () => {
    // Trois points sur un cercle de rayon 0,30 m autour de (E + 5, N + 7).
    const sur = (angle, altitude) => ({ est: E + 5 + 0.3 * Math.cos(angle), nord: N + 7 + 0.3 * Math.sin(angle), altitude });
    const c = centreDesPoints([sur(0.2, 401), sur(2.1, 401.03), sur(4.4, 400.97)]);
    expect(c.est).toBeCloseTo(E + 5, 4);
    expect(c.nord).toBeCloseTo(N + 7, 4);
    expect(c.diametre).toBeCloseTo(0.6, 4);
    expect(c.altitude).toBeCloseTo(401, 6);
  });
  it('calcul impossible : dit pourquoi', () => {
    expect(() => centreDesPoints([{ est: E, nord: N }, { est: E + 1, nord: N }, { est: E + 2, nord: N }])).toThrow(/alignés/);
    expect(() => centreDesPoints([{ est: E, nord: N }, { est: E, nord: N }])).toThrow(/même endroit/);
    expect(centreDesPoints([{ est: E, nord: N }, { est: E + 1, nord: N }]).altitude).toBeNull();
  });
  it('l\'arbre demande le « Type levé » (centre par défaut)', () => {
    const arbre = LIBELLES_CHANTIER_DEPART.find((l) => l.abreviation === 'ARB');
    expect(arbre).toMatchObject({ forme: 'arbre', champs: ['typeLeve', 'remarque'] });
    expect(lireAttributsChantier(arbre, {}).attributs.typeLeve).toBe('centre');
    expect(lireAttributsChantier(arbre, { typeLeve: '3points', diametreTronc: 0.6 }).attributs).toMatchObject({ typeLeve: '3points', diametreTronc: 0.6 });
    expect([pointsDuTypeLeve('centre'), pointsDuTypeLeve('2points'), pointsDuTypeLeve('3points'), pointsDuTypeLeve('remarque')]).toEqual([1, 2, 3, 1]);
  });
});

describe('0.522.0 (n° 158, réponse C) : nature du réseau devant le type dans le nom', () => {
  it('réseau : « EU-CH » ; bordure, terrain, grille sans nature : abréviation seule', async () => {
    const { libellePourNom } = await import('../src/topo/chantier.js');
    const { lireNomLeve, debutDeNom } = await import('../src/topo/leve-direct.js');
    expect(libellePourNom(lib('CH'), 'EU')).toBe('EU-CH');
    expect(libellePourNom(lib('TUY'), 'Eau - potable')).toBe('Eaupotable-TUY');
    expect(libellePourNom(lib('BORD'), 'Haute')).toBe('BORD');
    expect(libellePourNom(lib('GRIL'), 'EU')).toBe('GRIL');
    expect(libellePourNom(lib('CH'), '')).toBe('CH');
    expect(debutDeNom('P', 'EU-CH')).toBe('P-EU-CH-');
    // Les noms se relisent toujours (numéro de ligne, libellé).
    expect(lireNomLeve('L-EU-TUY-2-3')).toEqual({ type: 'L', libelle: 'EU-TUY', element: 2, numero: 3 });
    expect(lireNomLeve('P-EU-CH-4')).toEqual({ type: 'P', libelle: 'EU-CH', element: null, numero: 4 });
    expect(lireNomLeve('L-HT-1-3')).toEqual({ type: 'L', libelle: 'HT', element: 1, numero: 3 });
    expect(lireNomLeve('L-1-3')).toEqual({ type: 'L', libelle: '', element: 1, numero: 3 });
    expect(lireNomLeve('P-5')).toEqual({ type: 'P', libelle: '', element: null, numero: 5 });
  });
});

describe('type de levé proposé (0.533.0, n° 199)', () => {
  it('« Voir remarque » n\'est plus proposé, mais un ancien point le garde', async () => {
    const { TYPES_LEVE_CHOIX, TYPES_LEVE } = await import('../src/topo/chantier.js');
    expect(TYPES_LEVE_CHOIX.map(([cle]) => cle)).toEqual(['centre', '2points', '3points']);
    expect(TYPES_LEVE.some(([cle]) => cle === 'remarque')).toBe(true);
  });
});

import { naturesDuType, GAINES_TEXTE, LIBELLES_CHANTIER_DEPART as DEPART_536 } from '../src/topo/chantier.js';
describe('0.536.0 (n° 201) : natures par type et gaines', () => {
  const toutes = { reseau: ['EU', 'EC', 'ESP', 'Gaz', 'Autre'], bordure: ['Haute', 'Basse'] };
  const type = (a) => DEPART_536.find((l) => l.abreviation === a);
  it('borne hydrante et cap de vanne : leurs natures (R5)', () => {
    expect(naturesDuType(type('BH'), toutes)).toEqual(['ESP', 'Autre']);
    expect(naturesDuType(type('CAP'), toutes)).toEqual(['ESP', 'Gaz', 'Autre']);
  });
  it('les autres types : toute la liste ; sans nature : rien', () => {
    expect(naturesDuType(type('CH'), toutes)).toEqual(toutes.reseau);
    expect(naturesDuType(type('BORD'), toutes)).toEqual(toutes.bordure);
    expect(naturesDuType(type('TN'), toutes)).toEqual([]);
  });
  it('gaines en texte (R37)', () => {
    expect(GAINES_TEXTE).toEqual(['80/92', '100/112', '120/132', '148/163', '195/214']);
  });
});

import { natureFixeDuType } from '../src/topo/chantier.js';
describe('0.537.0 (n° 201 R23) : grille toujours EC', () => {
  const gril = DEPART_536.find((l) => l.abreviation === 'GRIL');
  it('la grille prend la nature EC sans la choisir', () => {
    expect(natureFixeDuType(gril)).toBe('EC');
    expect(lireAttributsChantier(gril, { mode: 'tampon', autres: { 'Nature grille': 'Avaloir' } }).attributs).toMatchObject({ nature: 'EC', autres: { 'Nature grille': 'Avaloir' } });
  });
});

import { altitudesDuPoint as alt539, lireAttributsChantier as lire539, corrigerBordureAncienne, coteDuPoint, LIBELLES_CHANTIER_DEPART as DEPART_539 } from '../src/topo/chantier.js';
describe('bordure : une seule altitude (0.539.0, n° 203)', () => {
  const bord = DEPART_539.find((l) => l.abreviation === 'BORD');
  it('FE / Arrière = côté levé, pas de fil d\'eau', () => {
    const { attributs } = lire539(bord, { nature: 'Haute', mode: 'fe' });
    expect(attributs.sansFe).toBe(true);
    expect(alt539(412.85, attributs)).toEqual({ altitude: 412.85, altitudeLevee: 412.85, filEau: null, radier: null, tampon: null });
    expect(coteDuPoint(attributs)).toBe('FE');
    expect(coteDuPoint({ ...attributs, mode: 'arriere' })).toBe('Arrière');
  });
  it('les bordures d\'avant perdent leur FE', () => {
    const c = { libelle: 'BORD', mode: 'fe', filEau: 412.85 };
    expect(corrigerBordureAncienne(c)).toBe(true);
    expect(c.filEau).toBeUndefined();
    expect(corrigerBordureAncienne({ libelle: 'CH', mode: 'fe', filEau: 1 })).toBe(false);
  });
});
