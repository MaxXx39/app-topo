// 0.540.0 (n° 206) : la mise en page suit la forme de l'écran (portrait / paysage), pas l'appareil.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';

const paysage = (page) => page.evaluate(() => document.body.classList.contains('appli-windows'));

test('Topo Android : paysage = mise en page de la tablette Windows, et retour en portrait', async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 600 });
  const erreurs = await ouvrirTopo(page, { appli: 'android' });
  expect(await paysage(page)).toBe(true);
  await page.setViewportSize({ width: 600, height: 960 });
  await expect.poll(() => paysage(page)).toBe(false);
  await page.setViewportSize({ width: 960, height: 600 });
  await expect.poll(() => paysage(page)).toBe(true);
  expect(erreurs).toEqual([]);
});

test('Topo Tablette Windows : portrait = mise en page d\'Android', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 1280 });
  const erreurs = await ouvrirTopo(page, { appli: 'tablette-windows' });
  expect(await paysage(page)).toBe(false);
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect.poll(() => paysage(page)).toBe(true);
  expect(erreurs).toEqual([]);
});

test('Topo Bureau : inchangé (sans la marque, comme Topo Web)', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 1280 });
  await ouvrirTopo(page, { appli: 'bureau' });
  expect(await paysage(page)).toBe(false);
});

test('Téléphone Android couché : reste en portrait', async ({ page }) => {
  await page.setViewportSize({ width: 850, height: 400 });
  await ouvrirTopo(page, { appli: 'android' });
  expect(await paysage(page)).toBe(false);
});
