// 0.456.0 (demande n° 130, maquette B) : Topo Web : quand une nouvelle version a pris la main (service worker), la pastille
// bleue « Mettre à jour · x.y.z » apparaît dans l'en-tête ; la toucher recharge la page. Rien dans Topo Android.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { readFileSync } from 'node:fs';

const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf-8'));

test.use({ viewport: { width: 1280, height: 800 } });
test('Topo Web : pastille « Mettre à jour » après une nouvelle version', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { appli: 'web' });
  const pastille = page.locator('#pastille-maj-site');
  await expect(pastille).toBeHidden();
  // Le service worker prend la main au 1er passage : pas de pastille. On recharge pour partir avec un service worker actif.
  await page.waitForFunction(() => Boolean(navigator.serviceWorker?.controller), null, { timeout: 20000 });
  await expect(pastille).toBeHidden();
  await page.reload();
  await page.waitForFunction(() => Boolean(navigator.serviceWorker?.controller));
  await page.getByRole('button', { name: /Continuer sur/ }).click(); // après un rechargement : « Que veux-tu faire ? »
  // Nouvelle version qui prend la main (simulée).
  await page.evaluate(() => navigator.serviceWorker.dispatchEvent(new Event('controllerchange')));
  await expect(pastille).toBeVisible();
  await expect(pastille).toHaveText(`Mettre à jour · ${version}`);
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/maj-site.png' });
  // Toucher : le projet est enregistré puis la page se recharge (de nouveau « Que veux-tu faire ? »).
  await pastille.click();
  await expect(page.getByRole('button', { name: /Continuer sur/ })).toBeVisible();
  await expect(page.locator('#pastille-maj-site')).toBeHidden();
  expect(erreurs).toEqual([]);
});

test('Topo Android : pas de pastille « Mettre à jour » du site', async ({ page }) => {
  await ouvrirTopo(page, { appli: 'android' });
  await page.evaluate(() => navigator.serviceWorker?.dispatchEvent(new Event('controllerchange')));
  await page.waitForTimeout(500);
  await expect(page.locator('#pastille-maj-site')).toBeHidden();
});
