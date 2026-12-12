// 0.531.0 (n° 198, Intermédiaire) : lever un point entre 2 points d'une ligne déjà levée : il s'insère dans la ligne et
// prend le nom du point d'avant + a, b… (menu « Ligne en cours » › « Point entre 2 points »).
import { test, expect } from '@playwright/test';
import { ouvrirTopo, centrePoint } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';
const etat = { connecte: true, recu: true, qualite: 4, libelleQualite: 'FIXE', nbSatellites: 22, ageCorrections: 1, inclinaisonPrete: true, autorise: true, precisionH: 0.01, precisionV: 0.01, position: { est: 2500000, nord: 1117000, altitude: 400 } };
for (const [appli, largeur, hauteur] of [['android', 600, 960], ['tablette-windows', 1280, 800]]) {
  test(`Point entre 2 points d'une ligne (${appli})`, async ({ page }, info) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: largeur, height: hauteur });
    const erreurs = await ouvrirTopo(page, { appli, mode: 'intermediaire' });
    await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
    await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
    await page.locator('.tuile-appli[data-appli="stock"]').click();
    await page.getByRole('button', { name: '+ Nouveau stock' }).click();
    await page.locator('.fenetre-categorie-stock').getByRole('button', { name: 'Horizon B' }).click();
    await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
    // Contour (4), ligne (3), puis 2 points insérés entre le 1er et le 2e, puis un point au bout.
    const pts = [[0, 0, 400], [20, 0, 400.2], [20, 20, 400.1], [0, 20, 400], [5, 5, 403], [10, 5, 404], [10, 10, 405], [7, 5.2, 403.5], [8, 5.1, 403.8], [6, 12, 404]];
    await page.evaluate((e) => {
      window.__i = 0; window.AppliAndroid ??= {};
      window.AppliAndroid.prendrePoint = () => { const p = e.pts[Math.min(window.__i++, e.pts.length - 1)]; return JSON.stringify({ ok: true, point: { est: 2500000 + p[0], nord: 1117000 + p[1], altitude: p[2], qualite: 4, ageCorrections: 1, precisionH: 0.01, precisionV: 0.01 } }); };
      window.recevoirEtatRecepteur(e.etat);
    }, { etat, pts });
    const enreg = page.getByRole('button', { name: /^Enreg\./ });
    const b2 = page.locator('.bandeau-2-stock');
    const sousLigne = b2.locator('.ligne-bandeau2 em');
    for (let i = 0; i < 4; i++) { await enreg.click(); await expect(b2.locator('.controle-bandeau2')).toContainText(`${i + 1} pt`); }
    await page.locator('.role-stock[data-role="ligne"]').click();
    for (let i = 1; i <= 3; i++) { await enreg.click(); await expect(sousLigne).toContainText(`${i} pt`); }
    // Menu de la ligne › Point entre 2 points, puis (0.539.0, n° 203) on touche le tronçon 1 → 2 sur le plan et on confirme.
    await b2.locator('.ligne-bandeau2').click();
    await page.locator('dialog[open]').getByRole('button', { name: /Point entre 2 points/ }).click();
    await expect(page.locator('#barre-raccorder')).toContainText('touche la ligne');
    await page.waitForTimeout(300); // le plan se cadre sur les lignes du levé
    const [p1, p2] = [await centrePoint(page, 'S1-L1-1'), await centrePoint(page, 'S1-L1-2')];
    await page.mouse.click((p1.x + p2.x) / 2, (p1.y + p2.y) / 2);
    const confirmer = page.locator('dialog.fenetre-choix.en-bas[open]');
    await expect(confirmer).toContainText('entre S1-L1-1 et S1-L1-2');
    await expect(page.locator('#plan path.ligne-autres[style*="234, 88, 12"]')).toHaveCount(1); // tronçon en surbrillance
    await page.screenshot({ path: info.outputPath(`entre-${appli}-1.png`) });
    await confirmer.getByRole('button', { name: 'Oui, lever entre ces 2 points' }).click();
    await expect(sousLigne).toHaveText('entre S1-L1-1 et S1-L1-2');
    await expect(b2.locator('[data-action="nouvelleLigne"]')).toHaveText('Fin insertion');
    await expect(page.locator('input[data-champ="nom-point"]')).toHaveValue('S1-L1-1a');
    await enreg.click();
    await expect(sousLigne).toHaveText('entre S1-L1-1a et S1-L1-2');
    await page.screenshot({ path: info.outputPath(`entre-${appli}-2.png`) });
    await enreg.click();
    await expect(sousLigne).toHaveText('entre S1-L1-1b et S1-L1-2');
    // Fin insertion : retour au bout de la ligne, avec un numéro.
    await b2.locator('[data-action="nouvelleLigne"]').click();
    await expect(sousLigne).toContainText('5 pt');
    await expect(page.locator('input[data-champ="nom-point"]')).toHaveValue('S1-L1-4');
    await expect(b2.locator('[data-action="nouvelleLigne"]')).toHaveText('Fin de ligne');
    await enreg.click();
    await expect(sousLigne).toContainText('6 pt');
    // L'ordre dans la ligne : 1, 1a, 1b, 2, 3, 4.
    await page.screenshot({ path: info.outputPath(`entre-${appli}-3.png`) });
    expect(erreurs).toEqual([]);
  });
}
