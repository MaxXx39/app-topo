// 0.465.0 (n° 138, maquette E2) : Mesure rapide sur Topo Tablette Windows : accroches en colonne à gauche (GNSS en bleu,
// « point canne »), languette ‹ / › ; replié : colonne des chiffres (surface, périmètre, dernier côté, Δh, points).
import { test, expect } from '@playwright/test';
import { ouvrirTopo, cliquer } from './outils.js';

test.use({ viewport: { width: 1280, height: 800 } });

test('Mesure rapide (Tablette Windows) : accroches à gauche, bandeau replié avec les chiffres', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { mode: 'intermediaire', appli: 'tablette-windows' });
  const txt = ['1\t2500000.000\t1117000.000\t400.000', '2\t2500020.000\t1117000.000\t399.800', '3\t2500040.000\t1117000.000\t399.600', '4\t2500020.000\t1117010.000\t401.000'].join('\r\n');
  await page.locator('input[data-champ="fichier-points"]').setInputFiles({ name: 'cana.txt', mimeType: 'text/plain', buffer: Buffer.from(txt) });
  await page.locator('dialog[open] button', { hasText: 'Liste de points' }).click();
  await page.keyboard.press('Escape');
  await page.locator('.tuile-appli[data-appli="mesure"]').click();
  // Colonne d'accroches à gauche, toute la hauteur, sans défilement.
  const barre = page.locator('.barre-accroche-mesure');
  const b = await barre.boundingBox();
  expect(b.x).toBeLessThan(20);
  expect(b.height).toBeGreaterThan(450);
  expect(await barre.evaluate((x) => x.scrollHeight - x.clientHeight)).toBeLessThanOrEqual(1);
  const gnss = barre.locator('.accroche-gnss');
  if (await gnss.count()) {
    await expect(gnss).toContainText('point canne');
    expect(await gnss.evaluate((x) => getComputedStyle(x).backgroundColor)).toBe('rgb(37, 99, 235)');
  }
  // Trois points : 1, 2, 4 (100 m²).
  for (const [x, y] of [[702, 510], [968, 510], [968, 377]]) await cliquer(page, x, y);
  await expect(page.locator('#mesure-rapide')).toContainText('Points (3)');
  const largeurPlan = async () => (await page.locator('#plan .plan-cadre').boundingBox()).width;
  const avant = await largeurPlan();
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/mesure-deplie.png' });
  const languette = page.locator('.languette-mesure');
  await expect(languette).toHaveText('‹');
  await languette.click();
  const colonne = page.locator('.colonne-chiffres-mesure');
  await expect(colonne).toBeVisible();
  await expect(colonne).toContainText('100.000 m²');
  await expect(colonne).toContainText('Dernier côté');
  await expect(page.locator('.languette-mesure')).toHaveText('›');
  await expect.poll(largeurPlan).toBeGreaterThan(avant + 300);
  expect(await colonne.evaluate((c) => c.scrollWidth - c.clientWidth)).toBeLessThanOrEqual(0);
  await expect(barre).toBeVisible();
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/mesure-replie.png' });
  await page.locator('.languette-mesure').click();
  await expect(colonne).toHaveCount(0);
  await expect.poll(largeurPlan).toBeLessThan(avant + 50);
  expect(erreurs).toEqual([]);
});
