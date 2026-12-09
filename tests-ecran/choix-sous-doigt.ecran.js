// 0.475.0 (n° 149, maquette B1) : plusieurs éléments sous le doigt (deux points très proches posés sur un trait d'un plan) :
// une petite liste près du doigt pour choisir ce qu'on ouvre.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { lirePlanDxf } from '../src/topo/dxf-plan.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const E0 = 2500000, N0 = 1117000;
const DXF = ['0', 'SECTION', '2', 'ENTITIES', '0', 'LINE', '8', 'BORDURE', '10', String(E0), '20', String(N0), '11', String(E0 + 40), '21', String(N0),
  '0', 'LINE', '8', 'ROUTE', '10', String(E0 + 30), '20', String(N0 - 10), '11', String(E0 + 30), '21', String(N0 + 10), '0', 'ENDSEC', '0', 'EOF'].join('\r\n');

test('Topo Android, Intermédiaire : plusieurs éléments sous le doigt → liste près du doigt', async ({ page }) => {
  test.setTimeout(60_000);
  const erreurs = await ouvrirTopo(page, { appli: 'android', mode: 'intermediaire' });
  const { plan } = lirePlanDxf(DXF, 'Plan bordures');
  const projet = creerProjet('Sous le doigt');
  projet.plansDxf = [{ id: 'p1', importeLe: '2026-12-08T10:00:00Z', ...plan, couleur: null, dejaCale: true }];
  projet.leves = [{ id: 'l1', nom: 'LV-libre', importeLe: '2026-12-08T08:00:00Z', points: [{ nom: 'P10', est: E0 + 20, nord: N0, altitude: 400 }, { nom: 'P11', est: E0 + 20.05, nord: N0, altitude: 400 }, { nom: 'P99', est: E0, nord: N0 + 30, altitude: 400 }] }];
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'doigt.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(projet)) });
  await page.locator('.tuile-appli[data-appli="lever"]').click();
  await page.waitForTimeout(800);
  const choix = page.locator('#choix-sous-doigt');
  // L'étiquette « P10 » est juste à droite du point : on touche un peu à sa gauche.
  const etiquette = await page.locator('#plan svg text', { hasText: /^P10$/ }).boundingBox();
  let trouve = false;
  for (let dx = 2; dx <= 16 && !trouve; dx += 2) {
    await page.mouse.click(etiquette.x - dx, etiquette.y + etiquette.height / 2);
    trouve = (await choix.count()) > 0;
  }
  expect(trouve).toBe(true);
  await expect(choix).toContainText('3 éléments ici');
  await expect(choix.locator('.ligne-choix-sous-doigt')).toHaveCount(3);
  await expect(choix).toContainText('P10');
  await expect(choix).toContainText('P11');
  await expect(choix).toContainText('Calque BORDURE');
  await expect(choix).toContainText('LV-libre');
  // La liste reste dans l'écran.
  const boite = await choix.boundingBox();
  const vue = page.viewportSize();
  expect(boite.x).toBeGreaterThanOrEqual(0);
  expect(boite.x + boite.width).toBeLessThanOrEqual(vue.width);
  expect(boite.y + boite.height).toBeLessThanOrEqual(vue.height);
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/choix-sous-doigt.png' });
  // Choisir P11 ouvre sa fiche.
  await choix.locator('.ligne-choix-sous-doigt', { hasText: 'P11' }).click();
  await expect(choix).toHaveCount(0);
  await expect(page.locator('#fiche-point-plan')).toContainText('P11');
  // Toucher au même endroit puis choisir le calque : la fenêtre « Calque touché » s'ouvre sur BORDURE.
  await page.locator('#fiche-point-plan').getByRole('button', { name: 'Fermer' }).first().click().catch(() => {});
  trouve = false;
  for (let dx = 2; dx <= 16 && !trouve; dx += 2) {
    await page.mouse.click(etiquette.x - dx, etiquette.y + etiquette.height / 2);
    trouve = (await choix.count()) > 0;
  }
  expect(trouve).toBe(true);
  await choix.locator('.ligne-choix-sous-doigt', { hasText: 'Calque BORDURE' }).click();
  await expect(page.locator('#barre-selection-calques .fiche-calque-touche')).toContainText('BORDURE');
  // 0.477.0 (« pas dxf et autres ? ») : deux traits de calques différents qui se croisent, sans point : la liste aussi.
  await page.locator('#barre-selection-calques [data-action="annuler-calques"]').click();
  const y = etiquette.y + etiquette.height / 2 + 4;
  let x = null;
  for (let xx = etiquette.x; xx < etiquette.x + 400 && x === null; xx += 2) {
    await page.mouse.move(xx, y);
    const t = await page.locator('#plan .plan-coordonnees').textContent();
    const est = Number(/E (\d+\.\d+)/.exec(t)?.[1]);
    if (est >= E0 + 30) x = xx;
  }
  expect(x).not.toBeNull();
  trouve = false;
  for (let dy = -8; dy <= 8 && !trouve; dy += 2) {
    await page.mouse.click(x, y + dy);
    trouve = (await choix.count()) > 0;
    // Un seul trait sous le clic (souris) : « Calque touché » s'ouvre (0.478.0) : on le referme et on essaie plus près.
    if (!trouve) await page.locator('#barre-selection-calques [data-action="annuler-calques"]').click({ timeout: 300 }).catch(() => {});
  }
  expect(trouve).toBe(true);
  await expect(choix).toContainText('2 éléments ici');
  await expect(choix).toContainText('Calque BORDURE');
  await expect(choix).toContainText('Calque ROUTE');
  expect(erreurs).toEqual([]);
});

// 0.478.0 (n° 149, essai pas OK du 09.12) : à la souris, l'élément survolé en légère surbrillance + petite bulle de sa nature ;
// un clic sur un seul calque ouvre « Calque touché ».
test('Topo Bureau, souris : survol d\'un trait (bulle) puis clic → Calque touché', async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  const erreurs = await ouvrirTopo(page, { appli: 'bureau', mode: 'intermediaire' });
  const { plan } = lirePlanDxf(DXF, 'Plan bordures');
  const projet = creerProjet('Survol');
  projet.plansDxf = [{ id: 'p1', importeLe: '2026-12-09T10:00:00Z', ...plan, couleur: null, dejaCale: true }];
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'survol.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(projet)) });
  await page.locator('.tuile-appli[data-appli="lever"]').click();
  await page.waitForTimeout(600);
  // Correspondance écran ↔ MN95 lue dans la case des coordonnées (nord en haut).
  const cadre = await page.locator('#plan .plan-cadre').boundingBox();
  const lire = async (x, y) => {
    await page.mouse.move(x, y);
    const t = await page.locator('#plan .plan-coordonnees').textContent();
    const m = /E (\d+\.\d+) · N (\d+\.\d+)/.exec(t);
    return { est: Number(m[1]), nord: Number(m[2]) };
  };
  const [xa, ya, xb, yb] = [cadre.x + 200, cadre.y + 200, cadre.x + 400, cadre.y + 400];
  const a = await lire(xa, ya);
  const b = await lire(xb, yb);
  const versEcran = (est, nord) => ({ x: xa + ((est - a.est) / (b.est - a.est)) * (xb - xa), y: ya + ((nord - a.nord) / (b.nord - a.nord)) * (yb - ya) });
  const route = versEcran(E0 + 30, N0 + 7); // sur ROUTE seulement (loin de BORDURE)
  await page.mouse.move(route.x - 30, route.y);
  await page.mouse.move(route.x, route.y, { steps: 3 });
  const bulle = page.locator('#plan .bulle-survol-plan');
  await expect(bulle).toBeVisible();
  await expect(bulle).toContainText('Calque ROUTE · DXF Plan bordures');
  await expect(page.locator('#plan svg g.survol-elements .trait-survol')).toHaveCount(1);
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/survol-trait.png' });
  await page.mouse.click(route.x, route.y);
  await expect(page.locator('#barre-selection-calques .fiche-calque-touche')).toContainText('ROUTE');
  expect(erreurs).toEqual([]);
});
