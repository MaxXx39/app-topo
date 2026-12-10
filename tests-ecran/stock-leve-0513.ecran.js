// 0.513.0 (n° 158, maquette « Lever un stock » validée le 10.12) : catégorie en tuiles à la création, noms S1-C-1,
// S1-L1-1, S1-P-1, Ligne / Point grisés sans contour, point hors du contour refusé (case Contrôle), volume en direct.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const etat = { connecte: true, recu: true, qualite: 4, libelleQualite: 'FIXE', nbSatellites: 22, ageCorrections: 1, inclinaisonPrete: true, autorise: true, precisionH: 0.01, precisionV: 0.01, position: { est: 2500000, nord: 1117000, altitude: 400 } };

for (const [appli, largeur, hauteur] of [['android', 600, 960], ['tablette-windows', 1280, 800]]) {
  test(`Stock (${appli}) : catégorie, S1-C, contrôle, volume`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: largeur, height: hauteur });
    const erreurs = await ouvrirTopo(page, { appli, mode: 'intermediaire' });
    await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
    await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
    await page.locator('.tuile-appli[data-appli="stock"]').click();
    await page.getByRole('button', { name: '+ Nouveau stock' }).click();
    // Catégorie : 7 tuiles + « Nouvelle catégorie… ».
    const fenetre = page.locator('.fenetre-categorie-stock');
    await expect(fenetre.locator('.tuile-categorie-stock')).toHaveCount(8);
    await fenetre.getByRole('button', { name: 'Horizon B' }).click();
    await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
    const pts = [[0, 0, 400], [20, 0, 400.2], [20, 20, 400.1], [0, 20, 400], [50, 50, 403], [10, 10, 404], [12, 12, 405]];
    await page.evaluate((e) => {
      window.__i = 0;
      window.AppliAndroid ??= {};
      window.AppliAndroid.prendrePoint = () => { const p = e.pts[Math.min(window.__i++, e.pts.length - 1)]; return JSON.stringify({ ok: true, point: { est: 2500000 + p[0], nord: 1117000 + p[1], altitude: p[2], qualite: 4, ageCorrections: 1, precisionH: 0.01, precisionV: 0.01 } }); };
      window.recevoirEtatRecepteur(e.etat);
    }, { etat, pts });
    const b2 = page.locator('.bandeau-2-stock');
    await expect(b2.locator('.stock-bandeau2 b')).toHaveText('S1 · Horizon B');
    await expect(page.locator('.b1-stock [data-champ="nom-point"]')).toHaveValue('S1-C-1');
    // Ligne grisée tant que le contour n'a pas 3 points : elle dit pourquoi.
    await expect(page.locator('.role-stock[data-role="ligne"]')).toHaveAttribute('aria-disabled', 'true');
    await page.locator('.role-stock[data-role="ligne"]').click({ force: true });
    await expect(page.locator('.message-flottant, #message, [role="status"]').filter({ hasText: 'contour du stock' }).first()).toBeVisible();
    await expect(page.locator('.role-stock[data-role="contour"]')).toHaveClass(/actif/);
    const enreg = page.getByRole('button', { name: /^Enreg\./ });
    for (let i = 0; i < 4; i++) {
      await enreg.click();
      await expect(b2.locator('.controle-bandeau2')).toContainText(i >= 2 ? `Contour fermé · ${i + 1} pts` : `Contour : ${i + 1} pt`);
    }
    // Point hors du contour : refusé, dit dans Contrôle.
    await page.locator('.role-stock[data-role="isole"]').click();
    await expect(page.locator('.b1-stock [data-champ="nom-point"]')).toHaveValue('S1-P-1');
    await enreg.click();
    await expect(b2.locator('.controle-bandeau2 .pas-ok')).toContainText('Point hors du contour');
    // Ligne dans le contour : S1-L1-1, S1-L1-2 ; volume en direct.
    await page.locator('.role-stock[data-role="ligne"]').click();
    await expect(page.locator('.b1-stock [data-champ="nom-point"]')).toHaveValue('S1-L1-1');
    await enreg.click();
    await expect(page.locator('.b1-stock [data-champ="nom-point"]')).toHaveValue('S1-L1-2');
    await expect(b2.locator('.ligne-bandeau2 b')).toHaveText('S1-L1');
    await expect(b2.locator('.controle-bandeau2 .pas-ok')).toHaveCount(0);
    await expect(b2.locator('.volume-bandeau2 b')).toContainText('m³');
    // Les bandeaux restent dans l'écran.
    const boite = await page.locator('.bandeaux-a5').boundingBox();
    expect(boite.y + boite.height).toBeLessThanOrEqual(hauteur);
    expect(erreurs).toEqual([]);
  });
}
