// 0.420.0 (demande n° 95) : un plan DXF du projet coché dans Exporter sort en fond du PDF.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';

test.use({ viewport: { width: 800, height: 1280 } });

// Petit DXF : une grille de lignes autour des points.
const lignes = [];
for (let i = 0; i <= 10; i++) {
  lignes.push('0', 'LINE', '8', 'GRILLE', '10', String(2500000 + i * 2), '20', '1117000', '11', String(2500000 + i * 2), '21', '1117020');
  lignes.push('0', 'LINE', '8', 'GRILLE', '10', '2500000', '20', String(1117000 + i * 2), '11', '2500020', '21', String(1117000 + i * 2));
}
const DXF = ['0', 'SECTION', '2', 'ENTITIES', ...lignes, '0', 'ENDSEC', '0', 'EOF'].join('\r\n');

test('Exporter : un plan DXF coché = fond du PDF', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { appli: 'android', mode: 'expert' });
  await page.evaluate(() => { window.AppliAndroid.enregistrerFichier = (nom, type, base64) => { window.__fichier = { nom, base64 }; }; });
  const txt = ['1\t2500002.000\t1117002.000\t400.000', '2\t2500018.000\t1117002.000\t401.000', '3\t2500018.000\t1117018.000\t402.000'].join('\r\n');
  await page.locator('input[data-champ="fichier-points"]').setInputFiles({ name: 'points.txt', mimeType: 'text/plain', buffer: Buffer.from(txt) });
  await page.locator('dialog[open] button', { hasText: 'Liste de points' }).click();
  await page.locator('input[data-champ="fichier-plan"]').setInputFiles({ name: 'grille.dxf', mimeType: 'application/dxf', buffer: Buffer.from(DXF, 'latin1') });
  await page.locator('dialog[open] button[data-cle="ok"]').click();
  // L'import ouvre le plan : retour à l'onglet Projet (nom du projet dans l'en-tête).
  await page.getByRole('button', { name: 'Projet sans nom' }).click();

  await page.getByRole('button', { name: 'Exporter', exact: true }).first().click();
  const page1 = page.locator('#exporter-projet');
  await expect(page1.locator('[data-format-export="pdf"]')).toHaveClass(/actif/);
  // Le plan est proposé en PDF (case active), décoché au départ.
  const casePlan = page1.locator('.categorie-export[data-cle="fond"] label', { hasText: 'grille' }).locator('[data-element-export]');
  await expect(casePlan).toBeEnabled();
  await expect(casePlan).not.toBeChecked();

  const exporter = async () => {
    await page.evaluate(() => { window.__fichier = null; });
    await page1.locator('[data-action="exporter"]').click();
    await page.locator('dialog.fenetre-export[open] button[data-cle="enregistrer"]').click();
    await expect.poll(() => page.evaluate(() => window.__fichier?.nom ?? ''), { timeout: 15_000 }).not.toBe('');
    return Buffer.from(await page.evaluate(() => window.__fichier.base64), 'base64');
  };
  const sans = await exporter();
  await casePlan.check();
  const avec = await exporter();
  // Le fond du plan est une image PNG dans le PDF : le fichier en a une de plus.
  const images = (octets) => (octets.toString('latin1').match(/\/Subtype\s*\/Image/g) ?? []).length;
  expect(images(avec)).toBeGreaterThan(images(sans));
  expect(erreurs).toEqual([]);
});
