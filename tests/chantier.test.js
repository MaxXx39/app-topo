// Tests du Levé chantier (formules reprises du Recollement, validées le 30.10.2026).
import { describe, it, expect } from 'vitest';
import {
  LIBELLES_CHANTIER_DEPART, CATEGORIES_CHANTIER, categorieDuLibelle, couleurDuType, lireAttributsChantier, altitudesDuPoint, cadreDeTroisCoins, texteDuPoint, calqueChantier,
} from '../src/topo/chantier.js';

const lib = (a) => LIBELLES_CHANTIER_DEPART.find((l) => l.abreviation === a);

describe('lireAttributsChantier', () => {
  it('refuse sans nature', () => {
    expect(lireAttributsChantier(lib('T'), { mode: 'fe' }).erreur).toMatch(/nature/);
  });
  it('tuyau levé sur le dessus : le Ø est obligatoire', () => {
    expect(lireAttributsChantier(lib('T'), { nature: 'EU', mode: 'dessus' }).erreur).toMatch(/Ø/);
    expect(lireAttributsChantier(lib('T'), { nature: 'EU', mode: 'dessus', diametre: '300' }).attributs.diametre).toBe(300);
  });
  it('tuyau au fil d\'eau : Ø facultatif', () => {
    const r = lireAttributsChantier(lib('T'), { nature: 'EU', mode: 'fe' });
    expect(r.attributs).toEqual({ libelle: 'T', libelleNom: 'Tuyau', nature: 'EU', mode: 'fe' });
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
    expect(lireAttributsChantier(lib('T'), { nature: 'EU', mode: 'tampon', diametre: 300 }).attributs.mode).toBe('dessus');
  });
  it('bordure sans mode', () => {
    expect(lireAttributsChantier(lib('BD'), { nature: 'Haute' }).attributs.mode).toBeUndefined();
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
    expect(texteDuPoint({ profondeur: 2.4 }, { radier: 429.8 })).toBe('Prof. 2.40 · Radier 429.800');
  });
  it('calque DXF', () => {
    expect(calqueChantier('Cap de vanne', 'Éclairage')).toBe('CHANT_CAP_DE_VANNE_ECLAIRAGE');
    expect(calqueChantier('Tuyau', 'EU')).toBe('CHANT_TUYAU_EU');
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
    expect(lignes[0]).toContain('Fil d\'eau (m);Radier (m)');
    expect(lignes[1]).toContain(';T;;EU;;300;;432.450;432.150;;;PVC;;');
    expect(csvPoints([{ nom: 'P-1', est: 1, nord: 2, altitude: 3 }])).not.toContain('Libellé');
  });
  it('DXF : calque par libellé et nature, texte et ligne', () => {
    const dxf = genererDxf({ points, chantier: { lignes: [{ noms: ['L-T-1-1', 'L-T-1-2'], fermee: false, libelle: 'T', nature: 'EU' }], cadres: [] } });
    expect(dxf).toContain('CHANT_TUYAU_EU');
    expect(dxf).toContain('CHANT_TUYAU_EU_TXT');
    expect(dxf).toContain('Ø300 · FE 432.150');
    expect(dxf).toContain('CHANT_CHAMBRE_EU_TXT');
    expect(dxf).toContain('Prof. 2.40 · Radier 430.700');
  });
  it('PDF : se fabrique avec les colonnes chantier', () => {
    const blob = pdfPoints({ titre: 'LV-Chant 1', points });
    expect(blob.size).toBeGreaterThan(1000);
  });
});

import { couleurDeNature, LIBELLES_CHANTIER_DEPART as DEPART } from '../src/topo/chantier.js';

describe('forme du libellé, couleur de la nature', () => {
  it('couleur de départ, personnalisée ou grise', () => {
    expect(couleurDeNature('EU')).toBe('#dc2626');
    expect(couleurDeNature('EU', { EU: '#112233' })).toBe('#112233');
    expect(couleurDeNature('Inconnue')).toBe('#6b7280');
  });
  it('chaque libellé de départ a une forme et un nom court', () => {
    // « Libre » (0.249.0) est en premier ; les autres ont chacun leur forme.
    // 0.488.0 (n° 158) : TN juste après Libre, les autres nouveaux types (sans nature) à la fin.
    expect(DEPART.map((l) => l.court)).toEqual(['Libre', 'TN', 'Chamb.', 'Gril.', 'Tuyau', 'Cap de v.', 'Born.', 'Cabl.', 'Four.', 'Bord.', 'Talus h.', 'Talus b.', 'Bât.', 'Mur', 'Clôt.', 'Arbre']);
    // Les types avec une nature (réseaux, bordures) ont chacun leur forme.
    const avecNature = DEPART.filter((l) => !l.libre && !l.sansNature);
    expect(new Set(avecNature.map((l) => l.forme)).size).toBe(avecNature.length);
  });
});

describe('levé unique (0.488.0, n° 158) : catégories, point ou ligne, types sans nature', () => {
  it('chaque type de départ a une catégorie connue et un réglage point / ligne', () => {
    const cles = CATEGORIES_CHANTIER.map(([cle]) => cle);
    for (const l of DEPART) {
      expect(cles).toContain(categorieDuLibelle(l));
      expect(typeof l.ligne).toBe('boolean');
    }
    expect(lib('T').ligne).toBe(true);
    expect(lib('CH').ligne).toBe(false);
    expect(categorieDuLibelle(lib('TN'))).toBe('terrain');
    expect(categorieDuLibelle(lib('CH'))).toBe('reseau');
  });
  it('catégorie devinée pour un ancien type sans catégorie', () => {
    expect(categorieDuLibelle({ libre: true })).toBe('divers');
    expect(categorieDuLibelle({ reseau: true })).toBe('reseau');
    expect(categorieDuLibelle({ reseau: false })).toBe('routes');
    expect(categorieDuLibelle({ reseau: false, categorie: 'vegetation' })).toBe('vegetation');
    expect(categorieDuLibelle({ reseau: true, categorie: 'inconnue' })).toBe('reseau');
  });
  it('chaque type de départ a sa couleur propre (0.488.1)', () => {
    for (const l of DEPART) expect(couleurDuType(l)).toMatch(/^#[0-9a-f]{6}$/);
    expect(couleurDuType(lib('TN'))).not.toBe(couleurDuType(lib('ARB')));
    expect(couleurDuType({})).toBe('#6b7280');
  });
  it('un type sans nature (TN) s\'enregistre sans nature', () => {
    const r = lireAttributsChantier(lib('TN'), { remarque: 'herbe' });
    expect(r.erreur).toBeUndefined();
    expect(r.attributs.nature).toBe('');
  });
});

import { DIAMETRES_LISTE, GAINES_LISTE } from '../src/topo/chantier.js';

describe('gaines, nombre et listes de diamètres', () => {
  it('listes demandées le 09.11', () => {
    expect(DIAMETRES_LISTE).toEqual([80, 100, 125, 160, 200, 250, 315, 400, 500, 600, 800, 1000]);
    expect(GAINES_LISTE).toEqual([[80, 92], [100, 112], [120, 132], [148, 163], [195, 214]]);
  });
  it('fourreau levé sur le dessus : gaine obligatoire, Ø extérieur = fil d\'eau', () => {
    const fo = LIBELLES_CHANTIER_DEPART.find((l) => l.abreviation === 'FO');
    expect(lireAttributsChantier(fo, { nature: 'Elec', mode: 'dessus' }).erreur).toMatch(/gaine/);
    const r = lireAttributsChantier(fo, { nature: 'Elec', mode: 'dessus', gaine: '100/112', nombre: '3' });
    expect(r.attributs).toMatchObject({ diametre: 112, diametreInterieur: 100, nombre: 3 });
    expect(altitudesDuPoint(432.5, r.attributs).filEau).toBeCloseTo(432.388, 9);
  });
  it('câble : gaine et nombre facultatifs, texte « Ø112 ×3 »', () => {
    const cb = LIBELLES_CHANTIER_DEPART.find((l) => l.abreviation === 'CB');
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
    const tuyau = { nom: 'P-T-1', altitude: 450.185, chantier: { libelle: 'T', nature: 'EU', mode: 'dessus', diametre: 315, altitudeLevee: 450.5 } };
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
