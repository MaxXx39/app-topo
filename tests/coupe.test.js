// Tests des coupes (profils le long d'une ligne).
import { describe, it, expect } from 'vitest';
import { profilSurface, longueurCoupe, cotesLongueur, cotesAltitude, decalerProfil, pointsPresDeCoupe, nomCoupeSuivant, sensDuRegard, croisementsAvecLignes, lignesDeProfondeur, mesureDansCoupe } from '../src/topo/coupe.js';
import { pt, pointsDeReference, volumeDeReference, STOCKS_REFERENCE } from './outils.js';

// Carré de 10 m × 10 m en 2 triangles, en pente : altitude = 100 + Est local (1 m par m).
const coins = [pt('1', 0, 0, 100), pt('2', 10, 0, 110), pt('3', 10, 10, 110), pt('4', 0, 10, 100)];
const carre = [
  [coins[0], coins[1], coins[2]],
  [coins[0], coins[2], coins[3]],
];

describe('profilSurface', () => {
  it('traverse le carré d\'ouest en est : une seule ligne de 100 à 110 m', () => {
    const lignes = profilSurface(carre, { est: 0, nord: 5 }, { est: 10, nord: 5 });
    expect(lignes).toHaveLength(1);
    const ligne = lignes[0];
    expect(ligne[0]).toEqual({ distance: 0, altitude: 100 });
    expect(ligne.at(-1).distance).toBeCloseTo(10, 9);
    expect(ligne.at(-1).altitude).toBeCloseTo(110, 9);
    // Au milieu (passage d'un triangle à l'autre) : 105 m.
    const milieu = ligne.find((p) => Math.abs(p.distance - 5) < 1e-9);
    expect(milieu.altitude).toBeCloseTo(105, 9);
  });

  it('commence hors de la surface : le profil démarre où la surface commence', () => {
    const lignes = profilSurface(carre, { est: -5, nord: 5 }, { est: 5, nord: 5 });
    expect(lignes).toHaveLength(1);
    expect(lignes[0][0].distance).toBeCloseTo(5, 9);
    expect(lignes[0][0].altitude).toBeCloseTo(100, 9);
    expect(lignes[0].at(-1).distance).toBeCloseTo(10, 9);
    expect(lignes[0].at(-1).altitude).toBeCloseTo(105, 9);
  });

  it('ne traverse pas la surface : aucun profil', () => {
    expect(profilSurface(carre, { est: 20, nord: 0 }, { est: 30, nord: 10 })).toEqual([]);
  });

  it('surface avec un trou entre deux parties : deux lignes séparées', () => {
    const decale = carre.map((t) => t.map((p) => ({ ...p, est: p.est + 20 })));
    const lignes = profilSurface([...carre, ...decale], { est: 0, nord: 5 }, { est: 30, nord: 5 });
    expect(lignes).toHaveLength(2);
    expect(lignes[1][0].distance).toBeCloseTo(20, 9);
  });

  it('stock 2 de référence : profil continu, entre les altitudes du levé', () => {
    const points = pointsDeReference();
    const resultat = volumeDeReference(STOCKS_REFERENCE[1], points);
    const parNom = new Map(points.map((p) => [p.nom, p]));
    // Coupe de b100 à b108 (deux points du pied, de part et d'autre du stock).
    const debut = parNom.get('b100');
    const fin = parNom.get('b108');
    const lignes = profilSurface(resultat.trianglesDessus, debut, fin);
    expect(lignes.length).toBeGreaterThanOrEqual(1);
    const altitudes = lignes.flat().map((p) => p.altitude);
    const toutes = resultat.trianglesDessus.flat().map((p) => p.altitude);
    expect(Math.min(...altitudes)).toBeGreaterThanOrEqual(Math.min(...toutes) - 1e-6);
    expect(Math.max(...altitudes)).toBeLessThanOrEqual(Math.max(...toutes) + 1e-6);
    expect(lignes.at(-1).at(-1).distance).toBeLessThanOrEqual(longueurCoupe(debut, fin) + 1e-6);
  });
});

describe('cotes', () => {
  it('longueur divisée en 5', () => {
    expect(cotesLongueur(50)).toEqual([0, 10, 20, 30, 40, 50]);
  });

  it('point bas, point haut et 3 altitudes entre les deux', () => {
    expect(cotesAltitude(420, 428)).toEqual([420, 422, 424, 426, 428]);
  });
});

describe('preparerDessinCoupe', async () => {
  const { preparerDessinCoupe, texteEchellesCoupe } = await import('../src/coupes/dessin.js');
  const coupe = { nom: 'A', debut: { est: 0, nord: 5 }, fin: { est: 10, nord: 5 }, exageration: 1 };
  const profils = [{ nom: 'Pente', nature: 'terrain', lignes: profilSurface(carre, coupe.debut, coupe.fin) }];

  it('choisit l\'échelle la plus détaillée où la coupe tient en longueur et en hauteur', () => {
    // 10 m de long et 10 m de haut dans 150 × 46 mm : 1:250 (40 mm de haut) ; dans 150 × 116 mm : 1:100.
    expect(preparerDessinCoupe(coupe, profils, 171, 60).echelle).toBe(250);
    const dessin = preparerDessinCoupe(coupe, profils, 171, 130);
    expect(dessin.echelle).toBe(100);
    expect(dessin.titre).toBe('Coupe A – A\'');
    expect(texteEchellesCoupe(dessin)).toBe('Longueurs 1:100 · hauteurs 1:100');
    // 6 cotes de longueur (tous les 2 m), 5 cotes d'altitude (100 à 110 m)
    expect(dessin.cotesX.map((c) => c.texte)).toEqual(['0.000', '2.000', '4.000', '6.000', '8.000', '10.000']);
    expect(dessin.cotesY.map((c) => c.texte)).toEqual(['100.000', '102.500', '105.000', '107.500', '110.000']);
    // Le profil reste dans le cadre
    for (const p of dessin.courbes[0].lignes.flat()) {
      expect(p.x).toBeGreaterThanOrEqual(dessin.cadre.x - 1e-9);
      expect(p.x).toBeLessThanOrEqual(dessin.cadre.x + dessin.cadre.largeur + 1e-9);
      expect(p.y).toBeGreaterThanOrEqual(dessin.cadre.y - 1e-9);
      expect(p.y).toBeLessThanOrEqual(dessin.cadre.y + dessin.cadre.hauteur + 1e-9);
    }
  });

  it('hauteurs ×2 : échelle des hauteurs deux fois plus grande', () => {
    const dessin = preparerDessinCoupe({ ...coupe, exageration: 2 }, profils, 171, 60);
    expect(dessin.echelleHauteurs).toBe(dessin.echelle / 2);
    expect(texteEchellesCoupe(dessin)).toContain('(×2)');
  });

  it('aucune surface traversée : rien à dessiner', () => {
    expect(preparerDessinCoupe(coupe, [{ nom: 'x', nature: 'stock', lignes: [] }], 171, 60)).toBeNull();
  });

  it('0.368.0 : points proches dessinés, même sans surface ; hauteurs ×5', () => {
    const points = [{ nom: 'P1', distance: 5, altitude: 103 }, { nom: 'P2', distance: 8, altitude: 108, posee: true }];
    const dessin = preparerDessinCoupe({ ...coupe, exageration: 5 }, [], 171, 60, { points });
    expect(dessin.points.map((p) => p.nom)).toEqual(['P1', 'P2']);
    expect(dessin.points[1].posee).toBe(true);
    expect(dessin.echelleHauteurs).toBe(dessin.echelle / 5);
    const svg = coupeEnSvgTest(dessin);
    expect(svg).toContain('P1');
  });
});
import { coupeEnSvg as coupeEnSvgTest } from '../src/coupes/dessin.js';

describe('grille des coupes en direct (0.90.1)', () => {
  it('pas de 1 m s\'il est lisible, sinon 2, 5, 10 m…', async () => {
    const { pasDeGrille, valeursGrille, svgCoupeDirecte } = await import('../src/leve/coupe-directe.js');
    expect(pasDeGrille(28.6)).toBe(1); // 10 m de coupe sur 286 unités
    expect(pasDeGrille(5)).toBe(2);
    expect(pasDeGrille(2)).toBe(5);
    expect(pasDeGrille(0.5)).toBe(20);
    expect(valeursGrille(-5, 5, 1)).toHaveLength(11);
    expect(valeursGrille(449.37, 451.2, 1)).toEqual([450, 451]);
    const lignes = [[{ distance: 0, altitude: 450 }, { distance: 10, altitude: 451 }]];
    const avec = svgCoupeDirecte({ lignes, demiLongueur: 5, altitudeCanne: 450.5, classe: null, titre: 'A', gauche: 'g', droite: 'd', grille: true });
    const sans = svgCoupeDirecte({ lignes, demiLongueur: 5, altitudeCanne: 450.5, classe: null, titre: 'A', gauche: 'g', droite: 'd', grille: false });
    expect((avec.match(/class="grille-coupe"/g) ?? []).length).toBeGreaterThan(10);
    expect(sans).not.toContain('grille-coupe');
  });
});

describe('decalerProfil (0.152.0, delta Z de la surface)', () => {
  const morceaux = [[{ distance: 0, altitude: 400 }, { distance: 2, altitude: 401 }]];
  it('ajoute le delta à chaque altitude, sans toucher l\'original', () => {
    const d = decalerProfil(morceaux, 0.25);
    expect(d[0].map((p) => p.altitude)).toEqual([400.25, 401.25]);
    expect(morceaux[0][0].altitude).toBe(400);
  });
  it('delta nul : le même profil', () => {
    expect(decalerProfil(morceaux, 0)).toBe(morceaux);
  });
});

describe('pointsPresDeCoupe, nomCoupeSuivant, sensDuRegard (0.368.0)', () => {
  it('garde les points à moins de la distance, rangés le long de la coupe', () => {
    const points = [
      { nom: 'P1', est: 5, nord: 0.8, altitude: 101 },
      { nom: 'P2', est: 2, nord: -0.5, altitude: 100 },
      { nom: 'loin', est: 5, nord: 3, altitude: 100 },
      { nom: 'avant', est: -1, nord: 0, altitude: 100 },
    ];
    const proches = pointsPresDeCoupe(points, { est: 0, nord: 0 }, { est: 10, nord: 0 }, 1);
    expect(proches.map((p) => p.nom)).toEqual(['P2', 'P1']);
    expect(proches[1].distance).toBeCloseTo(5, 9);
    expect(proches[1].ecart).toBeCloseTo(0.8, 9);
    expect(proches[0].ecart).toBeCloseTo(-0.5, 9);
  });
  it('noms : A, B… Z puis AA', () => {
    expect(nomCoupeSuivant([])).toBe('A');
    expect(nomCoupeSuivant(['A', 'C'])).toBe('B');
    expect(nomCoupeSuivant('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''))).toBe('AA');
  });
  it('regard vers la gauche de A → A\'', () => {
    const s = sensDuRegard({ est: 0, nord: 0 }, { est: 10, nord: 0 });
    expect(s.est).toBeCloseTo(0, 9);
    expect(s.nord).toBeCloseTo(1, 9);
    expect(sensDuRegard({ est: 1, nord: 1 }, { est: 1, nord: 1 })).toBeNull();
  });
});

describe('limites, profondeur et mesures des coupes (0.369.0)', () => {
  const debut = { est: 0, nord: 0 };
  const fin = { est: 10, nord: 0 };
  it('croisements avec des lignes : distances rangées sans doublon', () => {
    const lignes = [
      { points: [{ est: 3, nord: -1 }, { est: 3, nord: 1 }, { est: 7, nord: 1 }, { est: 7, nord: -1 }] },
      { points: [{ est: 7, nord: 2 }, { est: 7, nord: -2 }] }, // même croisement à 7 m
      { points: [{ est: 20, nord: -1 }, { est: 20, nord: 1 }] }, // hors de la coupe
    ];
    const d = croisementsAvecLignes(lignes, debut, fin);
    expect(d).toHaveLength(2);
    expect(d[0]).toBeCloseTo(3, 9);
    expect(d[1]).toBeCloseTo(7, 9);
  });
  it('profondeur : lignes parallèles du côté du regard (au nord pour une coupe vers l\'est)', () => {
    const lignes = lignesDeProfondeur(debut, fin, 5, 1);
    expect(lignes).toHaveLength(5);
    expect(lignes.at(-1).decalage).toBeCloseTo(5, 9);
    expect(lignes.at(-1).debut.nord).toBeCloseTo(5, 9);
    expect(lignesDeProfondeur(debut, fin, 50, 1)).toHaveLength(10);
    expect(lignesDeProfondeur(debut, fin, 0)).toEqual([]);
  });
  it('mesure : horizontale, dénivelé, pente en %', () => {
    const m = mesureDansCoupe({ distance: 2, altitude: 100 }, { distance: 12, altitude: 101 });
    expect(m.horizontale).toBeCloseTo(10, 9);
    expect(m.denivele).toBeCloseTo(1, 9);
    expect(m.pente).toBeCloseTo(10, 9);
    expect(m.oblique).toBeCloseTo(Math.hypot(10, 1), 9);
    expect(mesureDansCoupe({ distance: 12, altitude: 101 }, { distance: 2, altitude: 100 }).pente).toBeCloseTo(10, 9);
    expect(mesureDansCoupe({ distance: 5, altitude: 100 }, { distance: 5, altitude: 102 }).pente).toBeNull();
  });
});

describe('dessin de coupe avec objets, tuyaux, limites et mesures (0.369.0)', () => {
  it('tout tient dans la plage des altitudes et revient en distance / altitude', () => {
    const coupe = { nom: 'C', debut: { est: 0, nord: 0 }, fin: { est: 20, nord: 0 }, exageration: 1 };
    const dessin = preparerDessinCoupeTest(coupe, [], 171, 80, {
      objets: [{ points: [{ x: 5, z: 400 }, { x: 8, z: 400 }, { x: 8, z: 406 }, { x: 5, z: 406 }], ferme: true, couleur: '#888888' }],
      tuyaux: [{ x: 12, fe: 398, diametre: 0.3, etirement: 1, couleur: '#db2777', forme: null }],
      limites: [{ distance: 15, altitude: 400 }],
      mesures: [{ a: { distance: 5, altitude: 400 }, b: { distance: 15, altitude: 401 } }],
    });
    expect(dessin.objets).toHaveLength(1);
    expect(dessin.tuyaux).toHaveLength(1);
    expect(dessin.limites).toHaveLength(1);
    expect(dessin.mesures[0].texte).toContain('10.0 %');
    const x = dessin.objets[0].points[2].x;
    const y = dessin.objets[0].points[2].y;
    expect(dessin.versDistance(x)).toBeCloseTo(8, 6);
    expect(dessin.versAltitude(y)).toBeCloseTo(406, 6);
    const svg = coupeEnSvgTest(dessin);
    expect(svg).toContain('ellipse');
    expect(svg).toContain('limite-coupe');
  });
});
import { preparerDessinCoupe as preparerDessinCoupeTest } from '../src/coupes/dessin.js';
