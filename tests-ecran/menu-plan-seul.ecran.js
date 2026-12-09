// 0.461.0 (demande n° 133) : sur le menu (page Applications), le plan est seul : rien de l'appli quittée (ligne à implanter,
// flèches d'écart, case « Voir toute la ligne ») ; tout revient en rouvrant l'appli.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { lirePlanDxf } from '../src/topo/dxf-plan.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const E0 = 2500000, N0 = 1117000;
const L = ['0', 'LWPOLYLINE', '8', 'CANA', '62', '1', '90', '2', '70', '0', '10', String(E0), '20', String(N0), '10', String(E0 + 60), '20', String(N0)];
const DXF = ['0', 'SECTION', '2', 'ENTITIES', ...L, '0', 'ENDSEC', '0', 'EOF'].join('\r\n');
const etat = (est, nord) => ({ connecte: true, recu: true, qualite: 4, libelleQualite: 'FIXE', nbSatellites: 22, ageCorrections: 1, inclinaisonPrete: true, autorise: true, precisionH: 0.01, precisionV: 0.01, position: { est, nord, altitude: 400 } });

test.use({ viewport: { width: 1280, height: 800 } });

test('Menu : le plan seul, sans la ligne d\'Implanter ; elle revient dans Implanter', async ({ page }) => {
  test.setTimeout(60_000);
  const erreurs = await ouvrirTopo(page, { appli: 'tablette-windows', mode: 'intermediaire' });
  const { plan } = lirePlanDxf(DXF, 'Plan cana');
  const projet = creerProjet('Cana');
  projet.plansDxf = [{ id: 'p1', importeLe: '2026-12-04T10:00:00Z', ...plan, couleur: null, dejaCale: true }];
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'cana.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(projet)) });
  await page.locator('.tuile-appli[data-appli="implanter"]').click();
  await page.locator('.partie-sous').click();
  await page.getByRole('button', { name: 'Ligne', exact: true }).click();
  const cadre = await page.locator('#plan .plan-cadre').boundingBox();
  let choisie = false;
  for (let y = cadre.y + 60; y < cadre.y + cadre.height - 40 && !choisie; y += 6) {
    await page.mouse.click(cadre.x + cadre.width / 2, y);
    choisie = (await page.locator('.carte-choix-plan').count()) > 0;
  }
  expect(choisie).toBe(true);
  await page.locator('.relais-implanter').first().click();
  await page.evaluate((e) => window.recevoirEtatRecepteur(e), etat(E0 + 20, N0 + 3));
  const ligne = page.locator('#plan svg.plan g.implantation *');
  await expect.poll(() => ligne.count()).toBeGreaterThan(0);
  await expect(page.locator('#plan .case-voir-ligne')).toBeVisible();
  // Menu : plus rien d'Implanter sur le plan.
  await page.locator('.partie-appli[data-nav="appli"]').click();
  await expect(page.locator('body.page-applis-ouverte')).toHaveCount(1);
  await page.evaluate((e) => window.recevoirEtatRecepteur(e), etat(E0 + 21, N0 + 3));
  await expect.poll(() => ligne.count()).toBe(0);
  await expect(page.locator('#plan .case-voir-ligne')).toBeHidden();
  await expect(page.locator('#plan svg.plan .fleche-ecart')).toHaveCount(0);
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/menu-plan-seul.png' });
  // Retour dans Implanter : la ligne revient.
  await page.locator('.tuile-appli[data-appli="implanter"]').click();
  await page.evaluate((e) => window.recevoirEtatRecepteur(e), etat(E0 + 22, N0 + 3));
  await expect.poll(() => ligne.count()).toBeGreaterThan(0);
  expect(erreurs).toEqual([]);
});

// 0.478.0 (n° 133, essai pas OK du 09.12) : le bandeau d'Annotation (Enreg. point) ne reste pas sur le menu.
test('Menu : pas de bandeau d\'Annotation ; il revient dans Annotation', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 1000 });
  const erreurs = await ouvrirTopo(page, { appli: 'bureau', mode: 'intermediaire' });
  const projet = creerProjet('Annot');
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'annot.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(projet)) });
  await page.locator('.tuile-appli[data-appli="annotation"]').click();
  const bandeau = page.locator('.bandeau-annotation');
  await expect(bandeau).toBeVisible();
  await page.locator('.partie-appli[data-nav="appli"]').click();
  await expect(page.locator('body.page-applis-ouverte')).toHaveCount(1);
  await expect(bandeau).toBeHidden();
  await page.locator('.tuile-appli[data-appli="annotation"]').click();
  await expect(bandeau).toBeVisible();
  expect(erreurs).toEqual([]);
});
