// 0.509.0 (demande du 10.12) : en arrivant dans Lever, aucun type n'est choisi ; Enreg. refuse le point et ouvre la liste
// des types tant qu'il n'y en a pas.
import { test, expect } from '@playwright/test';
import { ouvrirTopo, choisirNature } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const etat = { connecte: true, recu: true, qualite: 4, libelleQualite: 'FIXE', nbSatellites: 22, ageCorrections: 1, inclinaisonPrete: true, autorise: true, precisionH: 0.01, precisionV: 0.01, position: { est: 2500000, nord: 1117000, altitude: 400 } };

for (const [appli, largeur, hauteur] of [['android', 600, 960], ['tablette-windows', 1280, 800]]) {
  test(`Lever (${appli}) : pas de type au départ, point refusé sans type`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: hauteur });
    const erreurs = await ouvrirTopo(page, { appli, mode: 'intermediaire' });
    await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
    await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
    await page.locator('.tuile-appli[data-appli="lever"]').click();
    await page.getByRole('button', { name: '+ Nouveau levé' }).click();
    await page.locator('dialog[open]').getByRole('button', { name: 'Sans étiquette' }).click();
    await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
    await page.evaluate((e) => {
      window.AppliAndroid ??= {};
      window.AppliAndroid.prendrePoint = () => JSON.stringify({ ok: true, point: { est: 2500001, nord: 1117000, altitude: 400, qualite: 4, ageCorrections: 1, precisionH: 0.01, precisionV: 0.01 } });
      window.recevoirEtatRecepteur(e);
    }, etat);
    const caseType = page.locator('.bandeaux-a5 .case-type-bandeau');
    await expect(caseType).toContainText('Choisir le type');
    await expect(page.locator('.bandeaux-a5 > .bandeau-2')).toHaveCount(0);
    if (process.env.IMAGES) await page.waitForTimeout(800);
    if (process.env.IMAGES) await page.screenshot({ path: `tests-ecran/tmp/sans-type-${appli}.png` });
    // Enreg. : refusé, la fenêtre des types s'ouvre.
    await page.locator('.zone-levee .relais-prendre').click();
    await expect(page.locator('dialog.fenetre-type-leve[open]')).toBeVisible();
    await page.locator('.fenetre-type-leve button', { hasText: 'Chambre' }).first().click();
    await choisirNature(page); // 0.536.0 (n° 201 R5) : nature à choisir
    await expect(caseType).toContainText('Chambre');
    await page.locator('.zone-levee .relais-prendre').click();
    await expect(page.locator('#leve-direct .points-leve-chantier')).toContainText('(1)');
    expect(erreurs).toEqual([]);
  });
}
