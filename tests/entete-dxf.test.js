// 0.395.0 : DXF centré à l'ouverture (étendue + vue *ACTIVE) et fichier R2000 complet pour les hachures.
import { describe, expect, it } from 'vitest';
import { bornesDesPaires, vueDeDepart, tableVueR12, r2000 } from '../src/export/entete-dxf.js';
import { genererDxfPlan, hachuresSansReglages } from '../src/export/dxf-recale.js';
import { genererDxf } from '../src/export/dxf.js';
import { hachureRecalee } from '../src/topo/recalage.js';

/** Valeur qui suit le code donné après une ligne repère (ex. vue *ACTIVE puis code 12). */
const apres = (texte, repere, code) => {
  const l = texte.split('\r\n');
  const i = l.findIndex((x, k) => x === repere && k > 0);
  for (let k = i; k < l.length; k += 1) if (l[k] === code && k % 2 === 0) return Number(l[k + 1]);
  return null;
};

describe('étendue et vue de départ', () => {
  it('bornes des points (codes 10 / 20), sans le 0 / 0 des en-têtes de polylignes', () => {
    const paires = ['0', 'POLYLINE', '10', '0', '20', '0', '0', 'VERTEX', '10', '2600000', '20', '1200000', '0', 'VERTEX', '10', '2600040', '20', '1200010'];
    expect(bornesDesPaires(paires)).toEqual({ estMin: 2600000, nordMin: 1200000, estMax: 2600040, nordMax: 1200010 });
    expect(bornesDesPaires(['0', 'LINE'])).toBeNull();
  });

  it('vue centrée sur le dessin, avec 10 % de marge', () => {
    const v = vueDeDepart({ estMin: 0, nordMin: 0, estMax: 160, nordMax: 20 });
    expect(v.centre).toEqual([80, 10]);
    expect(v.hauteur).toBeCloseTo(110, 6); // 160 / 1.6 × 1.1
  });

  it('table VPORT « *ACTIVE » du R12', () => {
    const t = tableVueR12({ estMin: 2600000, nordMin: 1200000, estMax: 2600100, nordMax: 1200050 });
    expect(t.slice(0, 10)).toEqual(['0', 'TABLE', '2', 'VPORT', '70', '1', '0', 'VPORT', '2', '*ACTIVE']);
    expect(t[t.indexOf('12') + 1]).toBe('2600050.000');
    expect(t[t.indexOf('22') + 1]).toBe('1200025.000');
  });

  it('export du projet (points) : vue centrée sur les points, pas sur 0 / 0', () => {
    const texte = genererDxf({ points: [{ nom: 'A', est: 2600000, nord: 1200000, altitude: 400 }, { nom: 'B', est: 2600100, nord: 1200050, altitude: 401 }] });
    expect(texte).toContain('$EXTMIN');
    expect(apres(texte, '*ACTIVE', '12')).toBeGreaterThan(2600000);
    expect(apres(texte, '*ACTIVE', '22')).toBeGreaterThan(1200000);
  });
});

const planHachure = (hach) => ({
  origine: { est: 2600000, nord: 1200000 },
  calques: [{ nom: 'MURS', couleur: '#ff0000' }],
  contenu: { traits: [], cercles: [], textes: [], points: [], pleins: [{ c: 0, p: [0, 0, 10, 0, 10, 5], h: [3], ...(hach ? { hach } : {}) }] },
});
const ANSI31 = { nom: 'ANSI31', plein: false, angle: 0, echelle: 1, motif: [{ a: 45, bx: 0, by: 0, ox: -2.245, oy: 2.245, t: [] }] };

describe('plan avec hachures : fichier R2000 complet', () => {
  it('structure qu\'AutoCAD attend : blocs *Model_Space / *Paper_Space, BLOCK_RECORD, OBJECTS, HATCH rattachée', () => {
    const texte = genererDxfPlan(planHachure(ANSI31), { hachures: true });
    for (const morceau of ['AC1015', 'BLOCK_RECORD', '*Model_Space', '*Paper_Space', 'OBJECTS', 'ACAD_GROUP', 'HATCH', 'ANSI31', '*Active', '$EXTMIN']) expect(texte).toContain(morceau);
    const l = texte.split('\r\n');
    const iHatch = l.indexOf('HATCH');
    expect(l.slice(iHatch, iHatch + 6)).toContain('330'); // propriétaire = *Model_Space
  });

  it('sans réglages de hachure (plan importé avant le 01.12) : R12, et on sait combien manquent', () => {
    const plan = planHachure(null);
    expect(genererDxfPlan(plan, { hachures: true })).toContain('AC1009');
    expect(hachuresSansReglages(plan)).toBe(1);
    expect(hachuresSansReglages(planHachure(ANSI31))).toBe(0);
  });

  it('r2000 : numéros d\'objets tous différents', () => {
    const texte = r2000({ calques: [{ nom: 'A', aci: 1 }], entites: (tete) => [...tete('POINT', 'A', [], 'AcDbPoint'), '10', '1', '20', '2', '30', '0'] });
    const l = texte.split('\r\n');
    const poignees = [];
    for (let k = 0; k < l.length - 1; k += 2) if (l[k] === '5' || l[k] === '105') poignees.push(l[k + 1]);
    expect(new Set(poignees).size).toBe(poignees.length);
  });
});

describe('hachure d\'un plan recalé', () => {
  it('le motif tourne et grandit avec le plan', () => {
    const rot = Math.PI / 6; // 30°
    const h = hachureRecalee(ANSI31, { a: Math.cos(rot) * 2, b: Math.sin(rot) * 2, tEst: 0, tNord: 0, echelle: 2, rotation: rot });
    expect(h.angle).toBeCloseTo(30, 6);
    expect(h.echelle).toBeCloseTo(2, 6);
    expect(h.motif[0].a).toBeCloseTo(75, 6);
    // le décalage entre deux traits garde sa longueur × 2
    expect(Math.hypot(h.motif[0].ox, h.motif[0].oy)).toBeCloseTo(Math.hypot(2.245, 2.245) * 2, 5);
  });
});
