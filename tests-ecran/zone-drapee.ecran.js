// 0.421.0 (demande n° 83) : en 3D, une zone de plan de chantier colle à la surface Swisstopo (bosse au milieu) ;
// onglet « 3D » du bandeau : « Posée sur la surface (3D) ».
import { test, expect } from '@playwright/test';
import { ouvrirTopo, cliquer } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';
import { nouveauPlanChantier } from '../src/topo/plan-chantier.js';

test.use({ viewport: { width: 1280, height: 900 } });

/** Projet avec un terrain Swisstopo de 200 m × 200 m, une bosse de 8 m au milieu. */
function fichierProjet() {
  const points = [];
  const faces = [];
  const n = 21;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const e = i * 10 - 100, no = j * 10 - 100;
      points.push({ nom: `p${j * n + i}`, est: 2600000 + e, nord: 1200000 + no, altitude: 400 + 8 * Math.exp(-(e * e + no * no) / 1500) });
    }
  }
  for (let j = 0; j + 1 < n; j++) {
    for (let i = 0; i + 1 < n; i++) {
      const a = j * n + i;
      faces.push([a, a + 1, a + n + 1], [a, a + n + 1, a + n]);
    }
  }
  const projet = creerProjet('Zone drapée');
  projet.surfaces = [{ id: 'swiss', nom: 'Swisstopo', type: 'swisstopo', nature: 'terrain', nomFichier: '', points, faces }];
  // Plan de chantier « Posé » : une zone de 60 m × 60 m sur la bosse (pour l'essai 3D).
  const pcPose = nouveauPlanChantier('Posé');
  pcPose.objets = [{ id: 'z1', type: 'zone', categorie: 'installation', phase: pcPose.phaseActive, opacite: 60, points: [[2599970, 1199970], [2600030, 1199970], [2600030, 1200030], [2599970, 1200030]] }];
  projet.plansChantier = [pcPose];
  return Buffer.from(ecrireFichierProjet(projet));
}

test('Plans de chantier : la zone colle au terrain Swisstopo en 3D', async ({ page }) => {
  test.setTimeout(90_000);
  const erreurs = await ouvrirTopo(page, { mode: 'expert' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'zone.topo.json', mimeType: 'application/json', buffer: fichierProjet() });
  await page.locator('.tuile-appli[data-appli="plans-chantier"]').click();
  const pc = page.locator('dialog.page-chantier');
  await pc.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  // Le plan s'ouvre cadré sur la zone : toucher son milieu la choisit.
  const vue = await pc.locator('canvas').first().boundingBox();
  await cliquer(page, vue.x + vue.width / 2, vue.y + vue.height / 2);
  await pc.locator('[data-onglet-bandeau="3D"]').click();
  const choix = pc.locator('select[data-prop="surface3d"]');
  await expect(choix).toHaveCount(1);
  await expect(choix.locator('option').first()).toHaveText('Swisstopo (sinon la surface de référence)');
  await page.keyboard.press('Escape');
  await pc.locator('[data-action="vue3d"], button:has-text("3D")').first().click();
  await page.waitForTimeout(2000);
  if (process.env.IMAGES) await page.screenshot({ path: process.env.IMAGES });
  expect(erreurs).toEqual([]);
});
