// 0.394.0 : Implanter le plan de chantier (Topo Android, Intermédiaire) : un coin d'un rectangle du plan de chantier,
// montré par le menu Plan, s'accroche dans Implanter › Point, et son contour se prend dans Implanter › Ligne.
import { test, expect } from '@playwright/test';
import { ouvrirTopo, cliquer } from './outils.js';

test.use({ viewport: { width: 1280, height: 900 } });

test('Topo Android, Intermédiaire : implanter un coin et un côté du plan de chantier', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { mode: 'expert' });
  await page.locator('.tuile-appli[data-appli="plans-chantier"]').click();
  const pc = page.locator('dialog.page-chantier');
  await pc.locator('[data-action="nouveau"]').click();
  await page.getByRole('button', { name: 'Plan d\'installation de chantier' }).click();
  await page.getByRole('button', { name: 'OK', exact: true }).click();
  await pc.locator('[data-outil="rectangle"]').first().click();
  for (const [x, y] of [[400, 400], [700, 400], [700, 600]]) await cliquer(page, x, y);
  await page.waitForTimeout(1500);
  // La même page, rouverte comme Topo Android (mêmes données de l'appareil).
  await page.addInitScript(() => {
    localStorage.setItem('topo-reglages', JSON.stringify({ mode: 'intermediaire' }));
    window.AppliAndroid = { prendrePoint() {}, choisirRecepteur() {}, deconnecterRecepteur() {}, lireReglagesCorrections() { return '{}'; }, enregistrerFichier() {}, versionApk() { return 'essai'; } };
  });
  await page.setViewportSize({ width: 800, height: 1280 });
  await page.reload();
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: /Continuer sur/ }).click();
  await page.waitForTimeout(800);
  await page.locator('.tuile-appli[data-appli="implanter"]').click();
  await page.waitForTimeout(800);
  await page.locator('.partie-sous').click();
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Point', exact: true }).click();
  await page.waitForTimeout(300);
  await page.locator('button.puce', { hasText: 'Plan' }).click();
  await page.waitForTimeout(300);
  await page.locator('[data-plan-chantier][data-reglage="visible"]').check();
  await page.locator('button.puce', { hasText: 'Plan' }).click();
  await page.getByRole('button', { name: 'Tout voir' }).click();
  await page.waitForTimeout(500);
  await page.locator('[data-action="choisirAccroche"][data-valeur="sommet"]').click();
  // Deux touchers un peu à côté du même coin : le même point (accroché au coin du rectangle).
  const coordonnees = page.locator('.coordonnees-choix .coord-en');
  await expect(async () => {
    await page.mouse.click(40, 715);
    await expect(coordonnees).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 10_000 });
  const premier = await coordonnees.textContent();
  await page.getByRole('button', { name: 'Retour' }).click();
  await page.mouse.click(24, 732);
  await expect(coordonnees).toBeVisible();
  expect(await coordonnees.textContent()).toBe(premier);
  // Implanter › Ligne : toucher le côté du haut du rectangle.
  await page.locator('.partie-sous').click();
  await page.getByRole('button', { name: 'Ligne', exact: true }).click();
  await page.mouse.click(400, 233);
  await expect(page.getByText(/Ligne DXF.*\(4 segments\)/).first()).toBeVisible(); // le contour fermé du rectangle
  expect(erreurs).toEqual([]);
});
