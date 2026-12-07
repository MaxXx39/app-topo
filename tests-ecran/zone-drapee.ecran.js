// 0.421.0 (demande n° 83) : en 3D, une zone de plan de chantier colle à la surface Swisstopo (bosse au milieu) ;
// onglet « 3D » du bandeau : « Posée sur la surface (3D) ».
import { test, expect } from '@playwright/test';
import { ouvrirTopo, cliquer } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';
import { nouveauPlanChantier } from '../src/topo/plan-chantier.js';

test.use({ viewport: { width: 1280, height: 900 } });

const ZONE_MILIEU = [[2599970, 1199970], [2600030, 1199970], [2600030, 1200030], [2599970, 1200030]];

/** Projet avec un terrain Swisstopo de 200 m × 200 m, une bosse de 8 m au milieu (bosse = 0 : terrain plat). */
function fichierProjet({ zone = ZONE_MILIEU, bosse = 8 } = {}) {
  const points = [];
  const faces = [];
  const n = 21;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const e = i * 10 - 100, no = j * 10 - 100;
      points.push({ nom: `p${j * n + i}`, est: 2600000 + e, nord: 1200000 + no, altitude: 400 + bosse * Math.exp(-(e * e + no * no) / 1500) });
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
  pcPose.objets = [{ id: 'z1', type: 'zone', categorie: 'installation', phase: pcPose.phaseActive, opacite: 60, points: zone }];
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

// 0.441.0 (n° 119) : une zone sans matériau (« couleur du genre ») au fond du terrain restait cachée par lui.
test('Plans de chantier : une zone sans matériau au fond du terrain se voit en 3D', async ({ page }) => {
  test.setTimeout(90_000);
  const erreurs = await ouvrirTopo(page, { mode: 'expert' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  const coin = [[2600040, 1200040], [2600090, 1200040], [2600090, 1200090], [2600040, 1200090]];
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'zone.topo.json', mimeType: 'application/json', buffer: fichierProjet({ zone: coin, bosse: 0 }) });
  await page.locator('.tuile-appli[data-appli="plans-chantier"]').click();
  const pc = page.locator('dialog.page-chantier');
  await pc.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await pc.locator('[data-action="vue3d"], button:has-text("3D")').first().click();
  const toile = page.locator('dialog.fenetre-vue3d[open] canvas').first();
  await expect(toile).toBeVisible();
  await page.waitForTimeout(2000);
  // Pixels orange (couleur de la zone « Installation ») dans l'image de la 3D (terrain plat : une seule couleur).
  const image = (await toile.screenshot()).toString('base64');
  const orange = await page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement('canvas');
    [c.width, c.height] = [img.width, img.height];
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] > 170 && d[i + 1] > 60 && d[i + 1] < 150 && d[i + 2] < 110) n++;
    return n;
  }, image);
  if (process.env.IMAGES) await page.screenshot({ path: process.env.IMAGES });
  expect(orange).toBeGreaterThan(500);
  expect(erreurs).toEqual([]);
});
