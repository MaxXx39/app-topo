// 0.530.0 (n° 199) : Stock : bouton « Fermer la ligne » dans le bandeau, « Lignes du levé » qui se replie (flèches ⌃ ⌄ sur
// Topo Android, languette sur Topo Tablette Windows), photo aérienne cochée d'office à l'export.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';
const etat = { connecte: true, recu: true, qualite: 4, libelleQualite: 'FIXE', nbSatellites: 22, ageCorrections: 1, inclinaisonPrete: true, autorise: true, precisionH: 0.01, precisionV: 0.01, position: { est: 2500000, nord: 1117000, altitude: 400 } };
for (const [appli, largeur, hauteur] of [['android', 600, 960], ['tablette-windows', 1280, 800]]) {
  test(`Stock (${appli}) : fermer la ligne, replier la liste, photo aérienne à l'export`, async ({ page }, info) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: largeur, height: hauteur });
    const erreurs = await ouvrirTopo(page, { appli, mode: 'intermediaire' });
    await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
    await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
    await page.locator('.tuile-appli[data-appli="stock"]').click();
    await page.getByRole('button', { name: '+ Nouveau stock' }).click();
    await page.locator('.fenetre-categorie-stock').getByRole('button', { name: 'Horizon B' }).click();
    await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
    const pts = [[0, 0, 400], [20, 0, 400.2], [20, 20, 400.1], [0, 20, 400], [5, 5, 403], [10, 5, 404], [10, 10, 405], [5, 10, 405]];
    await page.evaluate((e) => {
      window.__i = 0; window.AppliAndroid ??= {};
      window.AppliAndroid.prendrePoint = () => { const p = e.pts[Math.min(window.__i++, e.pts.length - 1)]; return JSON.stringify({ ok: true, point: { est: 2500000 + p[0], nord: 1117000 + p[1], altitude: p[2], qualite: 4, ageCorrections: 1, precisionH: 0.01, precisionV: 0.01 } }); };
      window.recevoirEtatRecepteur(e.etat);
    }, { etat, pts });
    const enreg = page.getByRole('button', { name: /^Enreg\./ });
    const b2 = page.locator('.bandeau-2-stock');
    for (let i = 0; i < 4; i++) { await enreg.click(); await expect(b2.locator('.controle-bandeau2')).toContainText(`${i + 1} pt`); }
    await page.locator('.role-stock[data-role="ligne"]').click();
    // Fermer la ligne : grisé avant 3 points (il dit pourquoi), puis il ferme et propose « Rouvrir ».
    const fermer = b2.locator('.fermer-ligne-bandeau2');
    await enreg.click();
    await expect(b2.locator('.ligne-bandeau2 em')).toContainText('1 pt');
    await expect(fermer).toHaveAttribute('aria-disabled', 'true');
    await fermer.click({ force: true });
    await expect(page.locator('.message-flottant, #message, [role="status"]').filter({ hasText: 'au moins 3 points' }).first()).toBeVisible();
    for (let i = 2; i <= 4; i++) { await enreg.click(); await expect(b2.locator('.ligne-bandeau2 em')).toContainText(`${i} pt`); }
    await fermer.click();
    await expect(b2.locator('.ligne-bandeau2 em')).toContainText('fermée');
    await expect(fermer).toHaveText('Rouvrir');
    await page.screenshot({ path: info.outputPath(`stock-${appli}-1.png`) });
    // Replier « Lignes du levé ».
    const liste = page.locator('#leve-direct .points-leve-stock');
    // Topo Android : la liste est repliée au départ (comme la liste des points de Lever) ; ⌃ la montre.
    if (appli === 'android') {
      await expect(liste.locator('.element-leve')).toHaveCount(0);
      await liste.locator('[data-action="monterA5"]').click();
    }
    await expect(liste.locator('.element-leve').first()).toBeVisible();
    const planAvant = (await page.locator('.panneau-plan').boundingBox());
    if (appli === 'android') {
      await liste.locator('[data-action="descendreA5"]').click();
      await expect(liste.locator('.element-leve')).toHaveCount(0);
      await expect(page.locator('.bandeaux-a5')).toBeVisible();
      await page.screenshot({ path: info.outputPath(`stock-${appli}-2.png`) });
      await liste.locator('[data-action="descendreA5"]').click();
      await expect(page.locator('.bandeaux-a5')).toBeHidden();
      await page.screenshot({ path: info.outputPath(`stock-${appli}-3.png`) });
      await liste.locator('[data-action="monterA5"]').click();
      await expect(page.locator('.bandeaux-a5')).toBeVisible();
      await liste.locator('[data-action="monterA5"]').click();
      // La liste revenue se voit vraiment (rien par-dessus) et reste au-dessus des bandeaux.
      await expect.poll(() => liste.locator('.element-leve').first().evaluate((e) => { const r = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(r.left + 20, r.top + r.height / 2)); })).toBe(true);
      const bas = (await liste.boundingBox());
      expect(bas.y + bas.height).toBeLessThanOrEqual((await page.locator('.bandeaux-a5').boundingBox()).y + 2);
      await page.screenshot({ path: info.outputPath(`stock-${appli}-4.png`) });
    } else {
      await liste.locator('.languette-points').click();
      await expect(liste.locator('.element-leve')).toHaveCount(0);
      await page.waitForTimeout(400);
      const planApres = (await page.locator('.panneau-plan').boundingBox());
      expect(planApres.width).toBeGreaterThan(planAvant.width + 100);
      await page.screenshot({ path: info.outputPath(`stock-${appli}-2.png`) });
      await liste.locator('.languette-points').click();
    }
    await expect(liste.locator('.element-leve').first()).toBeVisible();
    // Export : la photo aérienne est cochée d'office.
    await b2.locator('[data-action="exporterStock"]').click();
    const photo = page.locator('dialog[open] .categorie-export[data-cle="fond"] label', { hasText: 'Photo aérienne' }).locator('input');
    await expect(photo).toBeChecked();
    expect(erreurs).toEqual([]);
  });
}
