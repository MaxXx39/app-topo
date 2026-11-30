import { describe, it, expect } from 'vitest';
import {
  aireAnneau, enveloppeConvexe, empriseDuBatiment, altitudesDuBatiment, batimentsDesFormes, trianglesDuPolygone,
  prismeDuBatiment, maquetteDesBatiments, dxfDesEmprises, dxf3dDesBatiments, nomDesBatiments,
} from '../src/topo/batiments.js';
import { lirePlanDxf } from '../src/topo/dxf-plan.js';
import { bornesMaquette } from '../src/topo/ifc.js';

// Un bâtiment en L de 10 × 8 m (retrait de 5 × 4 m en haut à droite), du sol (z 400) à la faîtière (z 410).
const L = [[2500000, 1117000], [2500010, 1117000], [2500010, 1117004], [2500005, 1117004], [2500005, 1117008], [2500000, 1117008]];
const AIRE_L = 10 * 4 + 5 * 4; // 60 m²

/** Forme 3D d'un bâtiment (comme celle d'une tuile) : le prisme du L, avec un toit en pointe en plus. */
function formeDuL(extra = {}) {
  const p = prismeDuBatiment({ anneau: L, bas: 400, haut: 410 });
  return { sommets: Float64Array.from(p.sommets), triangles: p.triangles, uuid: 'A', type: 'Gebaeude Einzelhaus', ...extra };
}

describe('batiments : géométrie', () => {
  it('aire et sens d\'un anneau', () => {
    expect(aireAnneau(L)).toBeCloseTo(AIRE_L, 6);
    expect(aireAnneau([...L].reverse())).toBeCloseTo(-AIRE_L, 6);
  });

  it('enveloppe convexe d\'un carré avec un point au milieu', () => {
    const e = enveloppeConvexe([[0, 0], [4, 0], [4, 4], [0, 4], [2, 2]]);
    expect(e).toHaveLength(4);
    expect(Math.abs(aireAnneau(e))).toBeCloseTo(16, 6);
  });

  it('découpage en triangles : l\'aire se retrouve, aussi pour un L', () => {
    const t = trianglesDuPolygone(L);
    expect(t).toHaveLength(12); // 6 sommets → 4 triangles
    let somme = 0;
    for (let k = 0; k < t.length; k += 3) somme += aireAnneau([L[t[k]], L[t[k + 1]], L[t[k + 2]]]);
    expect(somme).toBeCloseTo(AIRE_L, 6);
  });
});

describe('batiments : emprise et cube', () => {
  it('l\'emprise retrouvée est le L, avec ses 6 sommets', () => {
    const f = formeDuL();
    const { anneau, methode } = empriseDuBatiment(f.sommets, f.triangles);
    expect(methode).toBe('murs');
    expect(anneau).toHaveLength(6);
    expect(aireAnneau(anneau)).toBeCloseTo(AIRE_L, 3);
  });

  it('les murs d\'un toit posé plus haut (lucarne) ne changent pas l\'emprise', () => {
    // Prisme du L + un petit cube sur le toit (z 410 → 414), à l'intérieur de l'emprise.
    const base = prismeDuBatiment({ anneau: L, bas: 400, haut: 410 });
    const lucarne = prismeDuBatiment({ anneau: [[2500001, 1117001], [2500003, 1117001], [2500003, 1117003], [2500001, 1117003]], bas: 410, haut: 414 });
    const decalage = base.sommets.length / 3;
    const sommets = Float64Array.from([...base.sommets, ...lucarne.sommets]);
    const triangles = [...base.triangles, ...lucarne.triangles.map((i) => i + decalage)];
    const { anneau } = empriseDuBatiment(sommets, triangles);
    expect(aireAnneau(anneau)).toBeCloseTo(AIRE_L, 3);
  });

  it('altitudes : bas = point le plus bas, haut = point le plus haut', () => {
    expect(altitudesDuBatiment(formeDuL().sommets)).toEqual({ bas: 400, haut: 410 });
  });

  it('murs qui ne se ferment pas (mur mitoyen absent) : on prend le contour du toit, même reçu deux fois', () => {
    // Prisme du L sans son premier mur (on retire les triangles du mur sud), toit reçu en double
    const p = prismeDuBatiment({ anneau: L, bas: 400, haut: 410 });
    const gardes = [];
    for (let k = 0; k < p.triangles.length; k += 3) {
      const t = p.triangles.slice(k, k + 3);
      const e = t.map((i) => p.sommets[i * 3 + 1]);
      const mur = t.some((i) => p.sommets[i * 3 + 2] === 400) && t.some((i) => p.sommets[i * 3 + 2] === 410);
      if (mur && e.every((v) => v === 1117000)) continue; // le mur du sud
      gardes.push(...t);
    }
    const f = empriseDuBatiment(Float64Array.from(p.sommets), [...gardes, ...gardes]);
    expect(f.methode).toBe('toit');
    expect(aireAnneau(f.anneau)).toBeCloseTo(AIRE_L, 3);
  });

  it('ni murs ni toit lisibles : repli sur l\'enveloppe convexe', () => {
    // Un seul triangle « dessous » (face vers le bas) : ni mur ni toit
    const sommets = Float64Array.from([0, 0, 5, 10, 0, 5, 10, 8, 5, 0, 8, 5]);
    const f = empriseDuBatiment(sommets, [0, 2, 1, 0, 3, 2]);
    expect(f.methode).toBe('enveloppe');
    expect(aireAnneau(f.anneau)).toBeCloseTo(80, 6);
  });

  it('le prisme est fermé : chaque arête est partagée par exactement 2 triangles', () => {
    const p = prismeDuBatiment({ anneau: L, bas: 400, haut: 410 });
    const compte = new Map();
    for (let k = 0; k < p.triangles.length; k += 3) {
      for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
        const u = p.triangles[k + a];
        const v = p.triangles[k + b];
        const cle = u < v ? `${u}-${v}` : `${v}-${u}`;
        compte.set(cle, (compte.get(cle) ?? 0) + 1);
      }
    }
    // Les diagonales de découpage et les arêtes de murs : toutes à 2 (surface fermée)
    expect([...compte.values()].every((n) => n === 2)).toBe(true);
  });

  it('volume du cube : aire × hauteur (60 m² × 10 m)', () => {
    const p = prismeDuBatiment({ anneau: L, bas: 400, haut: 410 });
    // volume par la formule de la divergence (somme des tétraèdres signés depuis l'origine)
    let v = 0;
    for (let k = 0; k < p.triangles.length; k += 3) {
      const [a, b, c] = [0, 1, 2].map((q) => p.triangles[k + q] * 3).map((i) => [p.sommets[i] - 2500000, p.sommets[i + 1] - 1117000, p.sommets[i + 2] - 400]);
      v += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
    }
    expect(v).toBeCloseTo(600, 3);
  });
});

describe('batiments : liste, maquette, DXF', () => {
  it('batimentsDesFormes : noms Bat-1…, doublons et formes vides ignorés, filtre par cercle', () => {
    const f1 = formeDuL();
    const f1bis = formeDuL(); // même uuid : tuile voisine
    const f2 = formeDuL({ uuid: 'B' });
    f2.sommets = f2.sommets.map((v, i) => (i % 3 === 0 ? v + 1000 : v)); // 1 km plus à l'est
    const vide = { sommets: Float64Array.from([0, 0, 0]), triangles: [], uuid: 'C' };
    const tout = batimentsDesFormes([f1, f1bis, f2, vide]);
    expect(tout.batiments.map((b) => b.nom)).toEqual(['Bat-1', 'Bat-2']);
    expect(tout.ignores).toBe(1);
    expect(tout.batiments[0].hauteur).toBeCloseTo(10, 6);
    const prets = batimentsDesFormes([f1, f2], { est: 2500005, nord: 1117004 }, 50);
    expect(prets.batiments).toHaveLength(1);
  });

  it('une forme plate (moins de 30 cm de haut) n\'est pas un bâtiment : ignorée', () => {
    const plat = formeDuL({ uuid: 'P' });
    plat.sommets = plat.sommets.map((v, i) => (i % 3 === 2 ? 400 + (v - 400) * 0.01 : v)); // 10 m → 10 cm
    const r = batimentsDesFormes([plat]);
    expect(r.batiments).toHaveLength(0);
    expect(r.ignores).toBe(1);
  });

  it('un bâtiment à plusieurs parties (même identifiant, hauteurs différentes) garde toutes ses parties', () => {
    const haut = formeDuL({ hauteurService: 10 });
    const bas = formeDuL({ hauteurService: 4 });
    bas.sommets = bas.sommets.map((v, i) => (i % 3 === 0 ? v + 30 : v));
    expect(batimentsDesFormes([haut, bas]).batiments).toHaveLength(2);
  });

  it('où la 3.0 et la 2.0 couvrent la zone : on garde la 3.0 (le bâtiment de la 2.0 dans le même contour est retiré)', () => {
    const deux = formeDuL({ uuid: 'X2', jeu: '2' });
    const trois = formeDuL({ uuid: 'X3', jeu: '3' });
    const ailleurs = formeDuL({ uuid: 'Y2', jeu: '2' });
    ailleurs.sommets = ailleurs.sommets.map((v, i) => (i % 3 === 0 ? v + 500 : v));
    const r = batimentsDesFormes([deux, trois, ailleurs]).batiments;
    expect(r.map((b) => b.jeu).sort()).toEqual(['2', '3']);
    expect(r.filter((b) => b.jeu === '2')[0].anneau[0][0]).toBeGreaterThan(2500400);
  });

  it('maquette : un objet par cube, prête pour la vue 3D', () => {
    const { batiments } = batimentsDesFormes([formeDuL()]);
    const m = maquetteDesBatiments(batiments);
    expect(m.types).toEqual(['Bâtiments']);
    expect(m.objets).toHaveLength(1);
    const b = bornesMaquette(m);
    expect(b.estMax - b.estMin).toBeCloseTo(10, 3);
    expect(b.nordMax - b.nordMin).toBeCloseTo(8, 3);
  });

  it('toit réel : la maquette reprend la forme reçue (un toit en pointe est plus haut qu\'un cube bas)', () => {
    // Forme : un prisme de 10 m + une pointe au-dessus (sommet unique à 413 m) : le cube plat monte à 413 aussi, mais le vrai toit garde ses faces
    const f = formeDuL();
    const s = Array.from(f.sommets);
    s.push(2500002, 1117002, 413);
    const n = s.length / 3 - 1;
    const t = [...f.triangles, 6, 7, n]; // un triangle de toit vers la pointe
    const { batiments } = batimentsDesFormes([{ ...f, sommets: Float64Array.from(s), triangles: t }]);
    const cube = maquetteDesBatiments(batiments);
    const reel = maquetteDesBatiments(batiments, { toitReel: true });
    expect(reel.objets[0].v.length / 3).toBe(n + 1);
    expect(cube.objets[0].v.length / 3).toBe(12);
  });

  it('DXF 2D : se relit comme un plan, un contour fermé de 6 sommets et un texte de hauteur', () => {
    const { batiments } = batimentsDesFormes([formeDuL()]);
    const { plan, erreur } = lirePlanDxf(dxfDesEmprises(batiments), 'Bâtiments 1');
    expect(erreur).toBeUndefined();
    expect(plan.contenu.textes.some((t) => /Bat-1 · bas 400\.0 · haut 410\.0 · H 10\.0 m/.test(t.t))).toBe(true);
    expect(plan.calques.map((c) => c.nom)).toContain('BATIMENTS');
  });

  it('DXF 3D : une 3DFACE par triangle, altitudes comprises', () => {
    const { batiments } = batimentsDesFormes([formeDuL()]);
    const m = maquetteDesBatiments(batiments);
    const dxf = dxf3dDesBatiments(m);
    const nbFaces = dxf.split('\n').filter((l) => l === '3DFACE').length;
    expect(nbFaces).toBe(m.objets[0].i.length / 3);
    expect(dxf).toContain('410.000');
    expect(dxf).toContain('400.000');
  });

  it('nomDesBatiments : « Bâtiment Swisstopo 1 », puis le numéro libre suivant', () => {
    expect(nomDesBatiments([])).toBe('Bâtiment Swisstopo 1');
    expect(nomDesBatiments(['Bâtiment Swisstopo 1', 'Cadastre 1'])).toBe('Bâtiment Swisstopo 2');
  });
});
