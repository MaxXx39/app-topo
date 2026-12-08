// 0.469.0 / 0.470.0 : DXF 3D (POLYLINE 3D) posé exactement sous un trait 2D : Implanter › Ligne prend le trait 3D,
// et la tuile Monter / Descendre montre le Z de la ligne en face de la canne (« Z ligne 400.250 »).
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { lirePlanDxf } from '../src/topo/dxf-plan.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const E0 = 2500000, N0 = 1117000;
// Trait 2D d'abord (même tracé), puis le tuyau 3D : de 400 m (x = 0) à 401 m (x = 40).
const L2D = ['0', 'LINE', '8', 'COURBES', '10', String(E0), '20', String(N0), '11', String(E0 + 40), '21', String(N0)];
const L3D = ['0', 'POLYLINE', '8', 'FE 3D', '66', '1', '70', '8'];
for (const [x, z] of [[0, 400], [40, 401]]) L3D.push('0', 'VERTEX', '8', 'FE 3D', '10', String(E0 + x), '20', String(N0), '30', String(z), '70', '32');
L3D.push('0', 'SEQEND');
const DXF = ['0', 'SECTION', '2', 'ENTITIES', ...L2D, ...L3D, '0', 'ENDSEC', '0', 'EOF'].join('\r\n');
const etat = (est, nord, altitude) => ({ connecte: true, recu: true, qualite: 4, libelleQualite: 'FIXE', nbSatellites: 22, ageCorrections: 1, inclinaisonPrete: true, autorise: true, precisionH: 0.01, precisionV: 0.01, position: { est, nord, altitude } });

test('Topo Android : ligne 3D sous un trait 2D, Z ligne dans la tuile Monter / Descendre', async ({ page }) => {
  test.setTimeout(60_000);
  const erreurs = await ouvrirTopo(page, { appli: 'android', mode: 'intermediaire' });
  const { plan } = lirePlanDxf(DXF, 'Plan 3D');
  const projet = creerProjet('Tuyau');
  projet.plansDxf = [{ id: 'p1', importeLe: '2026-12-08T10:00:00Z', ...plan, couleur: null, dejaCale: true }];
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'tuyau.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(projet)) });
  await page.locator('.tuile-appli[data-appli="implanter"]').click();
  await page.locator('.partie-sous').click();
  await page.getByRole('button', { name: 'Ligne', exact: true }).first().click();
  const cadre = await page.locator('#plan .plan-cadre').boundingBox();
  let choisie = false;
  for (let y = cadre.y + 60; y < cadre.y + cadre.height - 40 && !choisie; y += 4) {
    await page.mouse.click(cadre.x + cadre.width / 2, y);
    choisie = (await page.getByText(/Ligne DXF/).count()) > 0;
  }
  expect(choisie).toBe(true);
  await expect(page.getByText(/Ligne DXF/).first()).toContainText('FE 3D');
  await page.locator('.relais-implanter').first().click();
  await page.evaluate((e) => window.recevoirEtatRecepteur(e), etat(E0 + 10, N0 + 0.2, 400));
  const tuile = page.locator('.ligne-nette .bloc-hauteur');
  await expect(tuile).toContainText('Monter');
  await expect(tuile).toContainText('Z ligne 400.250');
  await expect(tuile.locator('strong')).toContainText('0.250');
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/z-ligne.png' });
  expect(erreurs).toEqual([]);
});
