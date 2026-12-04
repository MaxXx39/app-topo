// 0.421.0 (demande n° 79, Expert) : démolir un bâtiment swisstopo importé (2D et 3D), puis le remettre.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { dxfDesEmprises, maquetteDesBatiments } from '../src/topo/batiments.js';
import { lirePlanDxf } from '../src/topo/dxf-plan.js';
import { bornesMaquette } from '../src/topo/ifc.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

test.use({ viewport: { width: 800, height: 1280 } });

/** Projet avec le plan « Bâtiments » (2D) et « Bâtiments (3D) » : Bat-1, Bat-2, Bat-3, trois carrés de 10 m (Bat-2 au milieu). */
function fichierProjet() {
  const carre = (e) => [[e, 1200000], [e + 10, 1200000], [e + 10, 1200010], [e, 1200010]];
  const batiments = [2600000, 2600015, 2600030].map((e, i) => ({ nom: `Bat-${i + 1}`, anneau: carre(e), bas: 400, haut: 410, hauteur: 10 }));
  const { plan: plan2d } = lirePlanDxf(dxfDesEmprises(batiments), 'Bâtiments');
  const maquette = maquetteDesBatiments(batiments);
  const projet = creerProjet('Démolition');
  projet.plansDxf = [
    { id: 'p2d', importeLe: '2026-12-04T10:00:00Z', ...plan2d, couleur: '#f97316', dejaCale: true, batiments: true, clesBatiments: [] },
    { id: 'p3d', importeLe: '2026-12-04T10:00:00Z', nom: 'Bâtiments (3D)', origine: maquette.origine, bornes: bornesMaquette(maquette), calques: maquette.types.map((t) => ({ nom: t, couleur: '#94a3b8', visible: true })), contenu: { maquette }, compte: { objets: 3, ignores: {} }, ifc: { niveaux: [], schema: 'swissBUILDINGS3D', triangles: 36 }, dejaCale: true, batiments: true },
  ];
  return Buffer.from(ecrireFichierProjet(projet));
}

test('Démolir un bâtiment importé, puis le remettre', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { appli: 'android', mode: 'expert' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'demolition.topo.json', mimeType: 'application/json', buffer: fichierProjet() });
  await page.locator('button:visible', { hasText: /^\s*Plans\s*$/ }).first().click();
  const menu = page.locator('.bouton-engrenage[data-action="gerer-menu"][data-cle="plans:p2d"]');
  await menu.click();
  await page.locator('[data-action="demolir-batiment"]:visible').click();
  await expect(page.locator('.barre-demolition')).toContainText('Touche le bâtiment');

  // « Tout voir » : le milieu du plan est le milieu de Bat-2.
  await page.locator('#plan [data-action="tout-voir"]').first().click();
  const cadre = await page.locator('#plan .plan-cadre').boundingBox();
  await page.mouse.click(cadre.x + cadre.width / 2, cadre.y + cadre.height / 2);
  await page.locator('dialog[open] button[data-cle="oui"]').click();
  await expect(page.getByText('Bat-2 démoli')).toBeVisible();
  await page.locator('.barre-demolition [data-action="fin-demolition"]').click();
  // La 3D n'a plus que 2 bâtiments ; « Remettre (1) » (menu toujours ouvert) fait revenir Bat-2.
  const ligne3d = page.locator('[data-cle="plans:p3d"]').locator('xpath=ancestor::*[contains(@class, "ligne-gerer")][1]');
  await page.getByRole('button', { name: 'Démolition' }).click();
  await page.locator('button:visible', { hasText: /^\s*Plans\s*$/ }).first().click();
  if ((await menu.getAttribute('aria-expanded')) !== 'true') await menu.click();
  await expect(page.locator('[data-action="remettre-batiments"]')).toHaveCount(1);
  await expect(ligne3d).toContainText('2 objets');
  await page.locator('[data-action="remettre-batiments"]').evaluate((b) => b.click());
  await expect(page.getByText('1 bâtiment remis')).toBeVisible();
  await expect(ligne3d).toContainText('3 objets');
  expect(erreurs).toEqual([]);
});
