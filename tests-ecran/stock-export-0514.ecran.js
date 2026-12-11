// 0.514.0 (n° 158, étape 2) : appli Stock : bouton « 3D » (le stock seul, couleurs selon l'altitude) et « Exporter »
// (fenêtre Exporter commune réglée sur le stock : plan 2D, volume, image 3D ; PDF qui sort).
import { test, expect } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';
import { ouvrirTopo } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const etat = { connecte: true, recu: true, qualite: 4, libelleQualite: 'FIXE', nbSatellites: 22, ageCorrections: 1, inclinaisonPrete: true, autorise: true, precisionH: 0.01, precisionV: 0.01, position: { est: 2500000, nord: 1117000, altitude: 400 } };

for (const [appli, largeur, hauteur] of [['android', 600, 960], ['tablette-windows', 1280, 800]]) {
  test(`Stock (${appli}) : 3D du stock et Exporter`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: largeur, height: hauteur });
    const erreurs = await ouvrirTopo(page, { appli, mode: 'intermediaire' });
    await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
    await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
    await page.locator('.tuile-appli[data-appli="stock"]').click();
    await page.getByRole('button', { name: '+ Nouveau stock' }).click();
    await page.locator('.fenetre-categorie-stock').getByRole('button', { name: 'Grave' }).click();
    await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
    const pts = [[0, 0, 400], [20, 0, 400.2], [20, 20, 400.1], [0, 20, 400], [10, 10, 404]];
    await page.evaluate((e) => {
      window.__i = 0;
      window.AppliAndroid ??= {};
      window.AppliAndroid.prendrePoint = () => { const p = e.pts[Math.min(window.__i++, e.pts.length - 1)]; return JSON.stringify({ ok: true, point: { est: 2500000 + p[0], nord: 1117000 + p[1], altitude: p[2], qualite: 4, ageCorrections: 1, precisionH: 0.01, precisionV: 0.01 } }); };
      window.recevoirEtatRecepteur(e.etat);
    }, { etat, pts });
    const b2 = page.locator('.bandeau-2-stock');
    const bouton3d = b2.locator('[data-action="vue3dStock"]');
    await expect(bouton3d).toBeVisible();
    await expect(bouton3d).toHaveAttribute('aria-disabled', 'true');
    const enreg = page.getByRole('button', { name: /^Enreg\./ });
    for (let i = 0; i < 4; i++) await enreg.click();
    await page.locator('.role-stock[data-role="isole"]').click();
    await enreg.click();
    await expect(b2.locator('.volume-bandeau2 b')).toContainText('m³');
    await expect(bouton3d).not.toHaveAttribute('aria-disabled', 'true');
    // Les deux boutons tiennent dans l'écran.
    for (const b of [bouton3d, b2.locator('[data-action="exporterStock"]')]) {
      const boite = await b.boundingBox();
      expect(boite.x + boite.width).toBeLessThanOrEqual(largeur);
      expect(boite.height).toBeGreaterThanOrEqual(36);
    }
    // 3D : le stock seul.
    await bouton3d.click();
    const fen3d = page.locator('dialog.fenetre-vue3d[open]');
    await expect(fen3d.locator('.bandeau-seulement-3d')).toContainText('S1 · Grave');
    await page.screenshot({ path: `test-results/stock-3d-${appli}.png` });
    await fen3d.locator('[data-action="fermer"]').first().click();
    // Exporter : plan 2D du stock, volume et image 3D cochés ; le PDF sort.
    await b2.locator('[data-action="exporterStock"]').click();
    const fenetre = page.locator('dialog.fenetre-exporter[open]');
    await expect(fenetre).toBeVisible();
    await expect(fenetre.locator('input[data-element-export="vue3d:stock"]')).toBeChecked();
    // 0.530.0 (n° 199) : la photo aérienne est cochée d'office.
    await expect(fenetre.locator('input[data-element-export="fond:photo"]')).toBeChecked();
    // La suite vérifie le PDF de la 3D seule : on décoche la photo.
    await fenetre.locator('input[data-element-export="fond:photo"]').uncheck();
    await page.screenshot({ path: `test-results/stock-export-${appli}.png` });
    // Topo Android / Tablette Windows : le fichier est remis à l'appli (enregistrerFichier).
    await page.evaluate(() => { window.AppliAndroid.enregistrerFichier = (nom, type, base64) => { window.__fichier = { nom, base64 }; }; });
    await fenetre.locator('[data-action="exporter"]').click();
    const bouton = page.locator('dialog.fenetre-export[open] button[data-cle="enregistrer"]');
    await bouton.click({ timeout: 60_000 });
    await expect.poll(() => page.evaluate(() => window.__fichier?.nom ?? ''), { timeout: 60_000 }).toMatch(/vue-3d.*\.pdf$/);
    const octets = Buffer.from(await page.evaluate(() => window.__fichier.base64), 'base64');
    expect(octets.subarray(0, 5).toString()).toBe('%PDF-');
    await expect(page.locator('dialog.fenetre-vue3d[open]')).toHaveCount(0);
    // Le plan (volume), la liste des points et la vue 3D : 3 pages.
    expect((await PDFDocument.load(octets)).getPageCount()).toBe(3);
    expect(erreurs).toEqual([]);
  });
}
