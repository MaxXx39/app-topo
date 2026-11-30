// Plateformes (0.300.0) : noms, pentes, interpolation, angles liés, Δ Z, triangles, talus avec berme, volume.
import { describe, it, expect } from 'vitest';
import {
  lettreSuivante, prochainNom, nouvellePlateforme, lireHV, sommetsResolus, changerAltitude, penteCote, altitudeParPente,
  interpolerContour, ajouterPointMilieu, appliquerDeltaZ, plateformesAccrochees, cotePartage, trianglesPlateforme,
  profilTalus, talusPlateforme, trianglesTalus, reglageDuCote, bermeDe, pointsEtFaces,
} from '../src/topo/plateforme.js';
import { trianglerAvecContraintes, volumeEntreSurfaces } from '../src/topo/volume.js';

const E = 2500000;
const N = 1117000;
const pfCarre = (alt = 105, cote = 20) => {
  const pf = nouvellePlateforme([], 'a');
  pf.sommets = [[0, 0], [cote, 0], [cote, cote], [0, cote]].map(([x, y], i) => ({ nom: `A-${i + 1}`, est: E + x, nord: N + y, alt, calc: false }));
  return pf;
};
const terrainPlat = (z) => () => z;
const trianglesTerrain = (z) => {
  const p = (x, y) => ({ est: E + x, nord: N + y, altitude: z });
  return [[p(-100, -100), p(100, -100), p(100, 100)], [p(-100, -100), p(100, 100), p(-100, 100)]];
};

describe('noms', () => {
  it('lettres A, B… puis AA ; points A-1, A-2…', () => {
    expect(lettreSuivante([])).toBe('A');
    expect(lettreSuivante([{ lettre: 'A' }, { lettre: 'C' }])).toBe('B');
    expect(lettreSuivante(Array.from({ length: 26 }, (_, i) => ({ lettre: String.fromCharCode(65 + i) })))).toBe('AA');
    const pf = pfCarre();
    expect(prochainNom(pf)).toBe('A-5');
  });
  it('pentes H:V lues', () => {
    expect(lireHV('3:2')).toEqual({ horizontal: 3, vertical: 2 });
    expect(lireHV('3/2')).toEqual({ horizontal: 3, vertical: 2 });
    expect(lireHV('1,5')).toEqual({ horizontal: 1.5, vertical: 1 });
    expect(lireHV('0:2')).toBeNull();
    expect(lireHV('abc')).toBeNull();
  });
});

describe('pentes et interpolation', () => {
  it('−2 % = descend du 1er point vers le suivant (ordre du contour)', () => {
    const pf = pfCarre(100);
    const s = sommetsResolus(pf, [pf]);
    expect(altitudeParPente(s, 0, -2)).toBeCloseTo(99.6, 9); // 20 m × −2 %
    changerAltitude([pf], pf, 'A-2', 99.6, true);
    expect(penteCote(sommetsResolus(pf, [pf]), 0)).toBeCloseTo(-2, 9);
  });
  it('les vides sont interpolés selon la longueur du contour', () => {
    const pf = pfCarre(null);
    pf.sommets[0].alt = 100; // A-1
    pf.sommets[2].alt = 104; // A-3 : A-2 est à mi-chemin (20 m de chaque côté)
    const r = interpolerContour(sommetsResolus(pf, [pf]));
    expect(r).toEqual([{ nom: 'A-2', alt: 102 }, { nom: 'A-4', alt: 102 }]);
  });
});

describe('plateformes accrochées', () => {
  // B partage le côté A-2 → A-3 de A.
  const deux = () => {
    const a = pfCarre(100);
    const b = nouvellePlateforme([a], 'b');
    b.sommets = [
      { nom: 'A-2', est: 0, nord: 0, alt: null, lien: { id: 'a', nom: 'A-2' } },
      { nom: 'B-1', est: E + 40, nord: N, alt: 101 },
      { nom: 'B-2', est: E + 40, nord: N + 20, alt: 101 },
      { nom: 'A-3', est: 0, nord: 0, alt: null, lien: { id: 'a', nom: 'A-3' } },
    ];
    return [a, b];
  };
  it('un angle lié prend la position et l\'altitude de l\'angle source ; détaché, il garde son altitude', () => {
    const [a, b] = deux();
    let s = sommetsResolus(b, [a, b]);
    expect(s[0]).toMatchObject({ est: E + 20, nord: N, alt: 100, lie: true });
    b.sommets[3].detache = true;
    b.sommets[3].alt = 99.5;
    s = sommetsResolus(b, [a, b]);
    expect(s[3]).toMatchObject({ est: E + 20, nord: N + 20, alt: 99.5, detache: true });
  });
  it('changer l\'altitude d\'un angle lié change la source', () => {
    const [a, b] = deux();
    changerAltitude([a, b], b, 'A-2', 102);
    expect(a.sommets[1].alt).toBe(102);
  });
  it('côté partagé reconnu (pas de talus), et « + » ajoute le point aux deux plateformes', () => {
    const [a, b] = deux();
    expect(cotePartage([a, b], a, 1)).toBe(true);
    expect(cotePartage([a, b], a, 0)).toBe(false);
    expect(reglageDuCote([a, b], a, 1)).toBeNull();
    const nom = ajouterPointMilieu([a, b], a, 1);
    expect(nom).toBe('A-5');
    expect(a.sommets.map((s) => s.nom)).toEqual(['A-1', 'A-2', 'A-5', 'A-3', 'A-4']);
    expect(a.sommets[2]).toMatchObject({ est: E + 20, nord: N + 10, alt: 100, calc: true });
    expect(b.sommets.map((s) => s.nom)).toEqual(['A-2', 'B-1', 'B-2', 'A-3', 'A-5']);
    expect(sommetsResolus(b, [a, b])[4]).toMatchObject({ est: E + 20, nord: N + 10, alt: 100 });
  });
  it('Δ Z : la plateforme seule, ou avec les accrochées', () => {
    let [a, b] = deux();
    appliquerDeltaZ([a, b], 'a', 0.5);
    expect(a.sommets[0].alt).toBe(100.5);
    expect(b.sommets[1].alt).toBe(101);
    expect(sommetsResolus(b, [a, b])[0].alt).toBe(100.5); // angle partagé : bouge avec A
    [a, b] = deux();
    expect([...plateformesAccrochees([a, b], 'a')].sort()).toEqual(['a', 'b']);
    appliquerDeltaZ([a, b], 'a', -1, true);
    expect(a.sommets[0].alt).toBe(99);
    expect(b.sommets[1].alt).toBe(100);
  });
});

describe('triangles', () => {
  it('contour + point intérieur + ligne de rupture', () => {
    const pf = pfCarre(100);
    pf.interieurs = [{ nom: 'A-5', est: E + 5, nord: N + 14, alt: 99 }];
    pf.ruptures = [['A-1', 'A-3']];
    const r = trianglesPlateforme(pf, [pf], trianglerAvecContraintes);
    expect(r.erreur).toBeUndefined();
    expect(r.triangles).toHaveLength(4);
    // La rupture A-1 → A-3 est un côté de triangle.
    expect(r.triangles.some((t) => t.some((p) => p.nom === 'A-1') && t.some((p) => p.nom === 'A-3'))).toBe(true);
  });
  it('altitude manquante : refusé avec le nom du point', () => {
    const pf = pfCarre(100);
    pf.sommets[2].alt = null;
    expect(trianglesPlateforme(pf, [pf], trianglerAvecContraintes).erreur).toContain('A-3');
  });
});

describe('talus', () => {
  const pentes = { deblai: { horizontal: 3, vertical: 2 }, remblai: { horizontal: 2, vertical: 1 } };
  it('profil avec berme : talus ①, berme plate, talus ③', () => {
    const berme = { hauteur: 3, largeur: 2, p3: { horizontal: 2, vertical: 1 } };
    expect(profilTalus(105, 6, 'remblai', pentes.remblai, berme)).toEqual({ z: 102, partie: 1 });
    expect(profilTalus(105, 7, 'remblai', pentes.remblai, berme)).toEqual({ z: 102, partie: 'berme' });
    expect(profilTalus(105, 10, 'remblai', pentes.remblai, berme).z).toBeCloseTo(101, 9);
    expect(profilTalus(95, 3, 'deblai', pentes.deblai, null).z).toBeCloseTo(97, 9);
  });
  it('remblai 2:1 de 5 m sur terrain plat : entrée en terre à 10 m du bord', () => {
    const pf = pfCarre(105);
    const r = talusPlateforme(sommetsResolus(pf, [pf]), () => ({ pentes }), null, terrainPlat(100), { pas: 5 });
    expect(r.erreurs).toEqual([]);
    expect(r.ferme).toBe(true);
    const milieu = r.colonnes.find((c) => c.sommet == null);
    expect(milieu.nature).toBe('remblai');
    const [bord, pied] = [milieu.points[0], milieu.points.at(-1)];
    expect(Math.hypot(pied.est - bord.est, pied.nord - bord.nord)).toBeCloseTo(10, 2);
    expect(pied.altitude).toBeCloseTo(100, 2);
  });
  it('déblai 3:2 de 5 m : 7,5 m ; avec berme (3 m, largeur 2 m) en remblai : 12 m et 4 points', () => {
    const bas = pfCarre(95);
    let r = talusPlateforme(sommetsResolus(bas, [bas]), () => ({ pentes }), null, terrainPlat(100), { pas: 5 });
    let c = r.colonnes.find((x) => x.sommet == null);
    expect(c.nature).toBe('deblai');
    expect(Math.hypot(c.points.at(-1).est - c.points[0].est, c.points.at(-1).nord - c.points[0].nord)).toBeCloseTo(7.5, 2);
    const haut = pfCarre(105);
    haut.berme = { on: true, hauteur: 3, largeur: 2, deb: '3:2', rem: '2:1' };
    r = talusPlateforme(sommetsResolus(haut, [haut]), () => ({ pentes }), bermeDe(haut), terrainPlat(100), { pas: 5 });
    c = r.colonnes.find((x) => x.sommet == null);
    expect(c.points).toHaveLength(4);
    expect(Math.hypot(c.points.at(-1).est - c.points[0].est, c.points.at(-1).nord - c.points[0].nord)).toBeCloseTo(12, 2);
    expect(c.points[1].altitude).toBeCloseTo(102, 6);
  });
  it('volume plateforme + talus = calcul à la main (20 × 20 m à +5 m, talus 2:1 : 4 666,67 m³)', () => {
    const pf = pfCarre(105);
    const tri = trianglesPlateforme(pf, [pf], trianglerAvecContraintes).triangles;
    const talus = talusPlateforme(sommetsResolus(pf, [pf]), () => ({ pentes }), null, terrainPlat(100), { pas: 2 });
    const t2 = trianglesTalus(talus);
    const v = volumeEntreSurfaces([...tri, ...t2], trianglesTerrain(100));
    // ∫₀⁵ (20 + 2 × 2 × (5 − z))² dz = 4666.67 m³ (tolérance 0,5 %)
    expect(v.remblai).toBeGreaterThan(4666.67 * 0.995);
    expect(v.remblai).toBeLessThan(4666.67 * 1.005);
    expect(v.deblai).toBeCloseTo(0, 3);
    const pf2 = pointsEtFaces([...tri, ...t2], 'A-');
    expect(pf2.faces.length).toBe(tri.length + t2.length);
  });
  it('côté sans talus : pas de colonne sur ce côté', () => {
    const pf = pfCarre(105);
    pf.talus['A-1'] = { on: false, deb: '3:2', rem: '2:1' };
    const r = talusPlateforme(sommetsResolus(pf, [pf]), (i) => reglageDuCote([pf], pf, i), null, terrainPlat(100), { pas: 5 });
    expect(r.ferme).toBe(false);
    // Aucune colonne au milieu du côté A-1 → A-2 (nord = N).
    expect(r.colonnes.some((c) => c.sommet == null && Math.abs(c.points[0].nord - N) < 1e-6)).toBe(false);
    expect(trianglesTalus(r).length).toBeGreaterThan(0);
  });
});

// --- 0.302.0 : berme par côté, groupes, étapes, profil, volume du terrain à la fin ---
import { unitesPlateformes, ordreDesEtapes, profilLeLong, volumeTerrainAFin } from '../src/topo/plateforme.js';

describe('berme côté par côté', () => {
  const pentes = { deb: '3:2', rem: '2:1' };
  it('« aucune » sur un côté, « propre » sur un autre, sinon celle de la plateforme', () => {
    const pf = pfCarre(105);
    pf.berme = { on: true, hauteur: 3, largeur: 2, deb: '3:2', rem: '2:1' };
    pf.talus = { 'A-1': { on: true, ...pentes, berme: { mode: 'aucune' } }, 'A-2': { on: true, ...pentes, berme: { mode: 'propre', hauteur: 1, largeur: 4, deb: '3:2', rem: '2:1' } }, 'A-3': { on: true, ...pentes }, 'A-4': { on: true, ...pentes } };
    const r = talusPlateforme(sommetsResolus(pf, [pf]), (i) => reglageDuCote([pf], pf, i), bermeDe(pf), terrainPlat(100), { pas: 5 });
    const milieu = (est, nord) => r.colonnes.find((c) => c.sommet == null && Math.abs(c.points[0].est - est) < 1e-6 && Math.abs(c.points[0].nord - nord) < 1e-6);
    const lg = (c) => Math.hypot(c.points.at(-1).est - c.points[0].est, c.points.at(-1).nord - c.points[0].nord);
    // Côté A-1 → A-2 (sud) sans berme : 5 m × 2 = 10 m, 2 points.
    expect(milieu(E + 10, N).points).toHaveLength(2);
    expect(lg(milieu(E + 10, N))).toBeCloseTo(10, 2);
    // Côté A-2 → A-3 (est), berme propre 1 m / 4 m : 1×2 + 4 + 4×2 = 14 m.
    expect(lg(milieu(E + 20, N + 10))).toBeCloseTo(14, 2);
    // Côté A-3 → A-4 (nord), berme de la plateforme 3 m / 2 m : 6 + 2 + 4 = 12 m.
    expect(lg(milieu(E + 10, N + 20))).toBeCloseTo(12, 2);
  });
});

describe('groupes et étapes', () => {
  it('une plateforme dans un groupe ne compte plus seule ; groupe vide ignoré', () => {
    const a = { id: 'a', nom: 'A', groupeId: 'g1' };
    const b = { id: 'b', nom: 'B', groupeId: 'g1' };
    const c = { id: 'c', nom: 'C', terrainId: 'tn' };
    const u = unitesPlateformes([a, b, c], [{ id: 'g1', nom: 'Radier', terrainId: 'sa' }, { id: 'g2', nom: 'Vide' }]);
    expect(u.map((x) => [x.id, x.type, x.membres.length, x.terrainId])).toEqual([['g1', 'groupe', 2, 'sa'], ['c', 'plateforme', 1, 'tn']]);
  });
  it('ordre : une étape posée sur une autre vient après elle ; boucle signalée', () => {
    const u = [{ id: 'g', nom: 'G', terrainId: 's-a' }, { id: 'a', nom: 'A', terrainId: 'tn' }, { id: 'd', nom: 'D', terrainId: 's-g' }];
    const surf = { g: 's-g', a: 's-a', d: 's-d' };
    expect(ordreDesEtapes(u, (id) => surf[id]).ordre.map((x) => x.id)).toEqual(['a', 'g', 'd']);
    const boucle = [{ id: 'x', nom: 'X', terrainId: 's-y' }, { id: 'y', nom: 'Y', terrainId: 's-x' }];
    expect(ordreDesEtapes(boucle, (id) => `s-${id}`).cycle.sort()).toEqual(['X', 'Y']);
  });
  it('profil le long d\'une coupe', () => {
    const p = profilLeLong((e) => 100 + (e - E) * 0.1, [E, N], [E + 10, N], 1);
    expect(p).toHaveLength(11);
    expect(p[10]).toEqual({ d: 10, z: 101 });
  });
  it('terrain → fin : la dernière étape qui couvre le point compte', () => {
    // Étape 1 : 10 × 10 m à 98 (sur terrain plat à 100) ; étape 2 : 5 × 10 m à 101 posée dessus.
    const e1 = (e, n) => (e >= E && e <= E + 10 && n >= N && n <= N + 10 ? 98 : null);
    const e2 = (e, n) => (e >= E && e <= E + 5 && n >= N && n <= N + 10 ? 101 : null);
    const v = volumeTerrainAFin([e1, e2], () => 100, { estMin: E, estMax: E + 10, nordMin: N, nordMax: N + 10 }, 0.5);
    expect(v.deblai).toBeCloseTo(100, 6); // 50 m² × 2 m
    expect(v.remblai).toBeCloseTo(50, 6); // 50 m² × 1 m
  });
});

// --- 0.303.0 : altitudes automatiques, ouvrages ---
import { altitudesAuto, empriseOuvrage, hautOuvrage, contreUnOuvrage, traverseesOuvrage } from '../src/topo/plateforme.js';

describe('altitudes automatiques', () => {
  const s = [{ nom: 'S-1', est: 0, nord: 0, alt: null }, { nom: 'S-2', est: 10, nord: 0, alt: null }];
  it('altitude fixe, décalage (épaisseur / profondeur), d\'après une surface', () => {
    expect(altitudesAuto(s, { mode: 'altitude', valeur: 98.5 }).map((p) => p.alt)).toEqual([98.5, 98.5]);
    const dessous = (e) => 100 + e * 0.1;
    expect(altitudesAuto(s, { mode: 'decalage', valeur: -0.8 }, dessous).map((p) => p.alt)).toEqual([99.2, 100.2]);
    expect(altitudesAuto(s, { mode: 'decalage', valeur: 1.2 }, dessous).map((p) => p.alt)).toEqual([101.2, 102.2]);
    expect(altitudesAuto(s, { mode: 'surface', surfaceId: 'x' }, null, () => 103).map((p) => p.alt)).toEqual([103, 103]);
    expect(altitudesAuto(s, { mode: 'decalage', valeur: 1 }, () => null)[0].alt).toBeNull();
    expect(altitudesAuto(s, null)).toBe(s);
  });
});

describe('ouvrages (murs, radiers, dalles)', () => {
  it('mur ouvert : la ligne = face extérieure, l\'épaisseur va du côté du bâtiment', () => {
    const m = { type: 'mur', points: [[0, 0], [10, 0]], epaisseur: 0.3, cote: 'gauche', altBas: 100, hauteur: 3 };
    const anneau = empriseOuvrage(m).anneaux[0];
    expect(anneau.map((p) => p.map((v) => Math.round(v * 1000) / 1000))).toEqual([[0, 0], [10, 0], [10, 0.3], [0, 0.3]]);
    expect(hautOuvrage(m)).toBe(103);
    const droite = empriseOuvrage({ ...m, cote: 'droite' }).anneaux[0];
    expect(droite[2][1]).toBeCloseTo(-0.3, 9);
  });
  it('mur fermé : 2 anneaux (épaisseur vers l\'intérieur, quel que soit le sens)', () => {
    for (const pts of [[[0, 0], [10, 0], [10, 8], [0, 8]], [[0, 0], [0, 8], [10, 8], [10, 0]]]) {
      const [ext, int] = empriseOuvrage({ type: 'mur', points: pts, ferme: true, epaisseur: 0.5 }).anneaux;
      expect(ext).toEqual(pts);
      const xs = int.map((p) => p[0]);
      expect(Math.min(...xs)).toBeCloseTo(0.5, 9);
      expect(Math.max(...xs)).toBeCloseTo(9.5, 9);
    }
  });
  it('radier : haut = bas + épaisseur', () => {
    expect(hautOuvrage({ type: 'radier', altBas: 99.6, epaisseur: 0.4 })).toBeCloseTo(100, 9);
  });
  it('un côté de plateforme posé sur la face extérieure : contre le mur (pas de talus)', () => {
    const m = { type: 'mur', points: [[0, 0], [10, 0]], epaisseur: 0.3, cote: 'gauche' };
    expect(contreUnOuvrage({ est: 2, nord: 0 }, { est: 8, nord: 0.01 }, [m])).toBe(true);
    expect(contreUnOuvrage({ est: 2, nord: 0 }, { est: 8, nord: -1 }, [m])).toBe(false);
    expect(contreUnOuvrage({ est: 2, nord: 0 }, { est: 14, nord: 0 }, [m])).toBe(false);
  });
  it('coupe : parties dans l\'emprise d\'un mur fermé (2 traversées)', () => {
    const m = { type: 'mur', points: [[0, 0], [10, 0], [10, 8], [0, 8]], ferme: true, epaisseur: 0.5 };
    const t = traverseesOuvrage(m, [-5, 4], [15, 4]);
    expect(t).toHaveLength(2);
    expect(t[0][0]).toBeCloseTo(5, 6);
    expect(t[0][1]).toBeCloseTo(5.5, 6);
    expect(t[1][0]).toBeCloseTo(14.5, 6);
    expect(t[1][1]).toBeCloseTo(15, 6);
  });
});

// --- 0.304.0 : vérification des calculs (cas faits à la main) et retrait d'un point ---
import { retirerPoint, altitudesAuto as autoAlt } from '../src/topo/plateforme.js';

describe('vérification des calculs (à la main)', () => {
  const tolerance = (v, attendu, pc = 0.5) => {
    expect(v).toBeGreaterThan(attendu * (1 - pc / 100));
    expect(v).toBeLessThan(attendu * (1 + pc / 100));
  };
  it('déblai : 20 × 20 m à 3 m sous un terrain plat, talus 3:2 → 1 821 m³ (tronc de pyramide)', () => {
    const pf = pfCarre(97);
    const tri = trianglesPlateforme(pf, [pf], trianglerAvecContraintes).triangles;
    const talus = talusPlateforme(sommetsResolus(pf, [pf]), () => ({ pentes: { deblai: lireHV('3:2'), remblai: lireHV('2:1') } }), null, terrainPlat(100), { pas: 2 });
    const v = volumeEntreSurfaces([...tri, ...trianglesTalus(talus)], trianglesTerrain(100));
    // Bas 20 × 20, haut (20 + 2 × 4,5)² = 29², milieu 24,5² : V = 3 / 6 × (400 + 841 + 4 × 600,25) = 1821 m³.
    tolerance(v.deblai, 1821);
    expect(v.remblai).toBeCloseTo(0, 3);
  });
  it('talus sur terrain en pente : entrée en terre au bon endroit', () => {
    // Bord à 103, terrain z = 100 + 0,05 × (distance vers le sud). Remblai 2:1 vers le sud (côté A-1 → A-2, nord = N) :
    // 103 − d / 2 = 100 + 0,05 d → d = 3 / 0,55 = 5,4545 m.
    const pf = pfCarre(103);
    const terrain = (e, n) => 100 + 0.05 * (N - n);
    const r = talusPlateforme(sommetsResolus(pf, [pf]), () => ({ pentes: { deblai: lireHV('3:2'), remblai: lireHV('2:1') } }), null, terrain, { pas: 5 });
    const c = r.colonnes.find((x) => x.sommet == null && Math.abs(x.points[0].nord - N) < 1e-6);
    expect(N - c.points.at(-1).nord).toBeCloseTo(3 / 0.55, 2);
    expect(c.points.at(-1).altitude).toBeCloseTo(terrain(0, c.points.at(-1).nord), 2);
  });
  it('angle entre deux côtés de pentes différentes : l\'arête suit le croisement des deux talus', () => {
    // A-1 → A-2 (sud) en 2:1, A-4 → A-1 (ouest) en 1:1, 5 m au-dessus du terrain plat : au coin A-1, le pied est à
    // 10 m au sud et 5 m à l'ouest.
    const pf = pfCarre(105);
    const r = talusPlateforme(sommetsResolus(pf, [pf]), (i) => ({ pentes: { deblai: lireHV('1:1'), remblai: lireHV(i === 3 ? '1:1' : '2:1') } }), null, terrainPlat(100), { pas: 5 });
    const coin = r.colonnes.find((x) => x.sommet === 0);
    expect(coin.points.at(-1).est - E).toBeCloseTo(-5, 3);
    expect(coin.points.at(-1).nord - N).toBeCloseTo(-10, 3);
    expect(coin.points.at(-1).altitude).toBeCloseTo(100, 3);
    // Volume : à h m sous le haut, rectangle (20 + 3h) × (20 + 4h) ; ∫₀⁵ = 2000 + 1750 + 500 = 4 250 m³.
    const tri = trianglesPlateforme(pf, [pf], trianglerAvecContraintes).triangles;
    const v = volumeEntreSurfaces([...tri, ...trianglesTalus(r)], trianglesTerrain(100));
    tolerance(v.remblai, 4250);
    expect(v.surfaceNonCouverte).toBeCloseTo(0, 3);
  });
  it('sur-profondeur : fond 10 × 8 m à 0,80 m sous la plateforme, talus 1:1 → 76,2 m³', () => {
    const parent = (e, n) => 100; // plateforme parente plate à 100
    const creux = nouvellePlateforme([], 'b');
    creux.sommets = [[0, 0], [10, 0], [10, 8], [0, 8]].map(([x, y], i) => ({ nom: `B-${i + 1}`, est: E + x, nord: N + y, alt: null, calc: true }));
    const s = autoAlt(sommetsResolus(creux, [creux]), { mode: 'decalage', valeur: -0.8 }, parent);
    expect(s.every((p) => Math.abs(p.alt - 99.2) < 1e-9)).toBe(true);
    const tri = trianglesPlateforme({ ...creux, sommets: s }, [], trianglerAvecContraintes).triangles;
    const talus = talusPlateforme(s, () => ({ pentes: { deblai: lireHV('1:1'), remblai: lireHV('1:1') } }), null, parent, { pas: 1 });
    const v = volumeEntreSurfaces([...tri, ...trianglesTalus(talus)], trianglesTerrain(100));
    // Bas 10 × 8 = 80, haut 11,6 × 9,6 = 111,36, milieu 10,8 × 8,8 = 95,04 : V = 0,8 / 6 × (80 + 111,36 + 380,16) = 76,20.
    tolerance(v.deblai, 76.2);
  });
});

describe('retirer un point', () => {
  it('angle retiré : les deux côtés n\'en font plus qu\'un, ses ruptures partent ; 3 angles au moins', () => {
    const pf = pfCarre(100);
    pf.sommets.push({ nom: 'A-5', est: E + 10, nord: N + 30, alt: 101, calc: false });
    pf.talus['A-5'] = { on: true, deb: '1:1', rem: '1:1' };
    pf.ruptures = [['A-1', 'A-5'], ['A-2', 'A-4']];
    expect(retirerPoint([pf], pf, 'A-5')).toBeNull();
    expect(pf.sommets.map((s) => s.nom)).toEqual(['A-1', 'A-2', 'A-3', 'A-4']);
    expect(pf.talus['A-5']).toBeUndefined();
    expect(pf.ruptures).toEqual([['A-2', 'A-4']]);
    retirerPoint([pf], pf, 'A-4');
    expect(retirerPoint([pf], pf, 'A-3')).toMatch(/3 angles/);
    expect(pf.sommets).toHaveLength(3);
  });
  it('un angle lié à lui dans une autre plateforme devient propre (même position et altitude)', () => {
    const a = pfCarre(100);
    const b = nouvellePlateforme([a], 'b');
    b.sommets = [
      { nom: 'A-2', est: 0, nord: 0, alt: null, calc: false, lien: { id: a.id, nom: 'A-2' } },
      { nom: 'B-1', est: E + 40, nord: N, alt: 100, calc: false },
      { nom: 'B-2', est: E + 40, nord: N + 20, alt: 100, calc: false },
    ];
    a.sommets[1].alt = 102;
    retirerPoint([a, b], a, 'A-2');
    expect(b.sommets[0].lien).toBeUndefined();
    expect(b.sommets[0]).toMatchObject({ est: E + 20, nord: N, alt: 102 });
  });
  it('point intérieur retiré', () => {
    const pf = pfCarre(100);
    pf.interieurs = [{ nom: 'A-5', est: E + 5, nord: N + 5, alt: 100 }];
    pf.ruptures = [['A-1', 'A-5']];
    retirerPoint([pf], pf, 'A-5');
    expect(pf.interieurs).toEqual([]);
    expect(pf.ruptures).toEqual([]);
  });
});

import { bandeRemblai, coteOuvrageProche, contreUnOuvrage as contre } from '../src/topo/plateforme.js';
describe('remblai contre un ouvrage (0.307.0)', () => {
  it('mur ouvert, bâtiment à gauche : la bande part à droite, et son côté sur la face n\'a pas de talus', () => {
    const mur = { type: 'mur', points: [[0, 0], [10, 0]], epaisseur: 0.3, cote: 'gauche' };
    const b = bandeRemblai(mur, 4);
    expect(b).toEqual([[0, 0], [10, 0], [10, -4], [0, -4]]);
    expect(contre({ est: 0, nord: 0 }, { est: 10, nord: 0 }, [mur])).toBe(true);
  });
  it('bâtiment fermé : le côté touché, vers l\'extérieur', () => {
    const bat = { type: 'mur', ferme: true, points: [[0, 0], [10, 0], [10, 8], [0, 8]], epaisseur: 0.3 };
    const i = coteOuvrageProche(bat, { est: 10.5, nord: 4 });
    expect(i).toBe(1);
    expect(bandeRemblai(bat, 3, i)).toEqual([[10, 0], [10, 8], [13, 8], [13, 0]]);
  });
});

describe('0.377.0 : plateforme qui épouse une surface', async () => {
  const { pointsPourEpouser, altitudesAuto } = await import('../src/topo/plateforme.js');
  const P = (est, nord, altitude) => ({ est, nord, altitude });
  const tri = [[P(0, 0, 400), P(10, 0, 401), P(5, 5, 405)], [P(10, 0, 401), P(10, 10, 402), P(5, 5, 405)]];
  const carre = [{ est: 1, nord: 1 }, { est: 9, nord: 1 }, { est: 9, nord: 9 }, { est: 1, nord: 9 }];
  it('les sommets de la surface dans la plateforme deviennent des points intérieurs (+ épaisseur)', () => {
    const r = pointsPourEpouser(tri, carre, -0.3);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ est: 5, nord: 5, alt: 404.7 });
  });
  it('angles : altitude de la surface + épaisseur', () => {
    const a = altitudesAuto([{ nom: 'A', est: 5, nord: 5 }], { mode: 'epouse', valeur: 0.2 }, null, () => 405);
    expect(a[0].alt).toBeCloseTo(405.2, 6);
  });
});
