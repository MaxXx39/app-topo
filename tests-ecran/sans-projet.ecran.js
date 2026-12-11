// 0.526.0 (n° 194, Expert) : « Sans projet » dans la fenêtre du démarrage : on entre dans les applis avec un projet vide,
// qui n'est gardé sur l'appareil qu'à la première chose mise dedans.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';

const TXT = ['P1\t2500000.000\t1117000.000\t400.000', 'P2\t2500020.000\t1117000.000\t399.800'].join('\r\n');
const importer = async (page) => {
  await page.locator('input[data-champ="fichier-points"]').setInputFiles({ name: 'pts.txt', mimeType: 'text/plain', buffer: Buffer.from(TXT) });
  await page.locator('dialog[open] button', { hasText: 'Liste de points' }).click();
  await page.keyboard.press('Escape');
};
const nombreDeProjets = (page) => page.evaluate(() => new Promise((ok) => {
  const d = indexedDB.open('topo');
  d.onsuccess = () => { const b = d.result; const t = b.transaction(b.objectStoreNames[0]).objectStore(b.objectStoreNames[0]).count(); t.onsuccess = () => { b.close(); ok(t.result); }; };
}));

test('Sans projet (Expert) : bouton au démarrage, rien de gardé tant que le projet est vide', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const erreurs = await ouvrirTopo(page, { mode: 'expert', appli: 'web' });
  await importer(page); // un premier projet sur l'appareil, pour avoir la fenêtre du démarrage
  await page.waitForTimeout(700);
  const avant = await nombreDeProjets(page);
  await page.reload();
  const fenetre = page.locator('dialog[open]', { hasText: 'Que veux-tu faire ?' });
  await expect(fenetre).toBeVisible();
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/sans-projet-1.png' });
  await fenetre.getByRole('button', { name: /Sans projet/ }).click();
  // La page Applications, toutes les applis là, un projet sans nom vide.
  await expect(page.locator('.tuile-appli[data-appli="materiel"]')).toBeVisible();
  await expect(page.locator('.tuile-appli[data-appli="lever"]')).toBeVisible();
  await page.waitForTimeout(700);
  expect(await nombreDeProjets(page)).toBe(avant);
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/sans-projet-2.png' });
  // On y met quelque chose : il devient un vrai projet, gardé.
  await importer(page);
  await expect.poll(() => nombreDeProjets(page)).toBe(avant + 1);
  expect(erreurs).toEqual([]);
});

test('Sans projet : pas de bouton en Intermédiaire', async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 960 });
  await ouvrirTopo(page, { mode: 'intermediaire', appli: 'android' });
  await page.evaluate(() => new Promise((ok) => setTimeout(ok, 700)));
  await page.reload();
  const fenetre = page.locator('dialog[open]', { hasText: 'Que veux-tu faire ?' });
  await expect(fenetre).toBeVisible();
  await expect(fenetre.getByRole('button', { name: /Sans projet/ })).toHaveCount(0);
});
