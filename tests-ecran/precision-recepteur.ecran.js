// 0.418.0 (demande du 04.12) : la règle des 3,5 cm est désactivée. Un récepteur FIXE qui annonce une précision
// H 0.125 / V 0.200 (cas du RS4) reste FIXE ; la précision est seulement affichée.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';

test('Récepteur fixe avec précision annoncée 0.125 / 0.200 : reste FIXE, pas AUTONOME', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { appli: 'android', mode: 'intermediaire' });
  await page.locator('.tuile-appli[data-appli="mesure"]').click();
  await page.waitForTimeout(800);
  await page.evaluate(() => window.recevoirEtatRecepteur({
    connecte: true, recu: true, qualite: 4, libelleQualite: 'FIXE', nbSatellites: 25, ageCorrections: 0,
    inclinaisonPrete: true, autorise: true, precisionH: 0.125, precisionV: 0.2,
    position: { est: 2500000, nord: 1118000, altitude: 415.811 },
  }));
  const bandeau = page.locator('.bandeaux-recepteur').first();
  await expect(bandeau).toContainText('H 0.125 V 0.200');
  await expect(bandeau).not.toContainText('AUTONOME');
  await expect(bandeau).toContainText('FIXE');
  await page.screenshot({ path: 'test-results/precision-recepteur.png' });
  expect(erreurs).toEqual([]);
});
