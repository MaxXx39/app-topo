// 0.419.0 (demande n° 87) : en Intermédiaire, la 1re ouverture de Lever dans un projet montre « Que lèves-tu ? »
// (pas de levé repris ou créé tout seul) ; « Continuer … » reprend le dernier levé.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';

test('Intermédiaire : 1re ouverture de Lever = « Que lèves-tu ? », puis « Continuer » reprend le levé', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { appli: 'android', mode: 'intermediaire' });
  await page.locator('.tuile-appli[data-appli="lever"]').click();
  await page.waitForTimeout(800);
  await expect(page.getByText('Que lèves-tu ?')).toBeVisible();
  await expect(page.locator('.bouton-continuer-leve')).toHaveCount(0);
  // Un levé stock est créé, puis on recharge Topo (nouvelle session) : Lever redemande.
  await page.locator('.bouton-nature[data-valeur="stock"]').click();
  const fenetre = page.locator('dialog[open]');
  if (await fenetre.count()) await fenetre.getByRole('button', { name: /OK|Valider|Enreg/ }).first().click();
  await expect(page.getByText('Que lèves-tu ?')).toBeHidden();
  await page.waitForTimeout(1500);
  await page.reload();
  await page.waitForTimeout(1500);
  const fenetreDepart = page.locator('dialog[open]');
  if (await fenetreDepart.count()) await fenetreDepart.getByText(/Continuer sur/).click();
  const tuile = page.locator('.tuile-appli[data-appli="lever"]');
  if (await tuile.count()) await tuile.click();
  await page.waitForTimeout(800);
  await expect(page.getByText('Que lèves-tu ?')).toBeVisible();
  const continuer = page.locator('.bouton-continuer-leve');
  await expect(continuer).toContainText('LV-');
  await expect(continuer).toContainText('Stock');
  await page.screenshot({ path: 'test-results/premier-leve.png' });
  await continuer.click();
  await expect(page.getByText('Que lèves-tu ?')).toBeHidden();
  expect(erreurs).toEqual([]);
});
