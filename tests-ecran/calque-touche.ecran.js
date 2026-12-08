// 0.473.0 (n° 141, maquette A1) : Plan › « Calque touché » : toucher un trait ouvre la fenêtre de son calque (couleur pour
// tous ses objets, Isoler, Geler, Masquer).
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { lirePlanDxf } from '../src/topo/dxf-plan.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const E0 = 2500000, N0 = 1117000;
const ligne = (calque, n) => ['0', 'LINE', '8', calque, '62', '3', '10', String(E0), '20', String(N0 + n), '11', String(E0 + 40), '21', String(N0 + n)];
const DXF = ['0', 'SECTION', '2', 'ENTITIES', ...ligne('CLOTURE', 0), ...ligne('ROUTE', 30), '0', 'ENDSEC', '0', 'EOF'].join('\r\n');

test('Topo Android, Intermédiaire : Plan › Calque touché, couleur et Isoler', async ({ page }) => {
  test.setTimeout(60_000);
  const erreurs = await ouvrirTopo(page, { appli: 'android', mode: 'intermediaire' });
  const { plan } = lirePlanDxf(DXF, 'Plan PIC');
  const projet = creerProjet('Calques');
  projet.plansDxf = [{ id: 'p1', importeLe: '2026-12-08T10:00:00Z', ...plan, couleur: null, dejaCale: true }];
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'calques.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(projet)) });
  await page.locator('.tuile-appli[data-appli="lever"]').click();
  await page.waitForTimeout(500);
  await page.locator('#plan button.puce', { hasText: 'Plan' }).click();
  await page.locator('#plan [data-gel-calques="touche"]').click();
  const fiche = page.locator('#barre-selection-calques');
  await expect(fiche).toContainText('Touchez un trait d\'un plan');
  const cadre = await page.locator('#plan .plan-cadre').boundingBox();
  let touche = false;
  for (let y = cadre.y + cadre.height - 60; y > cadre.y + 60 && !touche; y -= 4) {
    await page.mouse.click(cadre.x + cadre.width / 2, y);
    touche = (await fiche.locator('.fiche-calque-touche').count()) > 0;
  }
  expect(touche).toBe(true);
  await expect(fiche).toContainText('Plan PIC');
  await expect(fiche).toContainText('Couleur du calque (tous ses objets)');
  const nom = (await fiche.locator('.entete-encadre-annotation strong').textContent()).trim();
  expect(['CLOTURE', 'ROUTE']).toContain(nom);
  await fiche.locator('[data-couleur="#dc2626"]').click();
  await expect(fiche.locator('[data-couleur="#dc2626"]')).toHaveClass(/choisie/);
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/calque-touche.png' });
  await fiche.getByRole('button', { name: 'Isoler' }).click();
  await expect(fiche).toHaveCount(0);
  await expect(page.locator('#message-flottant')).toContainText(`${nom} isolé`);
  // Le calque gardé est rouge pour tous ses objets ; l'autre est caché.
  await page.locator('#plan button.puce', { hasText: 'Plan' }).click();
  expect(erreurs).toEqual([]);
});
