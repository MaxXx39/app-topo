// 0.451.0 (demande n° 124) : Plateformes reprend la barre du plan de Lever : pastilles Fond · Plan · Points · Seul · 3D · Coupe,
// menu « Plan » rangé par type (Geler / Isoler, couleur, Trans., calques, dossiers) ; plus de doublons dans le ruban ;
// pastille « 📁 » du sous-dossier dans le bandeau : changer de dossier coche / décoche les plans de la page.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { lirePlanDxf } from '../src/topo/dxf-plan.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const E0 = 2500000, N0 = 1117000;
function dxf(calques) {
  const L = [];
  calques.forEach((c, k) => {
    L.push('0', 'LWPOLYLINE', '8', c, '62', String(k + 1), '90', '2', '70', '0');
    L.push('10', String(E0 + k * 10), '20', String(N0), '10', String(E0 + k * 10 + 30), '20', String(N0 + 20));
  });
  return ['0', 'SECTION', '2', 'ENTITIES', ...L, '0', 'ENDSEC', '0', 'EOF'].join('\r\n');
}

function fichierProjet() {
  const projet = creerProjet('Barre commune');
  const a = lirePlanDxf(dxf(['BAT', 'ROUTE']), 'Existant rue').plan;
  const b = lirePlanDxf(dxf(['AXE']), 'Projet route').plan;
  projet.plansDxf = [
    { id: 'p1', importeLe: '2026-12-07T10:00:00Z', ...a, couleur: null, dejaCale: true, sousDossiers: ['Existant'] },
    { id: 'p2', importeLe: '2026-12-07T10:00:00Z', ...b, couleur: null, dejaCale: true, sousDossiers: ['Projet'] },
  ];
  return Buffer.from(ecrireFichierProjet(projet));
}

test('Plateformes : pastilles et menu Plan comme Lever, 📁 du sous-dossier dans le bandeau', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 });
  const erreurs = await ouvrirTopo(page, { appli: 'web', mode: 'expert' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'barre.topo.json', mimeType: 'application/json', buffer: fichierProjet() });
  await page.locator('.tuile-appli[data-appli="plateformes"]').click();
  const pf = page.locator('dialog.page-plateformes[open]');
  await expect(pf).toBeVisible();
  // Ruban : plus de Plans / Calques / Photo / Carte / Cadastre / 3D (tout est dans les pastilles).
  await expect(pf.locator('.ruban-plateformes [data-fond]')).toHaveCount(0);
  await expect(pf.locator('.ruban-plateformes [data-action="fond-plans"]')).toHaveCount(0);
  await expect(pf.locator('.ruban-plateformes [data-action="vue-3d"]')).toHaveCount(0);
  // Pastilles dans l'ordre de Lever.
  const puces = pf.locator('[data-zone="pastilles"] .plan-puces > .puce');
  await expect(puces).toHaveText(['Fond', 'Plan', 'Points', 'Seul', '3D', 'Coupe']);
  // Menu Plan : type, Geler / Isoler, les deux plans avec leur dossier, calques dépliables.
  await pf.locator('[data-pastille="plan"]').click();
  const menu = pf.locator('[data-menu-pastille="plan"]');
  await expect(menu.locator('summary.titre-partie-menu')).toContainText('Plans importés');
  await expect(menu.locator('[data-gel-calques="geler"]')).toBeVisible();
  await expect(menu).toContainText('Existant rue');
  await expect(menu).toContainText('Projet route');
  await expect(menu.locator('.pastille-pastel-dossier', { hasText: 'Existant' })).toBeVisible();
  await expect(menu.locator('[data-pastille-trans="plan:p1"]')).toBeVisible();
  await menu.locator('[data-pastille-deplier="p1"]').click();
  await expect(menu.locator('[data-pastille-calque="p1:0"]')).toBeChecked();
  await expect(menu.locator('.calques-dxf-menu')).toContainText('ROUTE');
  // Décocher un calque : retenu dans le projet (réglages de Plateformes).
  await menu.locator('[data-pastille-calque="p1:1"]').uncheck();
  await expect.poll(() => page.evaluate(() => document.querySelector('[data-pastille-calque="p1:1"]')?.checked)).toBe(false);
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/plateformes-menu-plan.png' });
  // Geler : la barre « Touchez un ou plusieurs éléments » apparaît, Annuler la ferme.
  await menu.locator('[data-gel-calques="geler"]').click();
  const barre = pf.locator('[data-zone="barre-calques"]');
  await expect(barre).toContainText('Touchez un ou plusieurs éléments');
  await barre.locator('[data-action="annuler-calques"]').click();
  await expect(barre).toBeHidden();
  // Seul : pastille enfoncée.
  await pf.locator('[data-action="seul-page"]').click();
  await expect(pf.locator('[data-action="seul-page"]')).toHaveAttribute('aria-pressed', 'true');
  // 📁 dans le bandeau : choisir « Existant » cache « Projet route » du menu Plan.
  const dossier = pf.locator('.bandeau-projet-page .pastille-dossier-page');
  await expect(dossier).toBeVisible();
  await expect(dossier).toContainText('Tout');
  await dossier.click();
  await pf.locator('#menu-dossiers [data-dossier-choix="Existant"]').click();
  await expect(dossier).toContainText('Existant');
  await pf.locator('[data-pastille="plan"]').click();
  await expect(menu).toContainText('Existant rue');
  await expect(menu).not.toContainText('Projet route');
  expect(erreurs).toEqual([]);
});

// 0.452.0 (n° 124, 2e partie) : Plans de chantier : mêmes pastilles (Seul, 3D, Coupe en plus), menu Plan par type, « 📁 » dans l'en-tête.
test('Plans de chantier : pastilles comme Lever, menu Plan par type, 📁 dans l\'en-tête', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const erreurs = await ouvrirTopo(page, { appli: 'web', mode: 'expert' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'barre.topo.json', mimeType: 'application/json', buffer: fichierProjet() });
  await page.locator('.tuile-appli[data-appli="plans-chantier"]').click();
  const pc = page.locator('dialog.page-chantier');
  await pc.locator('[data-action="nouveau"]').click();
  await page.getByRole('button', { name: 'Plan d\'installation de chantier' }).click();
  await page.getByRole('button', { name: 'OK', exact: true }).click();
  const puces = pc.locator('[data-zone="pastilles"] .plan-puces > .puce');
  await expect(puces).toHaveText(['Fond', 'Plan', 'Points', 'Seul', '3D', 'Coupe']);
  await pc.locator('[data-pastille="plan"]').click();
  const menu = pc.locator('[data-menu-pastille="plan"]');
  await expect(menu.locator('summary.titre-partie-menu')).toContainText('Plans importés');
  await expect(menu.locator('.ligne-gel-calques [data-gel-calques="isoler"]')).toBeVisible();
  // Case « tout » du type : décocher cache les deux plans.
  await menu.locator('[data-pastille-plans-tous="importe"]').uncheck();
  await expect(menu.locator('[data-pastille-plan="p1"]')).not.toBeChecked();
  await expect(menu.locator('[data-pastille-plan="p2"]')).not.toBeChecked();
  // Seul
  await pc.locator('[data-action="seul-chantier"]').click();
  await expect(pc.locator('[data-action="seul-chantier"]')).toHaveAttribute('aria-pressed', 'true');
  // 📁 dans l'en-tête de Plans de chantier : même menu que l'en-tête de Topo.
  const dossier = pc.locator('[data-dossier-chantier]');
  await expect(dossier).toBeVisible();
  await dossier.click();
  await pc.locator('#menu-dossiers [data-dossier-choix="Projet"]').click();
  await expect(dossier).toContainText('Projet');
  // n° 124 (réponse du 07.12 « Ne pas suivre ») : le plan de chantier garde ses cases, les deux plans restent dans le menu.
  await pc.locator('[data-pastille="plan"]').click();
  await expect(menu).toContainText('Existant rue');
  await expect(menu).toContainText('Projet route');
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/chantier-barre.png' });
  expect(erreurs).toEqual([]);
});

// 0.453.0 (n° 124, 3e partie) : Métré : pastilles Fond · Plan · Points · Seul, menu Plan de Lever, 📁 dans le bandeau.
test('Métré : menu Plan comme Lever, Seul, Geler, 📁 du sous-dossier', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 });
  const erreurs = await ouvrirTopo(page, { appli: 'web', mode: 'expert' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'barre.topo.json', mimeType: 'application/json', buffer: fichierProjet() });
  await page.locator('.tuile-appli[data-appli="metre"]').click();
  const mt = page.locator('dialog.page-metre[open]');
  await expect(mt).toBeVisible();
  await expect(mt.locator('[data-zone="pastilles"] .plan-puces > .puce')).toHaveText(['Fond', 'Plan', 'Points', 'Seul']);
  await mt.locator('[data-pastille="plan"]').click();
  const menu = mt.locator('[data-menu-pastille="plan"]');
  await expect(menu.locator('summary.titre-partie-menu')).toContainText('Plans importés');
  await expect(menu.locator('.pastille-pastel-dossier', { hasText: 'Projet' })).toBeVisible();
  await menu.locator('[data-pastille-deplier="p1"]').click();
  await menu.locator('[data-pastille-calque="p1:0"]').uncheck();
  await expect.poll(() => page.evaluate(() => document.querySelector('[data-pastille-calque="p1:0"]')?.checked)).toBe(false);
  await menu.locator('[data-gel-calques="isoler"]').click();
  await expect(mt.locator('[data-zone="barre-calques"]')).toContainText('Isoler');
  await mt.locator('[data-action="annuler-calques"]').click();
  await mt.locator('[data-action="seul-page"]').click();
  await expect(mt.locator('[data-action="seul-page"]')).toHaveAttribute('aria-pressed', 'true');
  const dossier = mt.locator('.bandeau-projet-page .pastille-dossier-page');
  await expect(dossier).toBeVisible();
  await dossier.click();
  await mt.locator('#menu-dossiers [data-dossier-choix="Existant"]').click();
  await expect(dossier).toContainText('Existant');
  await mt.locator('[data-pastille="plan"]').click();
  await expect(menu).not.toContainText('Projet route');
  expect(erreurs).toEqual([]);
});
