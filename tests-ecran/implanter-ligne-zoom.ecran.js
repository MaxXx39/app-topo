// 0.472.0 (n° 144 / 146) : Implanter › Ligne garde le zoom choisi (plus de dézoom sur toute la ligne) et centre sur la
// canne ; pendant le choix, le plan ne suit pas la canne.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { lirePlanDxf } from '../src/topo/dxf-plan.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const E0 = 2500000, N0 = 1117000;
// Une longue ligne de 400 m (le cadrage sur toute la ligne dézoomait beaucoup).
const DXF = ['0', 'SECTION', '2', 'ENTITIES', '0', 'LINE', '8', 'AXE', '10', String(E0), '20', String(N0), '11', String(E0 + 400), '21', String(N0), '0', 'ENDSEC', '0', 'EOF'].join('\r\n');
const etat = (est, nord) => ({ connecte: true, recu: true, qualite: 4, libelleQualite: 'FIXE', nbSatellites: 22, ageCorrections: 1, inclinaisonPrete: true, autorise: true, precisionH: 0.01, precisionV: 0.01, position: { est, nord, altitude: 400 } });

test('Topo Android : Implanter › Ligne garde le zoom et centre sur la canne', async ({ page }) => {
  test.setTimeout(60_000);
  const erreurs = await ouvrirTopo(page, { appli: 'android', mode: 'intermediaire' });
  const { plan } = lirePlanDxf(DXF, 'Axe');
  const projet = creerProjet('Axe');
  projet.plansDxf = [{ id: 'p1', importeLe: '2026-12-08T10:00:00Z', ...plan, couleur: null, dejaCale: true }];
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'axe.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(projet)) });
  await page.locator('.tuile-appli[data-appli="implanter"]').click();
  await page.locator('.partie-sous').click();
  await page.getByRole('button', { name: 'Ligne', exact: true }).first().click();
  // Pendant le choix, la canne arrive : le plan ne part pas vers elle.
  await page.evaluate((e) => window.recevoirEtatRecepteur(e), etat(E0 + 20, N0 + 1));
  for (let i = 0; i < 3; i += 1) await page.locator('#plan [data-action="zoom-plus"]').click();
  await page.waitForTimeout(400);
  const echelle = page.locator('#plan svg .echelle text').first();
  const avant = await echelle.textContent();
  const cadre = await page.locator('#plan .plan-cadre').boundingBox();
  let choisie = false;
  for (let y = cadre.y + 60; y < cadre.y + cadre.height - 40 && !choisie; y += 4) {
    await page.mouse.click(cadre.x + cadre.width / 2, y);
    choisie = (await page.getByText(/Ligne DXF/).count()) > 0;
  }
  expect(choisie).toBe(true);
  expect(await echelle.textContent()).toBe(avant);
  await page.locator('.relais-implanter').first().click();
  await page.evaluate((e) => window.recevoirEtatRecepteur(e), etat(E0 + 20, N0 + 1));
  await page.waitForTimeout(600);
  expect(await echelle.textContent()).toBe(avant); // même zoom qu'au choix (avant : toute la ligne de 400 m)
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/ligne-zoom.png' });
  expect(erreurs).toEqual([]);
});
