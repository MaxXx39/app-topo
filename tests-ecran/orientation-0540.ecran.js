// 0.540.0 (n° 206) : la mise en page suit la forme de l'écran (portrait / paysage), pas l'appareil.
import { test, expect } from '@playwright/test';
import { ouvrirTopo, choisirType } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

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

// 0.542.0 (n° 206 étape 2) : Lever en paysage sur Topo Android (960 × 600) : bandeau du point sur une rangée, le plan garde de la place.
test('Topo Android couché : bandeaux de Lever sur une rangée, plan plus haut', async ({ page }) => {
  const etat = { connecte: true, recu: true, qualite: 4, libelleQualite: 'FIXE', nbSatellites: 22, ageCorrections: 1, inclinaisonPrete: true, autorise: true, precisionH: 0.01, precisionV: 0.01, position: { est: 2500000, nord: 1117000, altitude: 400 } };
  await page.setViewportSize({ width: 960, height: 600 });
  const erreurs = await ouvrirTopo(page, { appli: 'android' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
  await page.locator('.tuile-appli[data-appli="lever"]').click();
  await page.getByRole('button', { name: '+ Nouveau levé' }).click();
  await page.locator('dialog[open]').getByRole('button', { name: 'Sans étiquette' }).click();
  await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
  await page.evaluate((e) => window.recevoirEtatRecepteur(e), etat);
  await choisirType(page, 'Libre', null);
  const b1 = page.locator('#leve-direct .bandeaux-a5 .b1-a5');
  await expect(b1).toBeVisible();
  expect((await b1.boundingBox()).height).toBeLessThan(100);
  // Retour en portrait : bandeau du point sur deux étages, comme avant.
  await page.setViewportSize({ width: 600, height: 960 });
  await expect.poll(async () => (await b1.boundingBox()).height).toBeGreaterThan(120);
  expect(erreurs).toEqual([]);
});
