// 0.403.0 (demande n° 39) : la nouvelle page Exporter : le format, puis « Quoi ? » par catégories, tout dans UN SEUL fichier.
import { test, expect } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';
import { ouvrirTopo } from './outils.js';

test.use({ viewport: { width: 800, height: 1280 } });

test('Exporter : format, liste par catégories, un seul fichier (PDF, DXF, CSV, TXT)', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { appli: 'android', mode: 'expert' });
  // Topo Android : le fichier passe par l'appli (enregistrerFichier) ; on le garde pour le lire.
  await page.evaluate(() => { window.AppliAndroid.enregistrerFichier = (nom, type, base64) => { window.__fichier = { nom, base64 }; }; });
  const txt = ['1\t2500000.000\t1117000.000\t400.000', '2\t2500010.000\t1117000.000\t401.000', '3\t2500010.000\t1117010.000\t402.000', '4\t2500000.000\t1117010.000\t401.500'].join('\r\n');
  await page.locator('input[data-champ="fichier-points"]').setInputFiles({ name: 'stock.txt', mimeType: 'text/plain', buffer: Buffer.from(txt) });
  await page.locator('dialog[open] button', { hasText: 'Liste de points' }).click();
  await page.getByRole('button', { name: 'Exporter', exact: true }).first().click();
  const page1 = page.locator('#exporter-projet');
  await expect(page1.locator('[data-format-export="pdf"]')).toHaveClass(/actif/);
  await expect(page1.locator('.categorie-export[data-cle="listes"]')).toContainText('stock');

  /** Exporter dans le format choisi, puis « Enregistrer » : rend { nom, octets }. */
  const exporter = async () => {
    await page.evaluate(() => { window.__fichier = null; });
    await page1.locator('[data-action="exporter"]').click();
    await page.locator('dialog.fenetre-export[open] button[data-cle="enregistrer"]').click();
    await expect.poll(() => page.evaluate(() => window.__fichier?.nom ?? ''), { timeout: 15_000 }).not.toBe('');
    const { nom, base64 } = await page.evaluate(() => window.__fichier);
    return { nom, octets: Buffer.from(base64, 'base64') };
  };

  // PDF : le plan des points, puis le tableau des points : 2 pages dans le même fichier.
  const pdf = await exporter();
  expect(pdf.nom).toMatch(/points_\d{4}-\d{2}-\d{2}\.pdf$/);
  expect((await PDFDocument.load(pdf.octets)).getPageCount()).toBeGreaterThanOrEqual(2);

  // CSV : les coupes et les contrôles n'existent pas en CSV : grisés avec la raison ; colonne « Liste ».
  await page1.locator('[data-format-export="csv"]').click();
  const csv = await exporter();
  expect(csv.nom).toMatch(/\.csv$/);
  expect(csv.octets.toString('utf8')).toContain('Liste;Nom;');

  // TXT (même tuile) : nom, Est, Nord, altitude.
  await page1.locator('[data-sous-format="txt"]').click();
  const texte = await exporter();
  expect(texte.octets.toString('utf8').split('\r\n')[0]).toBe('1\t2500000.000\t1117000.000\t400.000');

  // DXF : un calque par liste (« LV-STOCK…-POINTS »).
  await page1.locator('[data-format-export="dxf"]').click();
  const dxf = await exporter();
  expect(dxf.octets.toString('latin1')).toMatch(/-POINTS\r\n/);

  // Le format est retenu pour ce projet ; une case décochée aussi.
  await page1.locator('.categorie-export[data-cle="listes"] [data-element-export]').first().uncheck();
  const choix = await page.evaluate(() => JSON.parse(localStorage.getItem('topo-export-choix')));
  const retenu = Object.values(choix)[0];
  expect(retenu.format).toBe('dxf');
  expect(Object.values(retenu.coches)).toContain(false);
  expect(erreurs).toEqual([]);
});
