// 0.518.0 (n° 169, essai du 11.12) : Point | Ligne en tête du 2e bandeau ; la nature dans le bandeau du point, à côté du type.
import { test, expect } from '@playwright/test';
import { ouvrirTopo, choisirType } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const etat = { connecte: true, recu: true, qualite: 4, libelleQualite: 'FIXE', nbSatellites: 22, ageCorrections: 1, inclinaisonPrete: true, autorise: true, precisionH: 0.01, precisionV: 0.01, position: { est: 2500000, nord: 1117000, altitude: 400 } };

for (const [appli, largeur, hauteur] of [['android', 600, 960], ['android', 800, 1280], ['tablette-windows', 1280, 800]]) {
  test(`Lever (${appli} ${largeur}) : Point | Ligne en tête du 2e bandeau, nature à côté du type`, async ({ page }) => {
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
    for (const type of ['Chambre', 'Tuyau']) {
      await choisirType(page, type);
      const b2 = page.locator('.bandeaux-a5 > .bandeau-2');
      // Point | Ligne : première case du 2e bandeau.
      await expect(b2.locator(':scope > :first-child')).toHaveClass(/case-role-a5/);
      await expect(b2.locator('.bouton-nature-a5')).toHaveCount(0);
      // La nature est dans le bandeau du point, à droite du type, sur la même rangée.
      const nature = page.locator('.bandeaux-a5 .b1-a5 .bouton-nature-a5');
      await expect(nature).toBeVisible();
      const bn = await nature.boundingBox();
      const bt = await page.locator('.bandeaux-a5 .case-type-bandeau').boundingBox();
      expect(bn.x).toBeGreaterThanOrEqual(bt.x + bt.width - 2);
      expect(Math.abs(bn.y + bn.height / 2 - (bt.y + bt.height / 2))).toBeLessThan(12);
      // Le 2e bandeau ne dépasse pas 2 lignes (n° 169, 0.507.0).
      expect((await b2.boundingBox()).height).toBeLessThan(140);
      if (process.env.CAPTURE) await page.screenshot({ path: `${process.env.CAPTURE}/b-${appli}-${largeur}-${type}.png` });
    }
    // Point | Ligne marche toujours.
    const role = page.locator('.bandeau-2 .case-role-a5');
    await role.locator('[data-role="isole"]').click();
    await expect(role.locator('button.actif')).toHaveText('Point');
    await role.locator('[data-role="ligne"]').click();
    await expect(role.locator('button.actif')).toHaveText('Ligne');
    // La fenêtre des natures reste dans l'écran.
    await page.locator('.bouton-nature-a5').click();
    const boite = await page.locator('.choix-natures-a5').boundingBox();
    expect(boite.x).toBeGreaterThanOrEqual(0);
    expect(boite.x + boite.width).toBeLessThanOrEqual(largeur);
    if (process.env.CAPTURE) await page.screenshot({ path: `${process.env.CAPTURE}/b-${appli}-${largeur}-natures.png` });
    expect(erreurs).toEqual([]);
  });
}
