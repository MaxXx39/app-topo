// 0.529.0 (n° 197, dès Base) : Implanter › Surface : toucher la coupe l'ouvre en grand (même fenêtre que le profil en long
// de la n° 193) : coupe 4 fois plus large autour de la canne, glisser, zoomer, « Hauteurs », ✕.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const E0 = 2500000, N0 = 1117000;
function fichierProjet() {
  const projet = creerProjet('Coupe');
  // Surface en pente : 400 à l'ouest, 404 à l'est, 40 m × 40 m.
  const points = [[0, 0, 400], [40, 0, 404], [40, 40, 404], [0, 40, 400]].map(([e, n, z], i) => ({ nom: `s${i}`, est: E0 + e, nord: N0 + n, altitude: z }));
  projet.surfaces = [{ id: 'pente', nom: 'Pente', type: 'landxml', nomFichier: '', points, faces: [[0, 1, 2], [0, 2, 3]] }];
  return Buffer.from(ecrireFichierProjet(projet));
}
const etat = (est, nord) => ({ connecte: true, recu: true, qualite: 4, libelleQualite: 'FIXE', nbSatellites: 25, ageCorrections: 0, inclinaisonPrete: false, autorise: true, precisionH: 0.01, precisionV: 0.02, position: { est, nord, altitude: 402.3 } });

for (const [appli, largeur, hauteur] of [['android', 600, 960], ['tablette-windows', 1280, 800]]) {
  test(`Implanter › Surface (${appli}) : la coupe en grand`, async ({ page }, info) => {
    await page.setViewportSize({ width: largeur, height: hauteur });
    const erreurs = await ouvrirTopo(page, { appli, mode: 'base' });
    await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
    await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'coupe.topo.json', mimeType: 'application/json', buffer: fichierProjet() });
    await page.locator('.tuile-appli[data-appli="implanter"]').click();
    await page.locator('.partie-sous').click();
    await page.locator('[data-nav="choix-sous"][data-cle="surface"]').click();
    await page.evaluate(() => {
      const liste = document.querySelector('#leve-direct select[data-champ="surface-controle"]');
      liste.value = 'pente';
      liste.dispatchEvent(new Event('change', { bubbles: true }));
    });
    // On marche vers l'est : la direction de marche oriente les coupes.
    for (let i = 0; i <= 8; i++) {
      await page.evaluate((e) => window.recevoirEtatRecepteur(e), etat(E0 + 18 + i * 0.5, N0 + 20));
      await page.waitForTimeout(120);
    }
    const petite = page.locator('#leve-direct [data-vivant^="coupe-"] svg.coupe-directe');
    await expect(petite).toBeVisible();
    await expect(page.locator('#leve-direct .agrandir-coupe')).toBeVisible();
    await petite.click({ position: { x: 60, y: 40 } });
    const fen = page.locator('dialog.fenetre-profil-grand[open]');
    await expect(fen.locator('[data-titre]')).toContainText('Coupe');
    await expect(fen.locator('[data-titre]')).toContainText('Pente');
    await expect(fen.locator('[data-lecture]')).toContainText('Canne : Z 402.300');
    await expect(fen.locator('[data-suivre]')).toBeHidden();
    await expect(fen.locator('svg.coupe-directe')).toBeVisible();
    // Le dessin tient dans la fenêtre au départ, et grossit avec « + ».
    const zone = await fen.locator('.zone-profil-grand').boundingBox();
    const avant = await fen.locator('svg.coupe-directe').boundingBox();
    expect(avant.width).toBeLessThanOrEqual(zone.width + 1);
    expect(avant.width).toBeGreaterThan(zone.width * 0.5);
    await fen.locator('[data-zoom="1.5"]').click();
    const apres = await fen.locator('svg.coupe-directe').boundingBox();
    expect(apres.width).toBeGreaterThan(avant.width * 1.4);
    // Glisser déplace le dessin.
    await page.mouse.move(zone.x + zone.width / 2, zone.y + zone.height / 2);
    await page.mouse.down();
    await page.mouse.move(zone.x + zone.width / 2 + 80, zone.y + zone.height / 2 + 30, { steps: 4 });
    await page.mouse.up();
    const glisse = await fen.locator('svg.coupe-directe').boundingBox();
    expect(Math.round(glisse.x - apres.x)).toBe(80);
    // Hauteurs : facteur suivant de la liste des coupes.
    await expect(fen.locator('[data-hauteurs]')).toHaveText('Hauteurs × 1');
    await fen.locator('[data-hauteurs]').click();
    await expect(fen.locator('[data-hauteurs]')).toHaveText('Hauteurs × 1,5');
    await page.screenshot({ path: info.outputPath(`coupe-grand-${appli}.png`) });
    await fen.locator('[data-fermer]').click();
    await expect(fen).toHaveCount(0);
    await expect(petite).toBeVisible();
    expect(erreurs).toEqual([]);
  });
}
