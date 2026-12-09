// 0.476.0 (n° 124 « harmoniser », essai pas OK du 09.12) : le menu « Plan » est le même partout : Lever, Plans de chantier,
// Plateformes, Métré : mêmes boutons (Geler, Isoler, Calque touché, ↺ Tout réafficher), même pastille de couleur, mêmes dossiers,
// même fenêtre « Calque touché ».
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { lirePlanDxf } from '../src/topo/dxf-plan.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const E0 = 2500000, N0 = 1117000;
const DXF = ['0', 'SECTION', '2', 'ENTITIES',
  '0', 'LINE', '8', 'BORDURE', '10', String(E0), '20', String(N0), '11', String(E0 + 40), '21', String(N0),
  '0', 'LINE', '8', 'ROUTE', '10', String(E0), '20', String(N0 + 30), '11', String(E0 + 40), '21', String(N0 + 30),
  '0', 'ENDSEC', '0', 'EOF'].join('\r\n');
const BOUTONS = ['Geler', 'Isoler', 'Calque touché', '↺ Tout réafficher'];

function fichierProjet() {
  const projet = creerProjet('Harmonie');
  const a = lirePlanDxf(DXF, 'Plan bordures_ind-B').plan;
  projet.plansDxf = [{ id: 'p1', importeLe: '2026-12-09T08:00:00Z', ...a, couleur: null, dejaCale: true, sousDossiers: ['Existant'] }];
  return Buffer.from(ecrireFichierProjet(projet));
}

async function ouvrirProjet(page) {
  await page.setViewportSize({ width: 1280, height: 900 });
  const erreurs = await ouvrirTopo(page, { appli: 'web', mode: 'expert' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'harmonie.topo.json', mimeType: 'application/json', buffer: fichierProjet() });
  return erreurs;
}

/** Ce qu'on compare d'un menu Plan : boutons du haut, pastille de couleur, dossier, Trans., Calques. */
async function relever(menu) {
  return {
    boutons: (await menu.locator('.ligne-gel-calques .bouton-gel').allTextContents()).map((t) => t.trim()),
    couleur: await menu.locator('.choix-couleur > summary.pastille-couleur').count(),
    dossier: (await menu.locator('.dossiers-cliquables').first().textContent()).trim(),
    trans: await menu.locator('.reglette-plan input[type="range"]').count(),
    calques: await menu.locator('.fleche-calques-dxf').count(),
    nomCoupe: await menu.locator('.nom-plan-coupe .fin').count(),
  };
}

// Ce que montre le menu Plan de Lever (relevé pareil dans chaque appli).
const COMME_LEVER = { boutons: BOUTONS, couleur: 1, dossier: 'Existant', trans: 1, calques: 1, nomCoupe: 1 };

test('Menu Plan de Lever (référence)', async ({ page }) => {
  const erreurs = await ouvrirProjet(page);
  await page.locator('.tuile-appli[data-appli="lever"]').click();
  await page.waitForTimeout(500);
  await page.locator('#plan button.puce', { hasText: 'Plan' }).click();
  expect(await relever(page.locator('#plan .menu-plans-dxf').first())).toEqual(COMME_LEVER);
  expect(erreurs).toEqual([]);
});

test('Plans de chantier : menu Plan comme Lever, couleur et Calque touché', async ({ page }) => {
  test.setTimeout(90_000);
  const erreurs = await ouvrirProjet(page);
  await page.locator('.tuile-appli[data-appli="plans-chantier"]').click();
  const pc = page.locator('dialog.page-chantier');
  await pc.locator('[data-action="nouveau"]').click();
  await page.getByRole('button', { name: 'Plan d\'installation de chantier' }).click();
  await page.getByRole('button', { name: 'OK', exact: true }).click();
  await pc.locator('[data-pastille="plan"]').click();
  const menuPc = pc.locator('[data-menu-pastille="plan"]');
  expect(await relever(menuPc)).toEqual(COMME_LEVER);
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/menu-plan-chantier.png' });
  // Couleur d'un plan par la pastille (comme Lever).
  await menuPc.locator('.choix-couleur > summary').click();
  await menuPc.locator('[data-choix-couleur="#dc2626"]').click();
  await pc.locator('[data-pastille="plan"]').click().catch(() => {});
  if (!(await menuPc.count())) await pc.locator('[data-pastille="plan"]').click();
  await expect(menuPc.locator('.choix-couleur > summary')).toHaveAttribute('style', /dc2626/);
  // Calque touché : la même fenêtre que Lever.
  await menuPc.locator('[data-gel-calques="touche"]').click();
  const fenetre = pc.locator('[data-zone="barre-calques"]');
  await expect(fenetre).toContainText('Touchez un trait d\'un plan');
  const toile = await pc.locator('.vue-calage, [data-zone="vue"], canvas').first().boundingBox();
  let touche = false;
  for (let y = toile.y + 40; y < toile.y + toile.height - 40 && !touche; y += 5) {
    await page.mouse.click(toile.x + toile.width / 2, y);
    touche = (await fenetre.locator('.fiche-calque-touche').count()) > 0;
  }
  expect(touche).toBe(true);
  await expect(fenetre).toContainText('Couleur du calque (tous ses objets)');
  await expect(fenetre).toContainText('Plan bordures');
  const nom = (await fenetre.locator('.entete-encadre-annotation strong').textContent()).trim();
  await fenetre.locator('[data-couleur="#2563eb"]').click();
  await expect(fenetre.locator('[data-couleur="#2563eb"]')).toHaveClass(/choisie/);
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/calque-touche-chantier.png' });
  await fenetre.getByRole('button', { name: 'Isoler' }).click();
  await expect(fenetre).toBeHidden();
  await expect(page.getByText(`${nom} isolé`).first()).toBeVisible();
  expect(erreurs).toEqual([]);
});

for (const appli of ['plateformes', 'metre']) {
  test(`Menu Plan de ${appli} = celui de Lever`, async ({ page }) => {
    const erreurs = await ouvrirProjet(page);
    await page.locator(`.tuile-appli[data-appli="${appli}"]`).click();
    const vue = page.locator('dialog[open]').last();
    await vue.locator('[data-pastille="plan"]').click();
    const menu = vue.locator('[data-menu-pastille="plan"]');
    expect(await relever(menu)).toEqual(COMME_LEVER);
    await menu.locator('[data-gel-calques="touche"]').click();
    await expect(vue.locator('[data-zone="barre-calques"]')).toContainText('Touchez un trait d\'un plan');
    await vue.locator('[data-zone="barre-calques"] [data-action="annuler-calques"]').click();
    await expect(vue.locator('[data-zone="barre-calques"]')).toBeHidden();
    expect(erreurs).toEqual([]);
  });
}
