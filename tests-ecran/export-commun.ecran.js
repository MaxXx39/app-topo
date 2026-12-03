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

// 0.404.0 (demande n° 39, étape 2) : depuis une appli, la même fenêtre Exporter, déjà réglée sur ce qu'on regarde.
test('Exporter depuis une liste (Gérer) : la fenêtre commune, seulement cette liste cochée ; format Image', async ({ page }) => {
  // Expert pour importer les listes (le bouton Exporter de Gérer est là dès Intermédiaire).
  const erreurs = await ouvrirTopo(page, { appli: 'android', mode: 'expert' });
  await page.evaluate(() => { window.AppliAndroid.enregistrerFichier = (nom, type, base64) => { window.__fichier = { nom, base64 }; }; });
  const ligne = (n, e, no) => `${n}\t${e}\t${no}\t400.000`;
  for (const [nom, decal, prefixe] of [['stock.txt', 0, 'S'], ['terrain.txt', 50, 'T']]) {
    const txt = [ligne(`${prefixe}1`, 2500000 + decal, 1117000), ligne(`${prefixe}2`, 2500010 + decal, 1117000), ligne(`${prefixe}3`, 2500010 + decal, 1117010)].join('\r\n');
    await page.locator('input[data-champ="fichier-points"]').setInputFiles({ name: nom, mimeType: 'text/plain', buffer: Buffer.from(txt) });
    await page.locator('dialog[open] button', { hasText: 'Liste de points' }).click();
  }
  const applis = page.locator('.grille-parties-projet button', { hasText: 'Liste de points' });
  if (await applis.isVisible()) await applis.click();
  await page.locator('[data-action="gerer-ouvrir"]').click();
  await page.locator('.bouton-engrenage[aria-label*="terrain"]').click();
  await page.locator('[data-action="exporter-liste"]:visible').first().click();
  const fenetre = page.locator('dialog.fenetre-exporter[open]');
  await expect(fenetre.locator('.barre-exporter')).toContainText('Exporter');
  // Seulement « terrain » coché.
  const cases = fenetre.locator('.categorie-export[data-cle="listes"] [data-element-export]');
  await expect(cases).toHaveCount(2);
  await expect(fenetre.locator('.categorie-export[data-cle="listes"] label', { hasText: 'terrain' }).locator('input')).toBeChecked();
  await expect(fenetre.locator('.categorie-export[data-cle="listes"] label', { hasText: 'stock' }).locator('input')).not.toBeChecked();
  // Format Image : une liste de points n'existe pas en image (grisée avec la raison).
  await fenetre.locator('[data-format-export="png"]').click();
  await expect(fenetre.locator('.categorie-export[data-cle="listes"] .raison-export')).toHaveText('pas en image');
  // CSV : seulement la liste « terrain » (colonne « Liste »).
  await fenetre.locator('[data-format-export="csv"]').click();
  await fenetre.locator('[data-action="exporter"]').click();
  await page.locator('dialog.fenetre-export[open] button[data-cle="enregistrer"]').click();
  await expect.poll(() => page.evaluate(() => window.__fichier?.nom ?? ''), { timeout: 15_000 }).toMatch(/\.csv$/);
  const csv = Buffer.from(await page.evaluate(() => window.__fichier.base64), 'base64').toString('utf8');
  expect(csv).toContain('terrain');
  expect(csv).not.toContain('stock');
  // Rien n'est retenu pour la page Exporter du projet.
  expect(await page.evaluate(() => localStorage.getItem('topo-export-choix'))).toBeNull();
  await fenetre.locator('[data-fermer-exporter]').click();
  await expect(page.locator('dialog.fenetre-exporter')).toHaveCount(0);
  expect(erreurs).toEqual([]);
});

// 0.405.0 (étape 3) : le « ⇩ CSV » du Métré passe par la même fenêtre (catégorie « Métré »).
test('Métré : CSV par la fenêtre Exporter commune', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { appli: 'android', mode: 'intermediaire' });
  await page.evaluate(() => { window.AppliAndroid.enregistrerFichier = (nom, type, base64) => { window.__fichier = { nom, base64 }; }; });
  await page.locator('.tuile-appli[data-appli="metre"]').click();
  await page.locator('dialog[open] [data-action="ajouter"]').click();
  await page.locator('dialog[open] [data-action="csv"]').click();
  const fenetre = page.locator('dialog.fenetre-exporter[open]');
  await expect(fenetre.locator('[data-format-export="csv"]')).toHaveClass(/actif/);
  await expect(fenetre.locator('.categorie-export[data-cle="metre"] [data-element-export]')).toBeChecked();
  await fenetre.locator('[data-action="exporter"]').click();
  await page.locator('dialog.fenetre-export[open] button[data-cle="enregistrer"]').click();
  await expect.poll(() => page.evaluate(() => window.__fichier?.nom ?? ''), { timeout: 15_000 }).toMatch(/metre_\d{4}-\d{2}-\d{2}\.csv$/);
  const csv = Buffer.from(await page.evaluate(() => window.__fichier.base64), 'base64').toString('utf8');
  expect(csv).toContain('"Désignation"');
  expect(erreurs).toEqual([]);
});
