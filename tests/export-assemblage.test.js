// 0.403.0 (demande n° 39) : nouvelle fenêtre Exporter : formats, catégories, un seul fichier.
// 0.404.0 (étape 2) : format Image, catégories des applis (Mesures rapides, Vues 3D, Plans de chantier).
import { describe, it, expect } from 'vitest';
import { jsPDF } from 'jspdf';
import { PDFDocument } from 'pdf-lib';
import { CATEGORIES_EXPORT, etatExport, selectionPossible, contenuDuNom, lireChoixExport, retenirChoixExport } from '../src/export/categories-export.js';
import { fusionnerDxf, calquesDeDxf, csvListesReunies, assemblerCsv, fusionnerPdf, etendueDxf, coupesACote } from '../src/export/assemblage.js';
import { genererDxf } from '../src/export/dxf.js';

const cat = (cle) => CATEGORIES_EXPORT.find((c) => c.cle === cle);
const expert = () => true;
const intermediaire = (niveau) => niveau !== 'expert';
const base = (niveau) => !niveau;

describe('formats et catégories', () => {
  it('grisé avec la raison, caché selon le mode', () => {
    expect(etatExport(cat('coupes'), null, 'csv', expert)).toEqual({ visible: true, possible: false, raison: 'pas en CSV' });
    expect(etatExport(cat('volumes'), null, 'csv', intermediaire)).toEqual({ visible: true, possible: false, raison: 'CSV : mode Expert' });
    expect(etatExport(cat('volumes'), null, 'csv', expert).possible).toBe(true);
    expect(etatExport(cat('implantations'), null, 'csv', intermediaire).visible).toBe(false);
    expect(etatExport(cat('listes'), null, 'pdf', base).visible).toBe(false);
    expect(etatExport(cat('controles'), null, 'pdf', base).possible).toBe(true);
    expect(etatExport(cat('volumes'), { id: 's', formats: ['dxf'] }, 'pdf', expert).raison).toBe('pas en PDF');
    expect(etatExport(cat('listes'), null, 'txt', expert).possible).toBe(true);
    expect(etatExport(cat('controles'), null, 'txt', expert).raison).toBe('pas en TXT');
  });
  it('0.404.0 : image, catégories des applis, élément seulement depuis son appli', () => {
    expect(etatExport(cat('coupes'), null, 'png', base).visible).toBe(false);
    expect(etatExport(cat('coupes'), null, 'png', intermediaire).possible).toBe(true);
    expect(etatExport(cat('coupes'), null, 'dxf', intermediaire).possible).toBe(true);
    expect(etatExport(cat('listes'), null, 'png', expert).raison).toBe('pas en image');
    expect(etatExport(cat('vues3d'), null, 'png', base).possible).toBe(true);
    expect(etatExport(cat('mesures'), null, 'png', expert).possible).toBe(false);
    expect(etatExport(cat('chantier'), null, 'pdf', intermediaire).visible).toBe(false);
    expect(etatExport(cat('chantier'), { id: 'c', raison: 'depuis Plans de chantier' }, 'pdf', expert)).toEqual({ visible: true, possible: false, raison: 'depuis Plans de chantier' });
    expect(etatExport(cat('chantier'), { id: 'c', raison: 'depuis Plans de chantier' }, 'csv', expert).raison).toBe('pas en CSV');
  });
  it('sélection : cases touchées, sinon comme le plan ; seulement le possible', () => {
    const categories = [
      { ...cat('listes'), elements: [{ id: 'a', defaut: true }, { id: 'b', defaut: false }] },
      { ...cat('coupes'), elements: [{ id: 'k', defaut: true }] },
    ];
    expect([...selectionPossible(categories, {}, 'pdf', expert)]).toEqual(['a', 'k']);
    expect([...selectionPossible(categories, { a: false, b: true }, 'csv', expert)]).toEqual(['b']);
    expect(contenuDuNom(categories, new Set(['a', 'k']))).toBe('points-coupes');
    expect(contenuDuNom(categories, new Set())).toBe('export');
  });
  it('choix retenu par projet', () => {
    const memoire = new Map();
    const stockage = { getItem: (k) => memoire.get(k) ?? null, setItem: (k, v) => memoire.set(k, v) };
    expect(lireChoixExport('p1', stockage)).toEqual({ format: null, coches: {} });
    retenirChoixExport('p1', { format: 'dxf', coches: { a: false } }, stockage);
    retenirChoixExport('p2', { format: 'pdf', coches: {} }, stockage);
    expect(lireChoixExport('p1', stockage)).toEqual({ format: 'dxf', coches: { a: false } });
  });
});

describe('un seul fichier', () => {
  const p = (nom, est, nord, altitude = 400) => ({ nom, est, nord, altitude });
  it('DXF : un calque par élément, calques laissés de côté', () => {
    const a = genererDxf({ points: [p('1', 2500000, 1117000), p('2', 2500010, 1117000)] });
    const b = genererDxf({ points: [p('9', 2500005, 1117005)], dessins: [{ ferme: false, lignes: true, points: [p('D1-1', 2500000, 1117000), p('D1-2', 2500003, 1117004)] }] });
    const texte = fusionnerDxf([{ texte: a, prefixe: 'LV-Stock 1' }, { texte: b, sans: ['POINTS', 'NOMS', 'ALTITUDES'] }]);
    const noms = calquesDeDxf(texte).map((c) => c.nom);
    expect(noms).toContain('LV-STOCK_1-POINTS');
    expect(noms).toContain('DESSINS');
    expect(noms).not.toContain('POINTS');
    expect(texte).not.toContain('\r\n8\r\nPOINTS\r\n'); // le point « 9 » du 2e morceau est laissé de côté
    expect(texte.match(/\r\n8\r\nLV-STOCK_1-POINTS\r\n/g)).toHaveLength(2);
    expect(texte).toContain('LV-STOCK_1-NOMS');
    expect(texte.trim().endsWith('EOF')).toBe(true);
  });
  it('CSV : une colonne « Liste », puis les autres tableaux', () => {
    const texte = csvListesReunies([{ nom: 'A', points: [p('1', 1, 2)] }, { nom: 'B', points: [p('2', 3, 4)] }]);
    const lignes = texte.trim().split('\r\n');
    expect(lignes).toHaveLength(3);
    expect(lignes[0].startsWith('Liste;Nom;')).toBe(true);
    expect(lignes[2].startsWith('B;2;')).toBe(true);
    expect(assemblerCsv([{ titre: 'Points', texte }])).toBe(texte);
    const deux = assemblerCsv([{ titre: 'Points', texte }, { titre: 'Contrôles', texte: 'x;y\r\n' }]);
    expect(deux.split('\r\n')[0]).toBe('Points');
    expect(deux).toContain('\r\n\r\nContrôles\r\nx;y\r\n');
  });
  it('PDF : les pages à la suite', async () => {
    const doc = (n) => {
      const d = new jsPDF();
      for (let i = 1; i < n; i++) d.addPage();
      return new Uint8Array(d.output('arraybuffer'));
    };
    const blob = await fusionnerPdf([doc(2), doc(1)]);
    const final = await PDFDocument.load(await blob.arrayBuffer());
    expect(final.getPageCount()).toBe(3);
  });
});

describe('coupes à côté du dessin MN95 (0.404.0)', () => {
  const p = (nom, est, nord, altitude = 400) => ({ nom, est, nord, altitude });
  it('posées 20 m à droite, même haut ; seules : laissées où elles sont', () => {
    const mn95 = genererDxf({ points: [p('1', 2500000, 1117000), p('2', 2500100, 1117050)] });
    const coupes = genererDxf({ points: [p('c1', 0, 0), p('c2', 30, 8)] });
    const posees = etendueDxf(coupesACote(coupes, [mn95]));
    const dessin = etendueDxf(mn95);
    expect(posees.minX).toBeCloseTo(dessin.maxX + 20, 3);
    expect(posees.maxY).toBeCloseTo(dessin.maxY, 3);
    expect(posees.maxX - posees.minX).toBeCloseTo(etendueDxf(coupes).maxX - etendueDxf(coupes).minX, 3);
    expect(coupesACote(coupes, [])).toBe(coupes);
  });
});

describe('étendue d\'un DXF avec des polylignes (0.404.0)', () => {
  it('le point d\'en-tête 0, 0 d\'une POLYLINE ne compte pas', () => {
    const texte = genererDxf({ points: [], dessins: [{ ferme: false, lignes: true, points: [{ nom: 'a', est: 2500000, nord: 1117000, altitude: 400 }, { nom: 'b', est: 2500010, nord: 1117005, altitude: 400 }] }] });
    const e = etendueDxf(texte);
    expect(e.minX).toBeGreaterThan(2499000);
    expect(e.minY).toBeGreaterThan(1116000);
  });
});
