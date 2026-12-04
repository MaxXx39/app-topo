// 0.425.0 (demande n° 90, variante A) : Topo Tablette Windows, Implanter › Ligne : tant qu'on n'a pas touché la ligne, le plan
// prend presque tout l'écran (accroches dans une bande à gauche) ; « ✕ Fini » remet le panneau de gauche.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { lirePlanDxf } from '../src/topo/dxf-plan.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const E0 = 2500000, N0 = 1117000;
const L = [];
const ligne = (pts) => {
  L.push('0', 'LWPOLYLINE', '8', 'ROUTE', '62', '7', '90', String(pts.length), '70', '0');
  for (const [x, y] of pts) L.push('10', (E0 + x).toFixed(3), '20', (N0 + y).toFixed(3));
};
ligne([[-10, 0], [110, 0]]); ligne([[-10, 12], [110, 12]]); ligne([[0, 30], [100, 50]]);
const DXF = ['0', 'SECTION', '2', 'ENTITIES', ...L, '0', 'ENDSEC', '0', 'EOF'].join('\r\n');

test.use({ viewport: { width: 1280, height: 800 } });

test('Tablette Windows : plan agrandi pendant le choix d\'une ligne, « ✕ Fini »', async ({ page }) => {
  test.setTimeout(60_000);
  const erreurs = await ouvrirTopo(page, { appli: 'tablette-windows', mode: 'intermediaire' });
  const { plan } = lirePlanDxf(DXF, 'Plan rue');
  const projet = creerProjet('Rue');
  projet.plansDxf = [{ id: 'p1', importeLe: '2026-12-04T10:00:00Z', ...plan, couleur: null, dejaCale: true }];
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'rue.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(projet)) });
  await page.locator('.tuile-appli[data-appli="implanter"]').click();
  // Sous-application « Ligne » (bouton de la bande du bas).
  await page.locator('.partie-sous').click();
  await page.getByRole('button', { name: 'Ligne', exact: true }).click();
  const invite = page.locator('.invite-selection-plan');
  await expect(invite).toBeVisible();
  await expect(invite).toContainText('Touche une ligne sur le plan');
  // Le plan prend presque toute la largeur ; les accroches sont dans la bande à gauche, visibles.
  await expect.poll(async () => (await page.locator('#plan .plan-cadre').boundingBox()).width).toBeGreaterThan(1000);
  const accroche = page.locator('.barre-accroche .bouton-accroche').first();
  await expect(accroche).toBeVisible();
  expect((await accroche.boundingBox()).x).toBeLessThan(40);
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/plan-agrandi-windows.png' });
  // « ✕ Fini » : le panneau de gauche revient (le plan rétrécit), l'invitation reste dans le panneau.
  await invite.locator('[data-action="finiPlanAgrandi"]').click();
  await expect(page.locator('.invite-selection-plan')).toHaveCount(0);
  await expect.poll(async () => (await page.locator('#plan .plan-cadre').boundingBox()).width).toBeLessThan(700);
  expect(erreurs).toEqual([]);
});
