// 0.455.0 (demande n° 128) : Réseaux › Créer, à la souris (PC) : avant le clic, croix + ce qui serait pris en orange
// (polyligne du DXF, lignes du calque, ou point accroché et le côté vers lui), comme dans Plans de chantier.
import { test, expect } from '@playwright/test';
import { ouvrirTopo, cliquer } from './outils.js';
import { lirePlanDxf } from '../src/topo/dxf-plan.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const E0 = 2500000, N0 = 1117000;

function fichierProjet() {
  const projet = creerProjet('Visée réseau');
  projet.leves = [{ id: 'l1', nom: 'Imp-cana', importeLe: '2026-12-07T08:00:00Z', points: [0, 20, 40].map((e, i) => ({ nom: String(i + 1), est: E0 + e, nord: N0, altitude: 400 })) }];
  // Polyligne du calque « EU_200 » sous les trois points.
  const dxf = ['0', 'SECTION', '2', 'ENTITIES', '0', 'LWPOLYLINE', '8', 'EU_200', '62', '1', '90', '3', '70', '0',
    '10', String(E0), '20', String(N0), '10', String(E0 + 20), '20', String(N0), '10', String(E0 + 40), '20', String(N0), '0', 'ENDSEC', '0', 'EOF'].join('\r\n');
  projet.plansDxf = [{ id: 'p1', importeLe: '2026-12-07T08:00:00Z', ...lirePlanDxf(dxf, 'Canalisations').plan, couleur: null, dejaCale: true }];
  return Buffer.from(ecrireFichierProjet(projet));
}

test.use({ viewport: { width: 1280, height: 900 } });
test('Réseaux : aperçu orange avant le clic (polyligne, calque, point)', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { mode: 'expert' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'visee.topo.json', mimeType: 'application/json', buffer: fichierProjet() });
  await page.locator('.tuile-appli[data-appli="reseaux"]').click();
  const ecran = page.locator('#reseaux-ecran');
  const pts = await page.evaluate(() => [...document.querySelectorAll('#plan svg text')].filter((t) => ['1', '2', '3'].includes(t.textContent.trim())).map((t) => { const r = t.getBoundingClientRect(); return [t.textContent.trim(), r.x, r.bottom]; }));
  const ici = (n) => { const [, x, y] = pts.find((q) => q[0] === n); return [x + 4, y + 10]; };
  const marque = page.locator('#plan .marque-survol');
  // Clic sur le DXF : la polyligne sous la souris est montrée en orange avant le clic.
  await ecran.locator('[data-action="mode-reseau"][data-valeur="dxf"]').click();
  await page.mouse.move(...ici('2'));
  await expect(marque.locator('path.trait-survol')).toHaveCount(1);
  await expect(marque).toContainText('Polyligne · 3 sommets');
  await expect(page.locator('#plan .plan-cadre.plan-visee, #plan.plan-visee, .plan-visee').first()).toBeVisible();
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/reseaux-visee-dxf.png' });
  // Par calque
  await ecran.locator('[data-action="mode-reseau"][data-valeur="calque"]').click();
  await page.mouse.move(...ici('1'));
  await page.mouse.move(...ici('2'));
  await expect(marque).toContainText('Calque « EU_200 »');
  // Point par point : le point accroché, puis le côté depuis le dernier point pris.
  await ecran.locator('[data-action="mode-reseau"][data-valeur="points"]').click();
  { const bp = ecran.locator('[data-action="accroche-reseau"][data-valeur="point"]'); if (await bp.count()) await bp.click(); else await expect(ecran.locator('.barre-dessin-mesure button[data-accroche="point"]')).toHaveClass(/actif/); } // 0.484.0 : à la souris, Point est allumé au départ
  await cliquer(page, ...ici('1'));
  await expect(ecran.locator('[data-champ="fe-point-reseau"]')).toHaveCount(1);
  await page.mouse.move(...ici('3'));
  await expect(marque).toContainText('3');
  await expect(marque.locator('path.trait-survol')).toHaveCount(1);
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/reseaux-visee-point.png' });
  expect(erreurs).toEqual([]);
});
