// 0.444.0 (demande n° 120) : Calage de plans › liste des plans calés › ⋮ › « Supprimer… » (avec confirmation).
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';
import { planCale, resultatDejaCale } from '../src/calage/plans.js';
import { reperesDuPlan } from '../src/topo/indice-plan.js';

const lu = (nom) => ({
  nom,
  origine: { est: 2510200, nord: 1141700 },
  bornes: { estMin: 2510200, nordMin: 1141700, estMax: 2510260, nordMax: 1141740 },
  calques: [{ nom: 'Murs', couleur: '#000000', visible: true }],
  contenu: { traits: [{ c: 0, k: null, p: [0, 0, 60, 0, 60, 40, 0, 40, 0, 0] }], pleins: [], cercles: [], textes: [], points: [] },
  compte: { objets: 1, ignores: {} },
});
const range = (id, nom, le, extra = {}) => {
  const p = planCale({ lu: lu(`${nom}.dxf`), nom, fichier: `${nom}.dxf`, resultat: resultatDejaCale(), reference: null, elements: [], id, le, mode: 'deja-cale', reperes: reperesDuPlan(lu(nom), {}) });
  return { ...p, ...extra, calage: { ...p.calage, ...(extra.calage ?? {}) } };
};

test('Calage de plans : supprimer un plan calé depuis le menu ⋮', async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1280, height: 800 });
  const erreurs = await ouvrirTopo(page, { mode: 'expert' });
  const projet = creerProjet('Plans');
  projet.plansDxf = [
    range('a', 'DXF-Villa_ind-B', '2026-12-05T10:00:00Z'),
    range('a0', 'DXF-Villa_ind-A', '2026-12-01T10:00:00Z', { visible: false, calage: { groupe: 'a' } }), // ancien indice
    range('c', 'DXF-Garage_ind-A', '2026-12-03T10:00:00Z'),
  ];
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'plans.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(projet)) });
  await page.locator('.tuile-appli[data-appli="calage"]').click();
  const cal = page.locator('dialog.page-calage[open]');
  await expect(cal.locator('[data-menu-plan="a"]')).toBeVisible();
  await cal.locator('[data-menu-plan="a"]').click();
  await page.locator('button[data-cle="supprimer"]').click();
  // Confirmation : « Garder » ne supprime rien.
  await expect(page.getByText('et son ancien indice seront retirés')).toBeVisible();
  await page.screenshot({ path: 'tests-ecran/tmp/supprimer-plan-cale.png' });
  await page.locator('button[data-cle="non"]').click();
  await expect(cal.locator('[data-menu-plan="a"]')).toBeVisible();
  // « Supprimer » : la ligne part, l'autre plan reste.
  await cal.locator('[data-menu-plan="a"]').click();
  await page.locator('button[data-cle="supprimer"]').click();
  await page.locator('button[data-cle="oui"]').click();
  await expect(cal.locator('[data-menu-plan="a"]')).toHaveCount(0);
  await expect(cal.locator('[data-menu-plan="c"]')).toBeVisible();
  expect(erreurs).toEqual([]);
});
