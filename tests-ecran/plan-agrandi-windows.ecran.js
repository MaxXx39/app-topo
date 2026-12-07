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

// 0.445.0 (n° 90, maquettes du 07.12) : la ligne choisie, le plan reste en grand ; carte flottante ; longueur et début dans
// le gros bouton. Ailleurs qu'Implanter, jamais de plan agrandi.
test('Tablette Windows : ligne choisie, le plan reste en grand ; pas d\'agrandi hors d\'Implanter', async ({ page }) => {
  test.setTimeout(60_000);
  const erreurs = await ouvrirTopo(page, { appli: 'tablette-windows', mode: 'intermediaire' });
  const { plan } = lirePlanDxf(DXF, 'Plan rue');
  const projet = creerProjet('Rue');
  projet.plansDxf = [{ id: 'p1', importeLe: '2026-12-04T10:00:00Z', ...plan, couleur: null, dejaCale: true }];
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'rue.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(projet)) });
  await page.locator('.tuile-appli[data-appli="implanter"]').click();
  await page.locator('.partie-sous').click();
  await page.getByRole('button', { name: 'Ligne', exact: true }).click();
  await expect(page.locator('.invite-selection-plan')).toBeVisible();
  // Toucher la 1re ligne (horizontale, en bas) : trouver son milieu à l'écran depuis le SVG du plan.
  const cible = await page.evaluate(() => {
    const traits = [...document.querySelectorAll('#plan svg polyline, #plan svg path, #plan svg line')];
    return traits.length;
  });
  expect(cible).toBeGreaterThan(0);
  const cadre = await page.locator('#plan .plan-cadre').boundingBox();
  // Cherche un endroit du plan qui choisit une ligne (balayage vertical au milieu).
  let choisie = false;
  for (let y = cadre.y + 60; y < cadre.y + cadre.height - 40 && !choisie; y += 6) {
    await page.mouse.click(cadre.x + cadre.width / 2, y);
    choisie = (await page.locator('.carte-choix-plan').count()) > 0;
  }
  expect(choisie).toBe(true);
  const carte = page.locator('.carte-choix-plan');
  await expect(carte).toBeVisible();
  await expect(carte.getByRole('button', { name: '‹ Retour' })).toBeVisible();
  await expect(carte.getByRole('button', { name: 'Décaler…' })).toBeVisible();
  // Le plan reste en grand.
  expect((await page.locator('#plan .plan-cadre').boundingBox()).width).toBeGreaterThan(1000);
  const gros = page.locator('.relais-implanter').first();
  await expect(gros).toContainText('Implanter la ligne');
  await expect(gros).toContainText(' m · Début E ');
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/plan-agrandi-ligne-choisie.png' });
  // Inverser : le début change, on reste sur la ligne choisie.
  const avant = await gros.textContent();
  await carte.locator('[data-action="inverserLigne"]').click();
  await expect(page.locator('.carte-choix-plan')).toBeVisible();
  await expect.poll(async () => page.locator('.relais-implanter').first().textContent()).not.toBe(avant);
  // Retour : on rechoisit une ligne (plan toujours en grand).
  await page.locator('.carte-choix-plan').getByRole('button', { name: '‹ Retour' }).click();
  await expect(page.locator('.invite-selection-plan')).toBeVisible();
  // Page Applications (aussi au démarrage de l'appli) puis Lever : plus de plan agrandi.
  const largeurPanneau = () => page.evaluate(() => getComputedStyle(document.body).getPropertyValue('--largeur-panneau').trim());
  await page.locator('.partie-appli[data-nav="appli"]').click();
  await expect(page.locator('body.page-applis-ouverte')).toHaveCount(1);
  expect(await largeurPanneau()).not.toBe('108px');
  await expect(page.locator('.bouton-fini-selection')).toBeHidden();
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/plan-agrandi-page-applis.png' });
  await page.locator('.tuile-appli[data-appli="lever"]').click();
  await page.waitForTimeout(400);
  expect(await largeurPanneau()).not.toBe('108px');
  expect(erreurs).toEqual([]);
});

// 0.445.0 (n° 90) : point choisi : le plan reste en grand ; nom et E / N dans le gros bouton.
test('Tablette Windows : point choisi, le plan reste en grand, coordonnées dans « Implanter »', async ({ page }) => {
  test.setTimeout(60_000);
  const erreurs = await ouvrirTopo(page, { appli: 'tablette-windows', mode: 'intermediaire' });
  const { plan } = lirePlanDxf(DXF, 'Plan rue');
  const projet = creerProjet('Rue');
  projet.plansDxf = [{ id: 'p1', importeLe: '2026-12-04T10:00:00Z', ...plan, couleur: null, dejaCale: true }];
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'rue.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(projet)) });
  await page.locator('.tuile-appli[data-appli="implanter"]').click();
  await expect(page.locator('.invite-selection-plan')).toContainText('Touche un point');
  await page.getByRole('button', { name: /Sur une ligne du plan DXF/ }).click();
  const cadre = await page.locator('#plan .plan-cadre').boundingBox();
  let choisi = false;
  for (let y = cadre.y + 60; y < cadre.y + cadre.height - 40 && !choisi; y += 6) {
    await page.mouse.click(cadre.x + cadre.width / 2, y);
    choisi = (await page.locator('.carte-choix-plan').count()) > 0;
  }
  expect(choisi).toBe(true);
  await expect(page.locator('.carte-choix-plan')).toBeVisible();
  expect((await page.locator('#plan .plan-cadre').boundingBox()).width).toBeGreaterThan(1000);
  const gros = page.locator('.relais-implanter').first();
  await expect(gros).toContainText('Implanter ');
  await expect(gros).toContainText(/E \d.* · N \d/);
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/plan-agrandi-point-choisi.png' });
  // « ✎ Nom, altitude… » : le panneau revient (nom et altitude modifiables).
  await page.locator('.carte-choix-plan [data-action="finiPlanAgrandi"]').click();
  await expect(page.locator('#leve-direct [data-champ="nom-implantation"]')).toBeVisible();
  expect(erreurs).toEqual([]);
});

// 0.446.0 (n° 90, retour du 07.12) : accroche « Manuel » sur le plan agrandi : ses réglages dans une petite fenêtre lisible.
test('Tablette Windows : accroche Manuel, réglages dans une petite fenêtre', async ({ page }) => {
  test.setTimeout(60_000);
  const erreurs = await ouvrirTopo(page, { appli: 'tablette-windows', mode: 'intermediaire' });
  const { plan } = lirePlanDxf(DXF, 'Plan rue');
  const projet = creerProjet('Rue');
  projet.plansDxf = [{ id: 'p1', importeLe: '2026-12-04T10:00:00Z', ...plan, couleur: null, dejaCale: true }];
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'rue.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(projet)) });
  await page.locator('.tuile-appli[data-appli="implanter"]').click();
  await expect(page.locator('.invite-selection-plan')).toBeVisible();
  await page.locator('.barre-accroche [data-action="choisirAccroche"][data-valeur="manuel"]').click();
  const fenetre = page.locator('.barre-accroche-manuel');
  await expect(fenetre).toBeVisible();
  // Tous les boutons entiers dans la fenêtre (rien de coupé).
  const f = await fenetre.boundingBox();
  for (const b of await fenetre.locator('button').all()) {
    const r = await b.boundingBox();
    expect(r.x).toBeGreaterThanOrEqual(f.x - 1);
    expect(r.x + r.width).toBeLessThanOrEqual(f.x + f.width + 1);
  }
  await expect(fenetre.locator('[data-valeur="droite"]')).toBeVisible();
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/plan-agrandi-manuel.png' });
  // Retour aux accroches : la bande revient.
  await fenetre.locator('.bouton-retour-grand').click();
  await expect(page.locator('.barre-accroche [data-valeur="manuel"]')).toBeVisible();
  expect(erreurs).toEqual([]);
});
