// 0.419.0 (demande n° 87), 0.492.0 (n° 158) : en Intermédiaire, l'ouverture de Lever montre « + Nouveau levé » et la liste des
// levés du projet (pas de levé repris ou créé tout seul) ; toucher un levé de la liste le reprend, même après avoir relancé Topo.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';

test('Intermédiaire : ouverture de Lever = « + Nouveau levé » et la liste, qui reprend le levé', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { appli: 'android', mode: 'intermediaire' });
  await page.locator('.tuile-appli[data-appli="lever"]').click();
  await page.waitForTimeout(800);
  await expect(page.getByRole('button', { name: '+ Nouveau levé' })).toBeVisible();
  await expect(page.locator('.ligne-levee-ouverture')).toHaveCount(0);
  // Un levé est créé, puis on recharge Topo (nouvelle session) : Lever montre la liste.
  await page.getByRole('button', { name: '+ Nouveau levé' }).click();
  await page.locator('dialog[open]').getByRole('button', { name: 'Sans étiquette' }).click(); // 0.496.0 (n° 169)
  const fenetre = page.locator('dialog[open]');
  if (await fenetre.count()) await fenetre.getByRole('button', { name: /OK|Valider|Enreg/ }).first().click();
  await expect(page.locator('.ouverture-leve')).toHaveCount(0);
  await page.waitForTimeout(1500);
  await page.reload();
  await page.waitForTimeout(1500);
  const fenetreDepart = page.locator('dialog[open]');
  if (await fenetreDepart.count()) await fenetreDepart.getByText(/Continuer sur/).click();
  const tuile = page.locator('.tuile-appli[data-appli="lever"]');
  if (await tuile.count()) await tuile.click();
  await page.waitForTimeout(800);
  const ligne = page.locator('.ligne-levee-ouverture');
  await expect(ligne).toHaveCount(1);
  await expect(ligne).toContainText('LV-');
  await expect(ligne).not.toContainText('-Chantier'); // 0.505.0 (n° 169) : la date seule
  await ligne.click();
  await expect(page.locator('.ouverture-leve')).toHaveCount(0);
  expect(erreurs).toEqual([]);
});
