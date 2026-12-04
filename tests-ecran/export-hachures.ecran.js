// 0.395.0 : un plan DXF avec hachures, importé puis exporté (Plans › Exporter) : le fichier garde ses hachures
// (R2000 complet) et s'ouvre centré sur le dessin.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';

// Petit DXF R12 : un carré hachuré (ANSI31) près de 2 600 000 / 1 200 000.
const DXF = [
  '0', 'SECTION', '2', 'ENTITIES',
  '0', 'HATCH', '8', 'MURS', '62', '3', '10', '0', '20', '0', '30', '0', '2', 'ANSI31', '70', '0', '71', '0', '91', '1',
  '92', '2', '72', '1', '73', '1', '93', '4', '10', '2600000', '20', '1200000', '10', '2600020', '20', '1200000', '10', '2600020', '20', '1200010', '10', '2600000', '20', '1200010',
  '75', '1', '76', '1', '52', '0', '41', '1', '78', '1', '53', '45', '43', '0', '44', '0', '45', '-2.245', '46', '2.245', '79', '0', '98', '0',
  '0', 'ENDSEC', '0', 'EOF',
].join('\r\n');

test('Plan DXF hachuré : importé puis exporté, hachures gardées et vue centrée', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { appli: 'android', mode: 'expert' });
  // Sur Topo Android, le fichier passe par l'appli (enregistrerFichier) : on le garde pour le lire.
  await page.evaluate(() => { window.AppliAndroid.enregistrerFichier = (nom, type, base64) => { window.__fichier = { nom, base64 }; }; });
  await page.locator('button:visible', { hasText: /^\s*Plans\s*$/ }).first().click();
  await page.locator('input[data-champ="fichier-plan"]').setInputFiles({ name: 'hachure.dxf', mimeType: 'application/dxf', buffer: Buffer.from(DXF, 'latin1') });
  // Fenêtre du plan lu (nom, dossier, recalage) : OK.
  await page.locator('dialog[open] button[data-cle="ok"]').click();
  await page.locator('.bouton-engrenage[data-action="gerer-menu"][data-cle^="plans:"]').first().click();
  const bouton = page.locator('[data-action="exporter-plan"]').first();
  await expect(bouton).toBeAttached({ timeout: 10_000 });
  await bouton.evaluate((b) => b.click());
  // Fenêtre « Exporter » : Enregistrer (sur cet appareil).
  await page.locator('dialog[open] button[data-cle="enregistrer"]').click();
  await expect.poll(() => page.evaluate(() => window.__fichier?.nom ?? ''), { timeout: 10_000 }).toMatch(/\.dxf$/i);
  const texte = Buffer.from(await page.evaluate(() => window.__fichier.base64), 'base64').toString('latin1');
  expect(texte).toContain('AC1015');
  expect(texte).toContain('HATCH');
  expect(texte).toContain('*Model_Space');
  const l = texte.split('\r\n');
  const i = l.indexOf('*Active');
  expect(Number(l[l.indexOf('12', i) + 1])).toBeCloseTo(2600010, 0);
  expect(erreurs).toEqual([]);
});
