// 0.528.0 (n° 196, Expert) : Exporter › DXF › « Un bloc par point » : chaque point sort en bloc TOPO_POINT avec le nom et
// les infos cochées en attributs ; la case n'existe pas en Intermédiaire.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';

test.use({ viewport: { width: 600, height: 960 }, serviceWorkers: 'block' });

const TXT = 'A1\t2510800.000\t1142600.000\t415.000\r\nA2\t2510820.000\t1142600.000\t414.800\r\nA3\t2510820.000\t1142580.000\t414.600\r\n';

async function ouvrirDxf(page, mode) {
  const erreurs = await ouvrirTopo(page, { appli: 'android', mode });
  await page.evaluate(() => { window.AppliAndroid.enregistrerFichier = (nom, type, base64) => { window.__fichier = { nom, base64 }; }; });
  if (mode === 'expert') {
    await page.locator('input[data-champ="fichier-points"]').setInputFiles({ name: 'essai.txt', mimeType: 'text/plain', buffer: Buffer.from(TXT) });
    await page.locator('dialog[open] button', { hasText: 'Liste de points' }).click();
  }
  await page.getByRole('button', { name: 'Exporter', exact: true }).first().click();
  const fen = page.locator('#exporter-projet');
  await fen.locator('[data-format-export="dxf"]').click();
  return { erreurs, fen };
}

test('Exporter : DXF avec un bloc par point (Expert)', async ({ page }, info) => {
  const { erreurs, fen } = await ouvrirDxf(page, 'expert');
  await fen.locator('.categorie-export[data-cle="listes"] [data-element-export]').first().check();
  await fen.locator('.options-export summary').click();
  await fen.locator('[data-champ="dxf-blocs"]').check();
  await fen.locator('[data-champ="dxf-bloc-remarque"]').uncheck();
  await expect(fen.locator('[data-zone="resume-options"]')).toContainText('un bloc par point');
  await page.screenshot({ path: info.outputPath('blocs.png') });
  await fen.locator('[data-action="exporter"]').click();
  await page.locator('dialog.fenetre-export[open] button[data-cle="enregistrer"]').click();
  await expect.poll(() => page.evaluate(() => window.__fichier?.nom ?? '')).toMatch(/\.dxf$/);
  const lignes = Buffer.from(await page.evaluate(() => window.__fichier.base64), 'base64').toString('latin1').split('\r\n');
  expect(lignes.filter((l) => l === 'INSERT')).toHaveLength(3);
  expect(lignes.filter((l) => l === 'BLOCK')).toHaveLength(1);
  expect(lignes).toContain('TOPO_POINT');
  expect(lignes).toContain('ALTITUDE');
  expect(lignes).not.toContain('REMARQUE');
  expect(lignes).toContain('414.800');
  expect(erreurs).toEqual([]);
});

test('Exporter : pas de « bloc par point » en Intermédiaire', async ({ page }) => {
  const { fen } = await ouvrirDxf(page, 'intermediaire');
  await expect(fen.locator('[data-champ="dxf-blocs"]')).toBeHidden();
});
