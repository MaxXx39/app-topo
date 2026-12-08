// 0.459.0 (demande n° 134) : Topo Tablette Windows : menu rangé par la languette ‹ (bouton « ☰ Menu » pour le rouvrir) ;
// Implanter › Ligne : bandeau replié en colonne étroite (Retour, Inverser, Toute / Seg., ◀ ▶, Monter / Descendre).
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { lirePlanDxf } from '../src/topo/dxf-plan.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const E0 = 2500000, N0 = 1117000;
const L = ['0', 'LWPOLYLINE', '8', 'CANA', '62', '1', '38', '399.5', '90', '4', '70', '0'];
for (const [x, y] of [[0, 0], [30, 0], [60, 10], [90, 10]]) L.push('10', String(E0 + x), '20', String(N0 + y));
const DXF = ['0', 'SECTION', '2', 'ENTITIES', ...L, '0', 'ENDSEC', '0', 'EOF'].join('\r\n');
const etat = (est, nord) => ({ connecte: true, recu: true, qualite: 4, libelleQualite: 'FIXE', nbSatellites: 22, ageCorrections: 1, inclinaisonPrete: true, autorise: true, precisionH: 0.01, precisionV: 0.01, position: { est, nord, altitude: 400 } });

test.use({ viewport: { width: 1280, height: 800 } });

test('Tablette Windows : menu rangé et bandeau d\'Implanter › Ligne replié', async ({ page }) => {
  test.setTimeout(60_000);
  const erreurs = await ouvrirTopo(page, { appli: 'tablette-windows', mode: 'expert' });
  const { plan } = lirePlanDxf(DXF, 'Plan cana');
  const projet = creerProjet('Cana');
  projet.plansDxf = [{ id: 'p1', importeLe: '2026-12-04T10:00:00Z', ...plan, couleur: null, dejaCale: true }];
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'cana.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(projet)) });
  const largeurPlan = async () => (await page.locator('#plan .plan-cadre').boundingBox()).width;
  // Menu : languette ‹ au milieu, puis « ☰ Menu ».
  const languette = page.locator('.languette-menu');
  await expect(languette).toBeVisible();
  const l = await languette.boundingBox();
  expect(Math.abs(l.y + l.height / 2 - 400)).toBeLessThan(20);
  await languette.click();
  await expect(page.locator('.page-applis')).toBeHidden();
  const menu = page.locator('.bouton-menu-range');
  await expect(menu).toBeVisible();
  await expect(menu).toContainText('Menu');
  await expect.poll(largeurPlan).toBeGreaterThan(1150);
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/menu-range.png' });
  await menu.click();
  await expect(page.locator('.page-applis')).toBeVisible();
  await expect(menu).toBeHidden();
  // Implanter › Ligne : choisir la ligne, l'implanter.
  await page.locator('.tuile-appli[data-appli="implanter"]').click();
  await page.locator('.partie-sous').click();
  // 0.462.0 : toutes les accroches tiennent dans la colonne, sans défilement.
  const barre = page.locator('.barre-accroche');
  await expect(barre).toBeVisible();
  expect(await barre.evaluate((b) => b.scrollHeight - b.clientHeight)).toBeLessThanOrEqual(1);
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
  // 0.460.0 : plus de plan pâli autour de ce qu'on implante.
  await expect(page.locator('#plan .plan-cadre.plan-palir')).toHaveCount(0);
  const languetteB = page.locator('.languette-bandeau');
  await expect(languetteB).toBeVisible();
  await expect(languetteB).toHaveText('‹');
  const largeurAvant = await largeurPlan();
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/bandeau-ouvert.png' });
  await languetteB.click();
  const colonne = page.locator('.colonne-repliee');
  await expect(colonne).toBeVisible();
  await expect(languetteB).toHaveText('›');
  await expect.poll(largeurPlan).toBeGreaterThan(largeurAvant + 300);
  await expect(colonne.locator('[data-action="changerLigne"]')).toBeVisible();
  // 0.462.0 : « Autre ligne » sous la flèche, pas de défilement gauche-droite, languette sans bord jaune.
  await expect(colonne.locator('[data-action="changerLigne"]')).toContainText('Autre ligne');
  expect(await colonne.evaluate((c) => c.scrollWidth - c.clientWidth)).toBeLessThanOrEqual(0);
  expect(await languetteB.evaluate((b) => getComputedStyle(b).borderTopWidth)).toBe('0px');
  await expect(colonne.locator('[data-action="inverserLigne"]')).toBeVisible();
  await colonne.locator('[data-action="choisirSegment"][data-valeur="segment"]').click();
  await expect(page.locator('.colonne-repliee [data-valeur="suivant"]')).toBeVisible();
  const numero = page.locator('.colonne-repliee .numero-segment');
  const avant = await numero.textContent();
  const sens = (await page.locator('.colonne-repliee [data-valeur="suivant"]').isEnabled()) ? 'suivant' : 'precedent';
  await page.locator(`.colonne-repliee [data-valeur="${sens}"]`).click();
  await expect(numero).not.toHaveText(avant);
  await expect(numero).toContainText('/ 3');
  await page.evaluate((e) => window.recevoirEtatRecepteur(e), etat(E0 + 40, N0 + 3));
  await expect(page.locator('.colonne-repliee .replie-hauteur')).toContainText(/Monter|Descendre/);
  // Ni Gauche / Droite dans la colonne (déjà sur le plan).
  await expect(page.locator('.colonne-repliee')).not.toContainText(/Gauche|Droite/);
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/bandeau-replie.png' });
  // 0.464.0 : bandeau replié, puis menu › Réglages : Réglages garde toute sa largeur ; au retour, toujours replié.
  await page.locator('.partie-appli').first().click();
  await page.locator('.page-applis').getByText('Réglages').first().click();
  const reglages = page.locator('dialog.fenetre-reglages[open]');
  await expect(reglages).toBeVisible();
  expect((await reglages.boundingBox()).width).toBeGreaterThan(500);
  await expect(page.locator('.colonne-repliee')).toBeHidden();
  await reglages.locator('[data-action="retour-reglages"]').click();
  await page.locator('.tuile-appli[data-appli="implanter"]').click();
  await expect(page.locator('.colonne-repliee')).toBeVisible();
  await page.locator('.languette-bandeau').click();
  await expect(page.locator('.colonne-repliee')).toHaveCount(0);
  await expect.poll(largeurPlan).toBeLessThan(largeurAvant + 50);
  expect(erreurs).toEqual([]);
});
