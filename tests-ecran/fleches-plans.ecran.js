// 0.437.0 (demande n° 113) : les flèches qui déplient (types de plans, calques d'un plan, levés de « Points »)
// se voient mieux : rond foncé avec la flèche blanche ; « Calques » écrit à côté de la flèche d'un plan.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { lirePlanDxf } from '../src/topo/dxf-plan.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const E0 = 2500000, N0 = 1117000;
const L = [];
const ligne = (calque, pts) => {
  L.push('0', 'LWPOLYLINE', '8', calque, '62', '1', '90', String(pts.length), '70', '0');
  for (const [x, y] of pts) L.push('10', (E0 + x).toFixed(3), '20', (N0 + y).toFixed(3));
};
ligne('BAT', [[0, 0], [20, 0], [20, 15]]); ligne('ROUTE', [[-10, -5], [40, -5]]);
const DXF = ['0', 'SECTION', '2', 'ENTITIES', ...L, '0', 'ENDSEC', '0', 'EOF'].join('\r\n');

test('Plan : flèches de dépliage bien visibles (Topo Android, portrait)', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 1280 });
  const erreurs = await ouvrirTopo(page, { appli: 'android', mode: 'base' });
  const { plan } = lirePlanDxf(DXF, 'Plan rue');
  const projet = creerProjet('Rue');
  projet.plansDxf = [{ id: 'p1', importeLe: '2026-12-07T10:00:00Z', ...plan, couleur: null, dejaCale: true }];
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'rue.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(projet)) });
  await page.locator('.tuile-appli[data-appli="plan"]').click();
  await page.locator('#plan [data-action="plans-dxf"]').first().click();
  const menu = page.locator('#plan .menu-plans-dxf:not(.menu-listes-points)').first();
  await expect(menu).toBeVisible();
  // Le type « Importés » se déplie s'il est fermé, puis la flèche « Calques » du plan.
  const type = menu.locator('details.categorie-affichage').first();
  if (!(await type.evaluate((d) => d.open))) await type.locator('summary').click({ position: { x: 200, y: 10 } });
  const fleche = menu.locator('[data-deplier-plan="p1"]');
  await expect(fleche).toBeVisible();
  await expect(fleche).toContainText('Calques');
  // Assez grande pour le doigt et foncée (pas un petit signe gris).
  const boite = await fleche.boundingBox();
  expect(boite.height).toBeGreaterThanOrEqual(30);
  expect(await fleche.evaluate((b) => getComputedStyle(b).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)');
  await page.screenshot({ path: 'tests-ecran/tmp/fleches-plans-1.png' });
  await fleche.click();
  await expect(menu.locator('.calques-dxf-menu')).toBeVisible();
  await page.screenshot({ path: 'tests-ecran/tmp/fleches-plans-2.png' });
  // Téléphone : le bouton « Calques » reste dans le menu.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  const b = await fleche.boundingBox(), m = await menu.boundingBox();
  expect(b.x + b.width).toBeLessThanOrEqual(m.x + m.width + 1);
  await page.screenshot({ path: 'tests-ecran/tmp/fleches-plans-3.png' });
  // « Points » : les levés ont aussi la flèche ronde (même style).
  await page.locator('#plan [data-action="listes-points"]').first().click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'tests-ecran/tmp/fleches-plans-4.png' });
  expect(erreurs).toEqual([]);
});
