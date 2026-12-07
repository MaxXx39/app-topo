// 0.440.0 (demande n° 116, Intermédiaire comme la 3D) : plans DXF dans la 3D avec leurs couleurs ; calques choisis dans
// la 3D seulement ; plans rangés par sous-dossier (une case pour tout le sous-dossier).
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { lirePlanDxf } from '../src/topo/dxf-plan.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

test.use({ viewport: { width: 1400, height: 900 } });

const E0 = 2600000, N0 = 1200000;
const L = [];
const ligne = (calque, couleur, pts) => {
  L.push('0', 'LWPOLYLINE', '8', calque, '62', String(couleur), '90', String(pts.length), '70', '0');
  for (const [x, y] of pts) L.push('10', (E0 + x).toFixed(3), '20', (N0 + y).toFixed(3));
};
ligne('BAT', 1, [[0, 0], [20, 0], [20, 20]]); // rouge
ligne('ROUTE', 5, [[-10, -5], [40, -5]]); // bleu
const DXF = ['0', 'SECTION', '2', 'ENTITIES', ...L, '0', 'ENDSEC', '0', 'EOF'].join('\r\n');

function fichierProjet() {
  const { plan } = lirePlanDxf(DXF, 'Plan rue');
  const projet = creerProjet('Calques 3D');
  projet.plansDxf = [{ id: 'p1', importeLe: '2026-12-07T10:00:00Z', ...plan, couleur: null, dejaCale: true, sousDossiers: ['Existant'] }];
  return Buffer.from(ecrireFichierProjet(projet));
}

test('3D : calques d\'un plan DXF (couleurs, cases) et sous-dossier', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { appli: 'web', mode: 'intermediaire' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'calques.topo.json', mimeType: 'application/json', buffer: fichierProjet() });
  await page.locator('#plan [data-action="vue-3d"]').first().click();
  const fenetre = page.locator('dialog.fenetre-vue3d[open]');
  const panneau = fenetre.locator('.panneau-3d');
  await expect(panneau).toContainText('Plan rue');
  // Sous-dossier : une case pour tout le sous-dossier.
  await expect(panneau.locator('.dossier-3d')).toContainText('Existant');
  // Calques : BAT et ROUTE, cochés, avec la couleur du DXF.
  const calques = panneau.locator('details.calques-3d');
  await expect(calques.locator('summary')).toContainText('2 / 2');
  await calques.locator('summary').click();
  const route = calques.locator('input[data-calque="ROUTE"]');
  await expect(route).toBeChecked();
  const couleurs = await calques.locator('.carre-legende').evaluateAll((l) => l.map((e) => getComputedStyle(e).backgroundColor));
  expect(new Set(couleurs).size).toBe(2); // deux couleurs différentes (rouge, bleu)
  await page.screenshot({ path: 'tests-ecran/tmp/calques-3d-1.png' });
  // Décocher ROUTE : seulement dans la 3D (le plan 2D garde son calque).
  await route.uncheck();
  await expect(panneau.locator('details.calques-3d summary')).toContainText('1 / 2');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('topo-vue3d')).calques3d.p1.ROUTE)).toBe(false);
  expect(await panneau.locator('details.calques-3d').evaluate((d) => d.open)).toBe(true); // reste déplié
  await panneau.locator('[data-action="calques-comme-plan"]').click();
  await expect(panneau.locator('details.calques-3d summary')).toContainText('2 / 2');
  // Case du sous-dossier : cache tout le sous-dossier.
  await panneau.locator('.dossier-3d input').uncheck();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('topo-vue3d')).cachees)).toContain('p:p1');
  await page.screenshot({ path: 'tests-ecran/tmp/calques-3d-2.png' });
  expect(erreurs).toEqual([]);
});
